import frappe

SPEC_FIELDS = (
    ("hw_wood", "Wood"),
    ("hw_polish", "Polish"),
    ("hw_fabric", "Fabric"),
    ("hw_size", "Size"),
    ("hw_special_note", "Note"),
)


def format_spec(row):
    return "\n".join(f"{label}: {row.get(field)}" for field, label in SPEC_FIELDS if row.get(field))


def copy_spec_to_work_order(doc, method=None):
    """Show the workshop exactly what the customer signed for."""
    if not doc.sales_order_item:
        return
    row = frappe.db.get_value(
        "Sales Order Item", doc.sales_order_item, [f for f, _ in SPEC_FIELDS], as_dict=True
    )
    if row:
        doc.hw_spec = format_spec(row)
