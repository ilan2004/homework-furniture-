"""Everything one person's phone needs, in one answer, with what they may not see left out."""

import re
from zoneinfo import ZoneInfo

import frappe
from frappe.utils import add_days, cint, flt, get_datetime, get_system_timezone, getdate, nowdate

from homework_furniture.mobile.roles import app_role, can, get_staff

KEEP_DELIVERED_DAYS = 30
KEEP_QUOTES_DAYS = 90
GROUP_KINDS = {"Sofas": "sofa", "Beds": "bed", "Tables": "table", "Chairs": "chair"}
SPEC = {"wood": "hw_wood", "polish": "hw_polish", "fabric": "hw_fabric", "size": "hw_size", "note": "hw_special_note"}


@frappe.whitelist(methods=["GET", "POST"])
def sync(check: str | None = None):
    """Fresh data. `check` is an action whose answer the phone never got: was it saved?"""
    data = build(get_staff(frappe.session.user))
    if check:
        data["saved"] = bool(frappe.db.exists("Homework Phone Action", {"name": check, "user": frappe.session.user}))
    return data


@frappe.whitelist(methods=["GET"])
def photo(order: str):
    """The delivery photo of one order this person may see."""
    staff = get_staff(frappe.session.user)
    if not get_orders(staff, order):
        raise frappe.DoesNotExistError
    url = frappe.db.get_value("Delivery Note", {"name": ["in", _notes_of([order]).get(order) or [""]], "hw_photo": ["is", "set"]}, "hw_photo")
    if not url:
        raise frappe.DoesNotExistError
    file = frappe.get_doc("File", {"file_url": url, "attached_to_doctype": "Delivery Note"})
    frappe.local.response.update(
        type="download", filename="photo.jpg", filecontent=file.get_content(), content_type="image/jpeg", display_content_as="inline"
    )


def build(staff):
    data = {
        "user": staff,
        "today": nowdate(),
        "orders": get_orders(staff),
        "quotes": get_quotes(staff),
        "catalog": get_catalog(staff),
    }
    if staff.role == "owner":
        data["collected"] = get_collected()
    return data


def get_collected(weeks=6):
    """Money received from customers in each of the last weeks, Monday to Sunday, oldest first."""
    today = getdate(nowdate())
    monday = add_days(today, -today.weekday())
    starts = [add_days(monday, -7 * n) for n in reversed(range(weeks))]
    totals = {str(start): 0 for start in starts}
    for row in frappe.get_all(
        "Payment Entry",
        {"docstatus": 1, "payment_type": "Receive", "party_type": "Customer", "posting_date": ["between", [starts[0], today]]},
        ["posting_date", "base_received_amount"],
    ):
        totals[str(add_days(row.posting_date, -row.posting_date.weekday()))] += flt(row.base_received_amount)
    return [{"week": week, "amount": flt(amount, 2)} for week, amount in totals.items()]


# ---------- orders ----------


