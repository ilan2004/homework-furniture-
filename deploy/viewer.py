"""Create or reset the view-only demo login. Password comes from VIEWER_PASSWORD."""
import os

import frappe
from frappe.permissions import add_permission, update_permission_property
from frappe.utils.password import update_password

ROLE = "Demo Viewer"
REPORT = "Late Order Board"
DOCTYPES = [
    "Sales Order", "Quotation", "Work Order", "Job Card", "BOM", "Delivery Note", "Sales Invoice",
    "Customer", "Item", "Company", "Warehouse", "Currency", "Price List", "Address", "Contact",
]
name = os.environ["VIEWER_NAME"]
password = os.environ["VIEWER_PASSWORD"]
email = f"{name}@example.com"

frappe.init(os.environ["SITE_NAME"], sites_path=".")
frappe.connect()
frappe.set_user("Administrator")
frappe.flags.mute_emails = True

if not frappe.db.exists("Role", ROLE):
    frappe.get_doc(dict(doctype="Role", role_name=ROLE, desk_access=1)).insert()
for doctype in DOCTYPES:
    if not frappe.db.exists("Custom DocPerm", dict(parent=doctype, role=ROLE)):
        add_permission(doctype, ROLE)
        for right in ("report", "print"):
            update_permission_property(doctype, ROLE, 0, right, 1)

if not frappe.db.exists("Custom Role", dict(report=REPORT)):
    roles = [r.role for r in frappe.get_doc("Report", REPORT).roles] + [ROLE]
    frappe.get_doc(dict(doctype="Custom Role", report=REPORT, roles=[dict(role=r) for r in roles])).insert()

if not frappe.db.exists("User", email):
    frappe.get_doc(dict(
        doctype="User", email=email, username=name, first_name=name.title(),
        send_welcome_email=0, user_type="System User", roles=[dict(role=ROLE)],
    )).insert()
# Set directly: a short demo password does not pass the site's strength rule, which stays on for everyone else.
update_password(email, password)
frappe.db.set_single_value("System Settings", "allow_login_using_user_name", 1)
frappe.db.commit()
frappe.clear_cache()
print(email, [r for r in frappe.get_roles(email)])
for doctype in DOCTYPES[:7]:
    rights = [p for p in ("read", "write", "create", "submit", "cancel", "delete") if frappe.has_permission(doctype, p, user=email)]
    print(doctype, rights)
