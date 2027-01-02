import frappe
from frappe.custom.doctype.custom_field.custom_field import create_custom_fields

from homework_furniture.mobile.roles import DESK_ROLES, ROLES

# Same field names on every line table, so ERPNext copies them from
# quotation to order to delivery note to invoice by itself.
LINE_TABLES = ("Quotation Item", "Sales Order Item", "Delivery Note Item", "Sales Invoice Item")
SHOWROOMS = ("Calicut", "Kochi", "Bangalore")


def after_install():
    make_roles()
    make_showrooms()
    make_fields()


def make_roles():
    """These roles open the phone app only. They give no access to ERPNext documents by themselves."""
    for role in ROLES:
        if not frappe.db.exists("Role", role):
            frappe.get_doc(dict(doctype="Role", role_name=role, desk_access=int(role in DESK_ROLES))).insert(
                ignore_permissions=True
            )


def make_showrooms():
    # Only on a fresh site: a showroom the office renamed or removed must not come back.
    if not frappe.db.count("Branch"):
        for name in SHOWROOMS:
            frappe.get_doc(dict(doctype="Branch", branch=name)).insert(ignore_permissions=True)


def make_fields():
    line_fields = [
        dict(fieldname="hw_spec_section", label="Furniture Specification", fieldtype="Section Break",
             insert_after="description", collapsible=0),
        dict(fieldname="hw_wood", label="Wood", fieldtype="Data", insert_after="hw_spec_section",
             in_list_view=0),
        dict(fieldname="hw_polish", label="Polish / Finish", fieldtype="Data", insert_after="hw_wood"),
        dict(fieldname="hw_spec_column", fieldtype="Column Break", insert_after="hw_polish"),
        dict(fieldname="hw_fabric", label="Fabric", fieldtype="Data", insert_after="hw_spec_column"),
        dict(fieldname="hw_size", label="Size", fieldtype="Data", insert_after="hw_fabric"),
        dict(fieldname="hw_special_note", label="Special Instructions", fieldtype="Small Text",
             insert_after="hw_size"),
    ]
    fields = {table: line_fields for table in LINE_TABLES}
    fields["Work Order"] = [
        dict(fieldname="hw_spec", label="Furniture Specification", fieldtype="Small Text",
             insert_after="item_name", read_only=1, no_copy=1),
    ]
    fields["Job Card"] = [
        dict(fieldname="hw_spec", label="Furniture Specification", fieldtype="Small Text",
             insert_after="production_item", fetch_from="work_order.hw_spec", read_only=1),
        dict(fieldname="hw_worker", label="Done By (Phone)", fieldtype="Link", options="User",
             insert_after="hw_spec", read_only=1, no_copy=1),
        dict(fieldname="hw_problem", label="Problem", fieldtype="Small Text", insert_after="hw_worker",
             no_copy=1),
        dict(fieldname="hw_problem_by", label="Problem Reported By", fieldtype="Link", options="User",
             insert_after="hw_problem", read_only=1, no_copy=1, depends_on="hw_problem"),
        dict(fieldname="hw_problem_at", label="Problem Reported At", fieldtype="Datetime",
             insert_after="hw_problem_by", read_only=1, no_copy=1, depends_on="hw_problem"),
    ]
    showroom = dict(fieldname="hw_showroom", label="Showroom", fieldtype="Link", options="Branch",
                    in_standard_filter=1)
    fields["Quotation"] = [dict(showroom, insert_after="order_type")]
    fields["Sales Order"] = [
        dict(showroom, insert_after="order_type", allow_on_submit=1),
        dict(fieldname="hw_delivery_date", label="Truck Booked For", fieldtype="Date",
             insert_after="delivery_date", allow_on_submit=1, no_copy=1),
        dict(fieldname="hw_delivery_crew", label="Delivery Crew", fieldtype="Link", options="User",
             insert_after="hw_delivery_date", allow_on_submit=1, no_copy=1),
    ]
    fields["Delivery Note"] = [
        dict(fieldname="hw_handover", label="Handover", fieldtype="Section Break", insert_after="posting_time"),
        dict(fieldname="hw_received_by", label="Received By", fieldtype="Data", insert_after="hw_handover",
             read_only=1, no_copy=1),
        dict(fieldname="hw_crew", label="Handed Over By", fieldtype="Link", options="User",
             insert_after="hw_received_by", read_only=1, no_copy=1),
        dict(fieldname="hw_handed_over_at", label="Handed Over At", fieldtype="Datetime",
             insert_after="hw_crew", read_only=1, no_copy=1),
        dict(fieldname="hw_handover_column", fieldtype="Column Break", insert_after="hw_handed_over_at"),
        dict(fieldname="hw_photo", label="Photo in Place", fieldtype="Attach Image",
             insert_after="hw_handover_column", read_only=1, no_copy=1, allow_on_submit=1),
        dict(fieldname="hw_signature", label="Customer Signature", fieldtype="Signature",
             insert_after="hw_photo", read_only=1, no_copy=1),
    ]
    fields["Customer"] = [
        dict(fieldname="hw_on_account", label="Deliver Before Full Payment", fieldtype="Check",
             insert_after="customer_group",
             description="For hotels and builders billed in stages. The crew is not asked to collect the balance."),
    ]
    fields["Item"] = [
        dict(fieldname="hw_kind", label="Phone App Drawing", fieldtype="Select",
             options="\nsofa\nchair\nbed\ntable\nsmall", insert_after="item_group"),
    ]
    # permlevel 1, like the roles themselves: people may edit their own User record, but not these.
    fields["User"] = [
        dict(fieldname="hw_section", label="Homework Phone App", fieldtype="Section Break",
             insert_after="roles", permlevel=1),
        dict(fieldname="hw_showroom", label="Showroom", fieldtype="Link", options="Branch",
             insert_after="hw_section", permlevel=1, description="Needed for Homework Sales"),
        dict(fieldname="hw_stage", label="Workshop Stage", fieldtype="Link", options="Operation",
             insert_after="hw_showroom", permlevel=1, description="Needed for Homework Workshop"),
    ]
    create_custom_fields(fields, update=True)