def get_orders(staff, name=None):
    so = frappe.qb.DocType("Sales Order")
    query = (
        frappe.qb.from_(so)
        .select(
            so.name, so.customer, so.customer_name, so.hw_showroom, so.transaction_date, so.delivery_date, so.grand_total,
            so.rounded_total, so.advance_paid, so.per_billed, so.per_delivered, so.contact_mobile,
            so.customer_address, so.shipping_address_name, so.hw_delivery_date, so.hw_delivery_crew,
        )
        .where(so.docstatus == 1)
        .where(so.status.notin(["Closed", "On Hold"]))
        # Long-finished orders are of no use on a phone.
        .where((so.per_delivered < 100) | (so.modified > add_days(nowdate(), -KEEP_DELIVERED_DAYS)))
        .orderby(so.creation)
    )
    if name:
        query = query.where(so.name == name)
    if staff.role == "sales":
        query = query.where(so.hw_showroom == staff.showroom)
    elif staff.role == "delivery":
        query = query.where(so.hw_delivery_crew == staff.id).where(so.hw_delivery_date.isnotnull())
    rows = query.run(as_dict=True)
    if not rows:
        return []

    names = [r.name for r in rows]
    lines = _lines(names)
    customers = _by_name("Customer", {r.customer for r in rows}, ["mobile_no", "hw_on_account"])
    addresses = _by_name(
        "Address", {a for r in rows for a in (r.shipping_address_name, r.customer_address) if a},
        ["address_line1", "address_line2", "city", "pincode"],
    )
    delivered = _handovers([r.name for r in rows if flt(r.per_delivered) >= 100])
    money = can(staff, "seeMoney")
    owed = _owed_on_invoices([r.name for r in rows if flt(r.per_billed) > 0]) if money else {}
    payments = _payments(names) if money else {}

    out = []
    for r in rows:
        mine = lines.get(r.name, [])
        if staff.role == "worker":
            mine = [l for l in mine if l["released"] and (current_stage(l) or {}).get("stage") == staff.stage]
            if not mine:
                continue
        address = addresses.get(r.shipping_address_name) or addresses.get(r.customer_address) or frappe._dict()
        order = {
            "id": r.name,
            "customer": r.customer_name,
            "phone": "",
            "address": "",
            "city": address.city or "",
            "showroom": r.hw_showroom or "",
            "placed": str(r.transaction_date),
            "promised": str(r.delivery_date or nowdate()),
            "lines": mine,
        }
        if can(staff, "seeContact"):
            customer = customers[r.customer]
            order["phone"] = (r.contact_mobile or customer.mobile_no or "").split("\n")[0]
            order["address"] = ", ".join(filter(None, [address.address_line1, address.address_line2]))
            order["pincode"] = address.pincode or ""
        if money:
            total = flt(r.rounded_total or r.grand_total)
            balance = owed_now(r, owed.get(r.name))
            order["total"] = total
            order["paid"] = flt(total - balance, 2)
            order["payments"] = payments.get(r.name, [])
            order["onAccount"] = bool(customers[r.customer].hw_on_account)
        if r.hw_delivery_date and r.hw_delivery_crew:
            order["delivery"] = {"date": str(r.hw_delivery_date), "crewId": r.hw_delivery_crew}
        if r.name in delivered:
            order["delivered"] = delivered[r.name]
        out.append(order)
    return out


def owed_now(order, invoices=None):
    """What the customer still owes. Once billed in full, the invoices know best."""
    total = flt(order.rounded_total or order.grand_total)
    if flt(order.per_billed) >= 99.99 and invoices is not None:
        return flt(max(0, invoices), 2)
    return flt(max(0, total - flt(order.advance_paid)), 2)


def _owed_on_invoices(names):
    if not names:
        return {}
    item, si = frappe.qb.DocType("Sales Invoice Item"), frappe.qb.DocType("Sales Invoice")
    rows = (
        frappe.qb.from_(item).join(si).on(item.parent == si.name)
        .select(item.sales_order, si.name, si.outstanding_amount).distinct()
        .where(item.sales_order.isin(names)).where(si.docstatus == 1).run(as_dict=True)
    )
    owed = {}
    for r in rows:
        owed[r.sales_order] = owed.get(r.sales_order, 0) + flt(r.outstanding_amount)
    return owed


# ERPNext mode of payment -> the app's word
METHOD_NAMES = {"Credit Card": "Card", "Wire Transfer": "Bank"}


def _payments(names):
    """Payments received for each order, whether booked on the order or on its invoice."""
    item = frappe.qb.DocType("Sales Invoice Item")
    order_of = {name: name for name in names}
    order_of.update(
        frappe.qb.from_(item).select(item.parent, item.sales_order).distinct()
        .where(item.sales_order.isin(names)).where(item.docstatus == 1).run()
    )
    ref, entry = frappe.qb.DocType("Payment Entry Reference"), frappe.qb.DocType("Payment Entry")
    rows = (
        frappe.qb.from_(ref).join(entry).on(ref.parent == entry.name)
        .select(ref.reference_name, ref.allocated_amount, entry.name, entry.mode_of_payment, entry.posting_date, entry.owner)
        .where(ref.reference_doctype.isin(["Sales Order", "Sales Invoice"])).where(ref.reference_name.isin(list(order_of)))
        .where(entry.docstatus == 1).where(entry.payment_type == "Receive")
        .orderby(entry.posting_date).orderby(entry.creation).run(as_dict=True)
    )
    people = _by_name("User", {r.owner for r in rows if r.owner != "Administrator"}, ["first_name"])
    out = {}
    for r in rows:
        mine = out.setdefault(order_of[r.reference_name], {})
        # One payment can be split over an order and its invoice. Show it once.
        line = mine.setdefault(r.name, {
            "amount": 0, "method": METHOD_NAMES.get(r.mode_of_payment, r.mode_of_payment or "Other"),
            "by": people[r.owner].first_name if r.owner in people else "Office", "at": iso(r.posting_date),
        })
        line["amount"] = flt(line["amount"] + flt(r.allocated_amount), 2)
    return {order: list(lines.values()) for order, lines in out.items()}


