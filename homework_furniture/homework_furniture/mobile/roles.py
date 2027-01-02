"""Who may do what in the phone app. Keep in step with mobile/src/domain/roles.ts.

This copy is the one that protects the data; the phone's copy only decides what to show.
"""

import frappe
from frappe import _

# ERPNext role -> name used by the app. If someone has several, the first one wins.
ROLES = {
    "Homework Owner": "owner",
    "Homework Production": "production",
    "Homework Sales": "sales",
    "Homework Delivery": "delivery",
    "Homework Workshop": "worker",
}
DESK_ROLES = ("Homework Owner", "Homework Production", "Homework Sales")

PERMISSIONS = {
    "owner": {"seeMoney", "seeContact", "seeAllOrders", "quote", "takePayment", "planWork", "scheduleDelivery"},
    "sales": {"seeMoney", "seeContact", "quote", "takePayment"},
    "production": {"seeAllOrders", "planWork", "doWork", "scheduleDelivery"},
    "worker": {"doWork"},
    "delivery": {"seeMoney", "seeContact", "takePayment", "deliver"},
}


class RuleError(frappe.ValidationError):
    """A rule said no. The message is written for the person using the app."""


def need(ok, message):
    if not ok:
        frappe.throw(message, RuleError)


def app_role(user):
    held = set(frappe.get_all("Has Role", {"parent": user, "parenttype": "User"}, pluck="role"))
    return next((role for name, role in ROLES.items() if name in held), None)


def get_staff(user):
    """The signed-in person as the app sees them. Refuses people without an app role."""
    role = app_role(user)
    if not role:
        frappe.throw(_("Your account has no phone app role yet. Ask the office."), frappe.PermissionError)
    row = frappe.db.get_value("User", user, ["full_name", "first_name", "hw_showroom", "hw_stage"], as_dict=True)
    if role == "sales" and not row.hw_showroom:
        frappe.throw(_("Your account has no showroom yet. Ask the office."), frappe.PermissionError)
    if role == "worker" and not row.hw_stage:
        frappe.throw(_("Your account has no workshop stage yet. Ask the office."), frappe.PermissionError)
    staff = frappe._dict(id=user, name=row.first_name or row.full_name, role=role)
    if role == "sales":
        staff.showroom = row.hw_showroom
    if role == "worker":
        staff.stage = row.hw_stage
    return staff


def can(staff, permission):
    return permission in PERMISSIONS[staff.role]
