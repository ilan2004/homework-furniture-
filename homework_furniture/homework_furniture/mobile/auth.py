"""Phone sign-in. Each phone gets its own key; only a hash of it is stored here."""

import hashlib
import secrets

import frappe
from frappe import _
from frappe.auth import LoginManager
from frappe.rate_limiter import rate_limit
from frappe.twofactor import should_run_2fa
from frappe.utils import add_days, add_to_date, get_datetime, now_datetime

from homework_furniture.mobile.roles import get_staff

SCHEME = "homework-phone"
PATH = "/api/method/homework_furniture.mobile."
IDLE_DAYS = 60
DOCTYPE = "Homework Phone Login"


def _hash(text):
    return hashlib.sha256(text.encode()).hexdigest()


def _password_mark(user):
    """Changes when the password changes, which signs every phone of that person out."""
    stored = frappe.db.sql(
        "select password from `__Auth` where doctype='User' and name=%s and fieldname='password'", user
    )
    return _hash(stored[0][0]) if stored and stored[0][0] else ""


def validate_phone():
    """auth_hooks entry. Runs on every request, so it leaves quickly when the key is not ours."""
    parts = frappe.get_request_header("Authorization", "").split(" ")
    if len(parts) != 2 or parts[0].lower() != SCHEME:
        return
    # A lost phone must not open the rest of ERPNext.
    if not frappe.request.path.startswith(PATH):
        raise frappe.AuthenticationError
    row = frappe.db.get_value(
        DOCTYPE, {"token_hash": _hash(parts[1])}, ["name", "user", "last_seen", "password_mark"], as_dict=True
    )
    if (
        not row
        or get_datetime(row.last_seen) < add_days(now_datetime(), -IDLE_DAYS)
        or not frappe.db.get_value("User", row.user, "enabled")
        or row.password_mark != _password_mark(row.user)
    ):
        raise frappe.AuthenticationError
    # set_user clears the request's arguments, so keep them.
    form_dict = frappe.local.form_dict
    frappe.set_user(row.user)
    frappe.local.form_dict = form_dict
    frappe.local.homework_phone = row.name
    if get_datetime(row.last_seen) < add_to_date(now_datetime(), hours=-1):
        frappe.db.set_value(DOCTYPE, row.name, "last_seen", now_datetime(), update_modified=False)
        frappe.db.commit()


@frappe.whitelist(allow_guest=True, methods=["POST"])
# Per network, and a whole workshop may share one. ERPNext also locks an account after repeated wrong passwords.
@rate_limit(limit=100, seconds=10 * 60)
def login(usr: str, pwd: str, device: str = ""):
    """Check an ordinary ERPNext username and password and return a key for this phone."""
    if frappe.get_system_settings("disable_user_pass_login"):
        frappe.throw(_("Signing in with a password is switched off."), frappe.AuthenticationError)
    manager = frappe.local.login_manager or LoginManager()
    manager.authenticate(user=usr, pwd=pwd)  # also counts wrong tries and locks the account
    user = manager.user
    manager.user = "Guest"  # no browser session is opened
    frappe.local.form_dict.pop("pwd", None)
    if should_run_2fa(user):
        frappe.throw(_("This account uses two-step login, which the phone app does not support yet."), frappe.PermissionError)

    staff = get_staff(user)
    token = secrets.token_urlsafe(32)
    frappe.get_doc(
        dict(
            doctype=DOCTYPE,
            user=user,
            device=(device or "Phone")[:100],
            last_seen=now_datetime(),
            token_hash=_hash(token),
            password_mark=_password_mark(user),
        )
    ).insert(ignore_permissions=True)
    return {"token": token, "user": staff}


@frappe.whitelist(methods=["POST"])
def logout():
    """Forget this phone."""
    name = getattr(frappe.local, "homework_phone", None)
    if name:
        frappe.delete_doc(DOCTYPE, name, ignore_permissions=True, delete_permanently=True)