def _by_name(doctype, names, fields):
    if not names:
        return {}
    return {r.name: r for r in frappe.get_all(doctype, {"name": ["in", list(names)]}, ["name", *fields])}


def iso(value):
    """ERPNext keeps local time without a zone; the phone needs the zone."""
    return get_datetime(value).replace(microsecond=0, tzinfo=ZoneInfo(get_system_timezone())).isoformat() if value else None


def current_stage(line):
    return next((s for s in line["stages"] if not s.get("doneAt")), None)


def kind_of(item, kinds):
    row = kinds.get(item) or frappe._dict()
    return row.hw_kind or GROUP_KINDS.get(row.item_group, "small")


def spec_of(row):
    spec = {key: row.get(field) for key, field in SPEC.items() if row.get(field)}
    return {"wood": "", "polish": "", "size": "", **spec}


def _lines(order_names):
    items = frappe.get_all(
        "Sales Order Item", {"parent": ["in", order_names], "parenttype": "Sales Order"},
        ["name", "parent", "item_code", "item_name", "stock_qty", *SPEC.values()], order_by="parent, idx",
    )
    kinds = _by_name("Item", {i.item_code for i in items}, ["hw_kind", "item_group"])
    orders = frappe.get_all(
        "Work Order",
        {"docstatus": 1, "sales_order_item": ["in", [i.name for i in items]], "status": ["not in", ["Stopped", "Closed"]]},
        ["name", "sales_order_item", "qty", "produced_qty"], order_by="creation",
    )
    wo_names = [o.name for o in orders] or [""]
    operations = frappe.get_all(
        "Work Order Operation", {"parent": ["in", wo_names], "parenttype": "Work Order"},
        ["name", "parent", "operation", "completed_qty"], order_by="parent, idx",
    )
    cards = frappe.get_all(
        "Job Card", {"work_order": ["in", wo_names], "docstatus": ["<", 2]},
        ["name", "operation_id", "docstatus", "hw_worker", "hw_problem", "hw_problem_by", "hw_problem_at"],
        order_by="creation",
    )
    logs = {}
    for log in frappe.get_all(
        "Job Card Time Log", {"parent": ["in", [c.name for c in cards] or [""]], "parenttype": "Job Card"},
        ["parent", "from_time", "to_time"], order_by="parent, idx",
    ):
        if log.from_time:  # ERPNext can keep blank rows
            logs.setdefault(log.parent, []).append(log)
    people = _by_name("User", {u for c in cards for u in (c.hw_worker, c.hw_problem_by) if u}, ["first_name"])
    first_name = lambda user: people[user].first_name if user in people else ""

    cards_of, operations_of, orders_of = {}, {}, {}
    for c in cards:
        cards_of.setdefault(c.operation_id, []).append(c)
    for op in operations:
        operations_of.setdefault(op.parent, []).append(op)
    for o in orders:
        orders_of.setdefault(o.sales_order_item, []).append(o)

    out = {}
    for i in items:
        line = {
            "id": i.name, "item": i.item_name, "kind": kind_of(i.item_code, kinds),
            "qty": cint(i.stock_qty), "spec": spec_of(i), "released": False, "stages": [],
        }
        mine = orders_of.get(i.name, [])
        unfinished = [o for o in mine if flt(o.produced_qty) < flt(o.qty)]
        planned = sum(flt(o.qty) for o in mine)
        if mine and (unfinished or planned >= flt(i.stock_qty)):
            order = unfinished[0] if unfinished else mine[-1]
            line["released"] = True
            for op in operations_of.get(order.name, []):
                stage = {"stage": op.operation}
                own = cards_of.get(op.name, [])
                times = [t for c in own for t in logs.get(c.name, [])]
                if times:
                    stage["startedAt"] = iso(times[0].from_time)
                worker = next((c.hw_worker for c in own if c.hw_worker), None)
                if worker:
                    stage["by"] = first_name(worker)
                if flt(op.completed_qty) >= flt(order.qty):
                    stage["doneAt"] = iso(times[-1].to_time or times[-1].from_time) if times else iso(nowdate())
                elif not line.get("problem"):
                    bad = next((c for c in own if c.docstatus == 0 and c.hw_problem), None)
                    if bad:
                        line["problem"] = {
                            "text": bad.hw_problem, "stage": op.operation,
                            "by": first_name(bad.hw_problem_by) or "Office", "at": iso(bad.hw_problem_at) or "",
                        }
                line["stages"].append(stage)
        out.setdefault(i.parent, []).append(line)
    return out


