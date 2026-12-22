from frappe.custom.doctype.custom_field.custom_field import create_custom_fields

# Same field names on every line table, so ERPNext copies them from
# quotation to order to delivery note to invoice by itself.
LINE_TABLES = ("Quotation Item", "Sales Order Item", "Delivery Note Item", "Sales Invoice Item")


def after_install():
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
    ]
    create_custom_fields(fields, update=True)
