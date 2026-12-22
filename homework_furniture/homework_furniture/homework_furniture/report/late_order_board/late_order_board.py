import frappe
from frappe import _
from frappe.utils import date_diff, flt, getdate, nowdate

AT_RISK_DAYS = 7
STATUS_ORDER = {"Late": 0, "At Risk": 1, "Ready": 2, "On Track": 3}


def execute(filters=None):
    filters = frappe._dict(filters or {})
    rows = get_rows(filters)
    return get_columns(), rows, None, None, get_summary(rows)


def get_columns():
    return [
        dict(fieldname="status", label=_("Status"), fieldtype="Data", width=105),
        dict(fieldname="days_left", label=_("Days Left"), fieldtype="Int", width=95),
        dict(fieldname="delivery_date", label=_("Promised"), fieldtype="Date", width=120),
        dict(fieldname="customer_name", label=_("Customer"), fieldtype="Data", width=200),
        dict(fieldname="item_name", label=_("Item"), fieldtype="Data", width=170),
        dict(fieldname="pending_qty", label=_("Qty"), fieldtype="Int", width=65),
        dict(fieldname="stage", label=_("Stage"), fieldtype="Data", width=150),
        dict(fieldname="progress", label=_("Progress"), fieldtype="Percent", width=90),
        dict(fieldname="order_balance", label=_("Order Balance"), fieldtype="Currency", width=130),
        dict(fieldname="sales_order", label=_("Order"), fieldtype="Link", options="Sales Order", width=170),
        dict(fieldname="work_order", label=_("Work Order"), fieldtype="Link", options="Work Order", width=160),
    ]


def get_rows(filters):
    so = frappe.qb.DocType("Sales Order")
    item = frappe.qb.DocType("Sales Order Item")
    query = (
        frappe.qb.from_(item)
        .join(so).on(item.parent == so.name)
        .select(
            so.name.as_("sales_order"), so.customer_name, so.grand_total, so.rounded_total, so.advance_paid,
            item.name.as_("row_name"), item.item_name, item.delivery_date,
            item.stock_qty, item.delivered_qty, item.conversion_factor,
        )
        .where(so.docstatus == 1)
        .where(so.status.notin(["Closed", "On Hold", "Completed"]))
        .where(item.stock_qty > item.delivered_qty * item.conversion_factor)
    )
    if filters.company:
        query = query.where(so.company == filters.company)
    if filters.customer:
        query = query.where(so.customer == filters.customer)

    lines = query.run(as_dict=True)
    # Reading through get_list keeps user permissions in force.
    allowed = set(frappe.get_list("Sales Order", pluck="name", limit_page_length=0))
    lines = [line for line in lines if line.sales_order in allowed]
    work_orders = get_work_orders([line.row_name for line in lines])

    rows = []
    for line in lines:
        pending = flt(line.stock_qty) - flt(line.delivered_qty) * flt(line.conversion_factor or 1)
        stage, progress, work_order = get_stage(work_orders.get(line.row_name, []), flt(line.stock_qty))
        days_left = date_diff(line.delivery_date, nowdate()) if line.delivery_date else None
        rows.append(frappe._dict(
            line,
            pending_qty=pending,
            stage=stage,
            progress=progress,
            work_order=work_order,
            days_left=days_left,
            status=get_status(days_left, progress),
            order_balance=flt(line.rounded_total or line.grand_total) - flt(line.advance_paid),
        ))
    if filters.status:
        rows = [row for row in rows if row.status == filters.status]
    return sorted(rows, key=lambda r: (STATUS_ORDER[r.status], getdate(r.delivery_date or "2199-12-31")))


def get_work_orders(row_names):
    """Work orders with their operations, grouped by sales order line."""
    if not row_names:
        return {}
    orders = frappe.get_all(
        "Work Order",
        filters={"docstatus": 1, "sales_order_item": ["in", row_names], "status": ["not in", ["Stopped", "Closed"]]},
        fields=["name", "sales_order_item", "qty", "produced_qty"],
        order_by="creation",
    )
    operations = frappe.get_all(
        "Work Order Operation",
        filters={"parent": ["in", [o.name for o in orders] or [""]], "parenttype": "Work Order"},
        fields=["parent", "operation", "completed_qty"],
        order_by="parent, idx",
    )
    by_order = {}
    for op in operations:
        by_order.setdefault(op.parent, []).append(op)
    grouped = {}
    for order in orders:
        order.operations = by_order.get(order.name, [])
        grouped.setdefault(order.sales_order_item, []).append(order)
    return grouped


def get_stage(orders, ordered_qty):
    """Return (stage, percent done, work order to open) for one order line."""
    if not orders:
        return _("Not planned"), 0, None

    # Pieces with no work order yet count as unfinished.
    total = max(sum(flt(o.qty) for o in orders), flt(ordered_qty))
    done = 0.0
    current = None
    for order in orders:
        qty = flt(order.qty)
        if flt(order.produced_qty) >= qty:
            done += qty
            continue
        current = current or order
        if order.operations:
            # The last bit, finishing the work order into stock, is held back from 100%.
            share = sum(min(flt(op.completed_qty) / qty, 1) for op in order.operations) / len(order.operations)
            done += qty * min(share, 0.95)

    percent = round(100 * done / total) if total else 0
    if not current:
        if done < total:
            return _("Part not planned"), percent, orders[-1].name
        return _("Ready to deliver"), 100, orders[-1].name
    for op in current.operations:
        if flt(op.completed_qty) < flt(current.qty):
            return op.operation, percent, current.name
    return _("Finish into stock"), percent, current.name


def get_status(days_left, progress):
    if days_left is not None and days_left < 0:
        return "Late"
    if progress >= 100:
        return "Ready"
    if days_left is not None and days_left <= AT_RISK_DAYS:
        return "At Risk"
    return "On Track"


def get_summary(rows):
    counts = {status: sum(1 for r in rows if r.status == status) for status in STATUS_ORDER}
    balance = sum({r.sales_order: r.order_balance for r in rows}.values())
    colours = {"Late": "Red", "At Risk": "Orange", "Ready": "Blue", "On Track": "Green"}
    summary = [
        dict(value=counts[s], label=_(s), datatype="Int", indicator=colours[s]) for s in STATUS_ORDER
    ]
    summary.append(dict(value=balance, label=_("Still to Collect"), datatype="Currency", indicator="Grey"))
    return summary