def _notes_of(order_names):
    item, note = frappe.qb.DocType("Delivery Note Item"), frappe.qb.DocType("Delivery Note")
    rows = (
        frappe.qb.from_(item).join(note).on(item.parent == note.name)
        .select(item.against_sales_order, note.name).distinct()
        .where(item.against_sales_order.isin(order_names or [""])).where(note.docstatus == 1).run()
    )
    out = {}
    for order, name in rows:
        out.setdefault(order, []).append(name)
    return out


def _handovers(order_names):
    notes = _notes_of(order_names)
    found = _by_name(
        "Delivery Note", {n for names in notes.values() for n in names},
        ["posting_date", "posting_time", "hw_received_by", "hw_crew", "hw_handed_over_at", "hw_photo", "hw_signature"],
    )
    crew = _by_name("User", {n.hw_crew for n in found.values() if n.hw_crew}, ["first_name"])
    out = {}
    for order in order_names:
        mine = sorted((found[n] for n in notes.get(order, [])), key=lambda n: (n.posting_date, n.posting_time))
        note = mine[-1] if mine else frappe._dict(posting_date=nowdate(), posting_time="00:00:00")
        out[order] = {
            "at": iso(note.hw_handed_over_at or f"{note.posting_date} {note.posting_time}"),
            "by": crew[note.hw_crew].first_name if note.hw_crew in crew else "Office",
            "receivedBy": note.hw_received_by or "Not recorded",
            "photo": order if note.hw_photo else "",
            "signature": read_signature(note.hw_signature),
        }
    return out


# ---------- signature ----------

STROKE = re.compile(r"M-?\d{1,4}(\.\d)? -?\d{1,4}(\.\d)?( L-?\d{1,4}(\.\d)? -?\d{1,4}(\.\d)?)+")


def signature_image(strokes):
    """Pen strokes as an image ERPNext can show. Only strokes of plain numbers get in."""
    import base64

    from homework_furniture.mobile.roles import need

    good = isinstance(strokes, list) and 0 < len(strokes) <= 60 and all(isinstance(s, str) and len(s) < 40000 and STROKE.fullmatch(s) for s in strokes)
    need(good, "Ask the customer to sign.")
    paths = "".join(f'<path d="{s}"/>' for s in strokes)
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 150" width="320" height="150" fill="none" '
        f'stroke="#231F20" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">{paths}</svg>'
    )
    return "data:image/svg+xml;base64," + base64.b64encode(svg.encode()).decode()


def read_signature(value):
    import base64

    prefix = "data:image/svg+xml;base64,"
    if not value or not value.startswith(prefix):
        return []
    return re.findall(r'<path d="([^"]+)"', base64.b64decode(value[len(prefix):]).decode())


# ---------- quotations and catalogue ----------


def get_quotes(staff, name=None):
    if not can(staff, "quote"):
        return []
    filters = {"docstatus": 1, "quotation_to": "Customer", "status": ["in", ["Open", "Partially Ordered", "Ordered"]],
               "transaction_date": [">", add_days(nowdate(), -KEEP_QUOTES_DAYS)]}
    if name:
        filters["name"] = name
    if not can(staff, "seeAllOrders"):
        filters["hw_showroom"] = staff.showroom
    rows = frappe.get_all(
        "Quotation", filters,
        ["name", "customer_name", "party_name", "hw_showroom", "transaction_date", "grand_total", "rounded_total",
         "contact_mobile", "customer_address", "valid_till"], order_by="creation desc",
    )
    if not rows:
        return []
    names = [r.name for r in rows]
    items = {}
    for i in frappe.get_all(
        "Quotation Item", {"parent": ["in", names], "parenttype": "Quotation"},
        ["parent", "item_code", "item_name", "qty", *SPEC.values()], order_by="parent, idx",
    ):
        items.setdefault(i.parent, []).append(i)
    kinds = _by_name("Item", {i.item_code for group in items.values() for i in group}, ["hw_kind", "item_group"])
    customers = _by_name("Customer", {r.party_name for r in rows}, ["mobile_no"])
    addresses = _by_name("Address", {r.customer_address for r in rows if r.customer_address}, ["address_line1", "address_line2", "city", "pincode"])
    so_item, so = frappe.qb.DocType("Sales Order Item"), frappe.qb.DocType("Sales Order")
    ordered = dict(
        frappe.qb.from_(so_item).join(so).on(so_item.parent == so.name).select(so_item.prevdoc_docname, so.name)
        .where(so_item.prevdoc_docname.isin(names)).where(so.docstatus == 1).run()
    )
    out = []
    for r in rows:
        if r.name not in ordered and r.valid_till and str(r.valid_till) < nowdate():
            continue
        address = addresses.get(r.customer_address) or frappe._dict()
        quote = {
            "id": r.name, "customer": r.customer_name,
            "phone": (r.contact_mobile or (customers.get(r.party_name) or {}).get("mobile_no") or "").split("\n")[0],
            "address": ", ".join(filter(None, [address.address_line1, address.address_line2])),
            "city": address.city or "", "pincode": address.pincode or "", "showroom": r.hw_showroom or "", "date": str(r.transaction_date),
            "lines": [
                {"item": i.item_name, "kind": kind_of(i.item_code, kinds), "qty": cint(i.qty), "spec": spec_of(i)}
                for i in items[r.name]
            ],
            "total": flt(r.rounded_total or r.grand_total),
        }
        if r.name in ordered:
            quote["orderId"] = ordered[r.name]
        out.append(quote)
    return out


def price_list():
    return frappe.db.get_single_value("Selling Settings", "selling_price_list") or "Standard Selling"


def get_price(item_code):
    """Today's pre-tax list price, or None."""
    rows = frappe.get_all(
        "Item Price", {"item_code": item_code, "price_list": price_list(), "selling": 1},
        ["price_list_rate", "valid_from", "valid_upto"], order_by="valid_from desc",
    )
    today = nowdate()
    for r in rows:
        if (not r.valid_from or str(r.valid_from) <= today) and (not r.valid_upto or str(r.valid_upto) >= today):
            return flt(r.price_list_rate)


def get_catalog(staff):
    swatches = frappe.get_all("Homework Swatch", {"disabled": 0}, ["swatch_name", "kind", "colour"], order_by="creation, swatch_name")
    catalog = {
        "fabrics": {s.swatch_name: s.colour for s in swatches if s.kind == "Fabric"},
        "polishes": {s.swatch_name: s.colour for s in swatches if s.kind == "Polish"},
        "stages": stages(),
        "showrooms": frappe.get_all("Branch", pluck="name", order_by="creation"),
        "products": [],
        "crews": [],
    }
    if can(staff, "scheduleDelivery"):
        catalog["crews"] = get_crews()
    if can(staff, "quote"):
        items = frappe.get_all(
            "Item", {"disabled": 0, "is_sales_item": 1, "has_variants": 0, "item_group": ["!=", "Raw Material"]},
            ["name", "item_name", "hw_kind", "item_group"], order_by="item_group, item_name",
        )
        for i in items:
            price = get_price(i.name)
            if price:
                catalog["products"].append({"code": i.name, "name": i.item_name, "price": price, "kind": kind_of(i.name, {i.name: i})})
    return catalog


def stages():
    """Factory stages in working order, read from the recipes in use."""
    rows = frappe.get_all("BOM Operation", {"parenttype": "BOM", "docstatus": 1}, ["operation", "idx"], limit_page_length=0)
    last = {}
    for r in rows:
        last[r.operation] = max(r.idx, last.get(r.operation, 0))
    return sorted(last, key=lambda name: last[name])


def get_crews():
    users = frappe.get_all("Has Role", {"role": "Homework Delivery", "parenttype": "User"}, pluck="parent")
    return [
        {"id": u.name, "name": u.first_name}
        for u in frappe.get_all("User", {"name": ["in", users or [""]], "enabled": 1}, ["name", "first_name"], order_by="first_name")
        # An administrator holds every role; that does not make them a driver.
        if app_role(u.name) == "delivery"
    ]
