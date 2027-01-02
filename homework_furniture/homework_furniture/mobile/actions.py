"""The only way the phone app changes anything.

Each action checks the role, then the business rule, then makes ordinary ERPNext
documents. Keep the rules in step with mobile/src/domain/actions.ts.
"""

import base64
import binascii
import io
import json
import random
import re
import time
from contextlib import contextmanager

import frappe
from frappe.utils import add_days, date_diff, flt, getdate, now_datetime, nowdate

from homework_furniture.mobile.roles import RuleError, can, get_staff, need
from homework_furniture.mobile.snapshot import (
    build, current_stage, get_crews, get_orders, get_price, get_quotes, price_list, signature_image,
)

# The app's word -> ERPNext mode of payment
METHODS = {"UPI": "UPI", "Cash": "Cash", "Card": "Credit Card", "Bank": "Wire Transfer"}
QUOTE_VALID_DAYS = 30
MAX_LINES = 30
MAX_PHOTO_BYTES = 12 * 1024 * 1024


@frappe.whitelist(methods=["POST"])
def act(request_id: str, action: str | dict):
    """Run one action and return fresh data.

    request_id is made by the phone. Sending the same one again, after a lost
    answer, changes nothing and simply returns fresh data.
    """
    staff = get_staff(frappe.session.user)
    need(isinstance(request_id, str) and re.fullmatch(r"[A-Za-z0-9-]{16,64}", request_id), "Please update the app.")
    action = frappe._dict(json.loads(action) if isinstance(action, str) else action)
    handler = HANDLERS.get(action.type)
    need(handler, "Please update the app.")
    need(can(staff, handler[0]), "Your role cannot do this.")

    # Nothing is saved until the request ends, so after a clash with another
    # phone it is safe to undo everything and try again.
    for attempt in range(4):
        try:
            return perform(staff, request_id, action, *handler[1:])
        except (frappe.QueryDeadlockError, frappe.QueryTimeoutError):
            frappe.db.rollback()
            frappe.local.message_log = []
            if attempt == 3:
                frappe.throw("ERPNext is busy. Please try again.", RuleError)
            time.sleep(0.1 * (attempt + 1) * random.uniform(0.5, 1.5))


def perform(staff, request_id, action, run, target):
    reference = action.get({"Sales Order": "orderId", "Quotation": "quoteId"}.get(target, "")) or ""
    need(isinstance(reference, str), "Please update the app.")
    if target:
        # Two phones on one order take turns. The commit starts a new transaction,
        # so what is read after the lock is what the other phone left behind.
        frappe.db.commit()
        frappe.db.get_value(target, reference, "name", for_update=True)

    earlier = frappe.db.get_value("Homework Phone Action", request_id, "user")
    if earlier:
        need(earlier == staff.id, "Please update the app.")
        return build(staff)
    log = frappe.get_doc(
        dict(doctype="Homework Phone Action", user=staff.id, action=action.type, reference=reference)
    )
    try:
        log.insert(ignore_permissions=True, set_name=request_id)
    except frappe.DuplicateEntryError as e:
        # The same request is being handled right now. Start over and find it done.
        raise frappe.QueryDeadlockError from e

    made = []
    result = run(staff, action, made)
    log.db_set({"reference": result or reference, "created": "\n".join(f"{d}: {n}" for d, n in made)}, update_modified=False)
    return build(staff)


@contextmanager
def office(staff, made):
    """Let ERPNext make the documents, then put the real person's name on them.

    App roles carry no rights to ERPNext documents, so the rules in this file
    cannot be skipped by calling ERPNext directly.
    """
    before = len(made)
    frappe.set_user("Administrator")
    try:
        yield
        for doctype, name in made[before:]:
            frappe.db.set_value(doctype, name, {"owner": staff.id, "modified_by": staff.id}, update_modified=False)
    finally:
        frappe.set_user(staff.id)


def text(value, limit=140):
    return " ".join(value.split())[:limit] if isinstance(value, str) else ""


def whole(value):
    """A whole number of rupees or pieces; anything else becomes 0."""
    return value if isinstance(value, int) and not isinstance(value, bool) else 0


def submit(doc, made):
    # Saved as a draft first: ERPNext sets some statuses only on the second save.
    if doc.is_new() or not doc.name:
        doc.insert()
    doc.submit()
    made.append((doc.doctype, doc.name))
    return doc


def find_order(staff, name):
    found = get_orders(staff, name)
    need(found, "Order not found.")
    need(not found[0].get("delivered"), "This order is already delivered.")
    return found[0]


def all_made(order):
    return all(l["released"] and not current_stage(l) for l in order["lines"])


def balance(order):
    return flt(order["total"] - order["paid"], 2)


def date_of(value, message):
    try:
        day = getdate(value)
    except Exception:
        day = None
    need(day and 0 <= date_diff(day, nowdate()) <= 366, message)
    return str(day)


# ---------- quotation and order ----------


def quote(staff, action, made):
    q = frappe._dict(action.quote or {})
    name, phone, showroom = text(q.customer), text(q.phone, 20), q.showroom
    need(name and phone, "Add the customer name and phone number.")
    need(re.fullmatch(r"\+?[0-9][0-9 \-]{6,18}", phone), "Check the phone number.")
    need(isinstance(showroom, str) and frappe.db.exists("Branch", showroom), "Choose a showroom.")
    need(can(staff, "seeAllOrders") or showroom == staff.showroom, "This belongs to another showroom.")
    need(isinstance(q.lines, list) and 0 < len(q.lines) <= MAX_LINES, "Add at least one piece.")
    lines = [quote_line(line) for line in q.lines]

    with office(staff, made):
        customer = find_customer(name, phone) or make_customer(name, phone, made)
        address = make_address(customer, name, q.address, made) if q.address else None
        address = address or frappe.db.get_value("Customer", customer, "customer_primary_address")
        company = default_company()
        doc = frappe.get_doc(
            dict(
                doctype="Quotation", quotation_to="Customer", party_name=customer, company=company,
                transaction_date=nowdate(), valid_till=add_days(nowdate(), QUOTE_VALID_DAYS),
                selling_price_list=price_list(), ignore_pricing_rule=1, hw_showroom=showroom,
                customer_address=address,
                items=lines,
            )
        )
        doc.set_missing_values()
        apply_tax(doc)
        submit(doc, made)
    return doc.name


def quote_line(given):
    need(isinstance(given, dict), "Please update the app.")
    given = frappe._dict(given)
    qty = whole(given.qty)
    need(0 < qty <= 1000, "Quantity must be at least 1.")
    item = frappe.db.get_value("Item", {"name": text(given.code), "disabled": 0, "is_sales_item": 1}, "name")
    # The price always comes from ERPNext, never from the phone.
    price = item and get_price(item)
    need(price, "This product has no price. Ask the office.")
    spec = frappe._dict(given.spec if isinstance(given.spec, dict) else {})
    return dict(
        item_code=item, qty=qty, rate=price, price_list_rate=price,
        hw_wood=text(spec.wood), hw_polish=text(spec.polish), hw_fabric=text(spec.fabric),
        hw_size=text(spec.size), hw_special_note=text(spec.note, 500),
    )


def confirm(staff, action, made):
    found = get_quotes(staff, action.quoteId)
    need(found, "Quotation not found.")
    q = found[0]
    need(not q.get("orderId"), "This quotation is already an order.")
    advance = whole(action.advance)
    need(0 < advance <= q["total"], "Enter an advance between ₹1 and the full amount.")
    promised = date_of(action.promised, "Choose a delivery date from today on.")

    from erpnext.selling.doctype.quotation.quotation import make_sales_order

    with office(staff, made):
        source = frappe.get_doc("Quotation", q["id"])
        address = make_address(source.party_name, source.customer_name, action.address, made) if action.address else source.customer_address
        need(address, "Add the delivery address.")
        doc = make_sales_order(source.name)
        doc.delivery_date = promised
        doc.hw_showroom = source.hw_showroom
        doc.payment_schedule = []
        doc.customer_address = doc.shipping_address_name = address
        doc.place_of_supply = None  # worked out again from this address
        for row in doc.items:
            row.delivery_date = promised
            row.warehouse = row.warehouse or finished_goods(doc.company)
        apply_tax(doc)
        submit(doc, made)
        receive("Sales Order", doc.name, advance, action.method, staff, made)
    return doc.name


def default_company():
    company = frappe.defaults.get_global_default("company") or frappe.db.get_value("Company", {}, "name")
    need(company, "No company is set up in ERPNext.")
    return company


def find_customer(name, phone):
    """Same number and same name. A number alone could show one showroom another's customer."""
    digits = re.sub(r"\D", "", phone)[-10:]
    for row in frappe.get_all("Customer", {"customer_name": name, "disabled": 0}, ["name", "mobile_no"]):
        if re.sub(r"\D", "", row.mobile_no or "")[-10:] == digits:
            return row.name


def make_customer(name, phone, made):
    settings = frappe.get_single("Selling Settings")
    doc = frappe.get_doc(
        dict(
            doctype="Customer", customer_name=name, customer_type="Individual", mobile_no=phone,
            customer_group=settings.customer_group or frappe.db.get_value("Customer Group", {"is_group": 0}, "name"),
            territory=settings.territory or frappe.db.get_value("Territory", {"is_group": 0}, "name"),
            gst_category="Unregistered",
        )
    ).insert()
    made.append(("Customer", doc.name))
    return doc.name


def make_address(customer, title, given, made):
    from india_compliance.gst_india.constants import STATE_NUMBERS

    a = frappe._dict(given)
    line, city, pincode, state = text(a.line, 240), text(a.city), text(a.pincode, 6), text(a.state)
    need(line and city and state, "Fill in the street, town and state.")
    state = next((name for name in STATE_NUMBERS if name.lower() == state.lower()), None)
    need(state, "Check the state name.")
    need(re.fullmatch(r"[1-9][0-9]{5}", pincode), "The PIN code has six digits.")
    doc = frappe.get_doc(
        dict(
            doctype="Address", address_title=title, address_type="Shipping", address_line1=line[:140],
            address_line2=line[140:] or None, city=city, state=state, pincode=pincode, country="India",
            gst_category="Unregistered", links=[dict(link_doctype="Customer", link_name=customer)],
        )
    ).insert()
    made.append(("Address", doc.name))
    if not frappe.db.get_value("Customer", customer, "customer_primary_address"):
        frappe.db.set_value("Customer", customer, "customer_primary_address", doc.name)
    return doc.name


def apply_tax(doc):
    """CGST and SGST inside the company's state, IGST outside it."""
    from erpnext.controllers.accounts_controller import get_taxes_and_charges

    home = (frappe.db.get_value("Company", doc.company, "gstin") or "")[:2]
    there = frappe.db.get_value("Address", doc.customer_address, "gst_state_number") if doc.customer_address else home
    category = "Out-State" if home and there and home != there else "In-State"
    table = "Sales Taxes and Charges Template"
    template = frappe.db.get_value(table, {"company": doc.company, "tax_category": category, "disabled": 0})
    need(template, f"ERPNext has no sales GST template for {category}. Ask accounts.")
    doc.tax_category = category
    doc.taxes_and_charges = template
    doc.set("taxes", [])
    for row in get_taxes_and_charges(table, template):
        doc.append("taxes", row)


# ---------- money ----------


def pay(staff, action, made):
    order = find_order(staff, action.orderId)
    amount = whole(action.amount)
    need(amount > 0, "Enter the amount received.")
    # Totals can carry paise; the phone takes whole rupees, so allow rounding up to the next one.
    due = balance(order)
    need(amount < due + 1, "That is more than the balance.")
    amount = min(amount, due)
    with office(staff, made):
        billed = flt(frappe.db.get_value("Sales Order", order["id"], "per_billed"))
        if billed <= 0:
            receive("Sales Order", order["id"], amount, action.method, staff, made)
            return
        need(billed >= 99.99, "This order is partly billed. Ask accounts to record the payment.")
        left = amount
        for name in frappe.get_all("Sales Invoice Item", {"sales_order": order["id"], "docstatus": 1}, pluck="parent", distinct=True, order_by="parent"):
            owed = flt(frappe.db.get_value("Sales Invoice", name, "outstanding_amount"))
            if left > 0 and owed > 0:
                receive("Sales Invoice", name, min(left, owed), action.method, staff, made)
                left = flt(left - owed, 2)


def receive(doctype, name, amount, method, staff, made):
    from erpnext.accounts.doctype.payment_entry.payment_entry import get_payment_entry

    need(method in METHODS, "Choose how it was paid.")
    mode = METHODS[method]
    if not frappe.db.exists("Mode of Payment", mode):
        frappe.get_doc(dict(doctype="Mode of Payment", mode_of_payment=mode, type="Cash" if method == "Cash" else "Bank")).insert()
    company = frappe.db.get_value(doctype, name, "company")
    account = frappe.db.get_value("Mode of Payment Account", {"parent": mode, "company": company}, "default_account")
    if not account:
        account = frappe.db.get_value("Company", company, "default_cash_account" if method == "Cash" else "default_bank_account")
    account = account or frappe.db.get_value("Account", {"company": company, "account_type": "Cash" if method == "Cash" else "Bank", "is_group": 0, "disabled": 0})
    need(account, f"ERPNext has no account for {mode}. Ask accounts.")
    entry = get_payment_entry(doctype, name, party_amount=amount, bank_account=account)
    entry.mode_of_payment = mode
    entry.reference_no = f"Phone app, {staff.name}"
    entry.reference_date = nowdate()
    submit(entry, made)


# ---------- workshop ----------


def find_line(order, action):
    line = next((l for l in order["lines"] if l["id"] == action.lineId), None)
    need(line, "Piece not found.")
    return line


def release(staff, action, made):
    """Make the work order and move its materials to the workshop."""
    from erpnext.manufacturing.doctype.work_order.work_order import make_stock_entry

    order = find_order(staff, action.orderId)
    line = find_line(order, action)
    need(not line["released"], "This piece is already in the workshop.")
    row = frappe.get_doc("Sales Order Item", line["id"])
    bom = frappe.db.get_value("BOM", {"item": row.item_code, "is_active": 1, "is_default": 1, "docstatus": 1})
    need(bom, f"{line['item']} has no recipe (BOM) in ERPNext yet.")
    planned = sum(
        flt(q) for q in frappe.get_all(
            "Work Order", {"sales_order_item": row.name, "docstatus": 1, "status": ["not in", ["Stopped", "Closed"]]}, pluck="qty")
    )
    with office(staff, made):
        company = frappe.db.get_value("Sales Order", order["id"], "company")
        defaults = frappe.db.get_value("Company", company, ["abbr", "default_wip_warehouse"], as_dict=True)
        wip = defaults.default_wip_warehouse or frappe.db.exists("Warehouse", f"Work In Progress - {defaults.abbr}")
        need(wip, "Set the Work In Progress warehouse on the company in ERPNext.")
        work = frappe.get_doc(
            dict(
                doctype="Work Order", production_item=row.item_code, qty=flt(row.stock_qty) - planned, company=company,
                bom_no=bom, sales_order=order["id"], sales_order_item=row.name, wip_warehouse=wip,
                fg_warehouse=row.warehouse or finished_goods(company), planned_start_date=now_datetime(), use_multi_level_bom=0,
            )
        )
        work.set_work_order_operations()
        work.get_items_and_operations_from_bom()
        need(work.operations, f"The recipe for {line['item']} has no workshop stages.")
        submit(work, made)
        if not work.skip_transfer:
            submit(frappe.get_doc(make_stock_entry(work.name, "Material Transfer for Manufacture", work.qty)), made)


def finished_goods(company):
    row = frappe.db.get_value("Company", company, ["abbr", "default_fg_warehouse"], as_dict=True)
    return row.default_fg_warehouse or frappe.db.exists("Warehouse", f"Finished Goods - {row.abbr}")


def find_job(staff, action):
    """The open job card for the stage this piece is at, and that stage."""
    order = find_order(staff, action.orderId)
    line = find_line(order, action)
    stage = current_stage(line) if line["released"] else None
    need(stage, "There is no work waiting on this piece.")
    need(staff.role != "worker" or stage["stage"] == staff.stage, f"This piece is at {stage['stage']} now.")
    card = frappe.db.get_value(
        "Job Card",
        {"work_order": ["in", open_work(line["id"])], "operation": stage["stage"], "docstatus": 0},
        "name", order_by="creation",
    )
    need(card, "ERPNext has no open job card for this stage. Ask the office.")
    return line, stage, card


def open_work(row_name):
    rows = frappe.get_all(
        "Work Order", {"sales_order_item": row_name, "docstatus": 1, "status": ["not in", ["Stopped", "Closed"]]},
        ["name", "qty", "produced_qty"], order_by="creation",
    )
    return next(([r.name] for r in rows if flt(r.produced_qty) < flt(r.qty)), [""])


def start(staff, action, made):
    line, stage, name = find_job(staff, action)
    need(not line.get("problem"), "The problem on this piece must be cleared first.")
    need(not stage.get("startedAt"), "This job has already started.")
    with office(staff, made):
        card = frappe.get_doc("Job Card", name)
        card.hw_worker = staff.id
        card.append("time_logs", dict(from_time=now_datetime()))
        card.save()


def finish(staff, action, made):
    line, stage, name = find_job(staff, action)
    need(not line.get("problem"), "The problem on this piece must be cleared first.")
    need(stage.get("startedAt"), "Start the job first.")
    with office(staff, made):
        card = frappe.get_doc("Job Card", name)
        for log in card.time_logs:
            if not log.to_time:
                log.to_time = now_datetime()
        left = flt(card.for_quantity) - sum(flt(log.completed_qty) for log in card.time_logs)
        card.time_logs[-1].completed_qty = flt(card.time_logs[-1].completed_qty) + left
        card.hw_worker = staff.id
        card.save()
        submit(card, made)
        put_in_stock(card.work_order, made)


def put_in_stock(work_order, made):
    """After the last stage, book the finished piece into stock so it can be delivered."""
    from erpnext.manufacturing.doctype.work_order.work_order import make_stock_entry

    work = frappe.get_doc("Work Order", work_order)
    left = flt(work.qty) - flt(work.produced_qty)
    if left > 0 and all(flt(op.completed_qty) >= flt(work.qty) for op in work.operations):
        submit(frappe.get_doc(make_stock_entry(work.name, "Manufacture", left)), made)


def problem(staff, action, made):
    words = text(action.text, 300)
    need(words, "Say what is wrong.")
    _line, _stage, name = find_job(staff, action)
    with office(staff, made):
        card = frappe.get_doc("Job Card", name)
        for log in card.time_logs:
            if not log.to_time:
                # Stopped time is not labour time.
                log.to_time = now_datetime()
                card.is_paused = 1
        card.update(dict(hw_problem=words, hw_problem_by=staff.id, hw_problem_at=now_datetime()))
        card.save()


def resolve(staff, action, made):
    line, _stage, name = find_job(staff, action)
    need(line.get("problem"), "There is no problem on this piece.")
    with office(staff, made):
        card = frappe.get_doc("Job Card", name)
        card.add_comment("Comment", f"Problem cleared by {staff.name}: {frappe.utils.escape_html(card.hw_problem)}")
        if card.is_paused:
            card.is_paused = 0
            card.append("time_logs", dict(from_time=now_datetime()))
        card.update(dict(hw_problem=None, hw_problem_by=None, hw_problem_at=None))
        card.save()


# ---------- delivery ----------


def schedule(staff, action, made):
    order = find_order(staff, action.orderId)
    need(all_made(order), "Some pieces are not finished yet.")
    day = date_of(action.date, "That date has passed.")
    need(action.crewId in [c["id"] for c in get_crews()], "Choose a delivery crew.")
    with office(staff, made):
        # Stages finished at a desk may still be waiting for this step.
        for line in order["lines"]:
            for name in filter(None, open_work(line["id"])):
                put_in_stock(name, made)
        doc = frappe.get_doc("Sales Order", order["id"])
        doc.db_set({"hw_delivery_date": day, "hw_delivery_crew": action.crewId})
        crew = frappe.db.get_value("User", action.crewId, "first_name")
        doc.add_comment("Comment", f"Truck booked for {day} with {crew} by {staff.name}")


def deliver(staff, action, made):
    order = find_order(staff, action.orderId)
    need(all_made(order), "Some pieces are not finished yet.")
    need(order.get("onAccount") or balance(order) <= 0, "Collect the balance first.")
    need(action.photo, "Take a photo of the furniture in place.")
    received_by = text(action.receivedBy)
    need(received_by, "Write who received it.")
    signature = signature_image(action.signature)
    photo = read_photo(action.photo)

    from erpnext.selling.doctype.sales_order.sales_order import make_delivery_note

    with office(staff, made):
        note = make_delivery_note(order["id"])
        need(note.get("items"), "ERPNext has nothing left to deliver on this order.")
        note.update(dict(hw_received_by=received_by, hw_crew=staff.id, hw_handed_over_at=now_datetime(), hw_signature=signature))
        note.insert()
        file = frappe.get_doc(
            dict(doctype="File", file_name=f"{note.name}-handover.jpg", content=photo, is_private=1,
                 attached_to_doctype="Delivery Note", attached_to_name=note.name, attached_to_field="hw_photo")
        ).insert()
        note.hw_photo = file.file_url
        submit(note, made)


def read_photo(data):
    """Check it really is a picture, shrink it, and drop hidden data such as the GPS position."""
    from PIL import Image, ImageOps

    need(isinstance(data, str) and len(data) < MAX_PHOTO_BYTES * 4 / 3, "The photo is too large. Take it again.")
    try:
        picture = Image.open(io.BytesIO(base64.b64decode(data.split(",")[-1], validate=True)), formats=["JPEG", "PNG", "WEBP"])
        if picture.width * picture.height > 120_000_000:
            raise ValueError
        picture = ImageOps.exif_transpose(picture).convert("RGB")
    except (binascii.Error, OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        picture = None
    need(picture, "The photo could not be read. Take it again.")
    picture.thumbnail((1600, 1600))
    out = io.BytesIO()
    picture.save(out, "JPEG", quality=80)
    return out.getvalue()


HANDLERS = {
    "quote": ("quote", quote, None),
    "confirm": ("quote", confirm, "Quotation"),
    "pay": ("takePayment", pay, "Sales Order"),
    "release": ("planWork", release, "Sales Order"),
    "start": ("doWork", start, "Sales Order"),
    "finish": ("doWork", finish, "Sales Order"),
    "problem": ("doWork", problem, "Sales Order"),
    "resolve": ("planWork", resolve, "Sales Order"),
    "schedule": ("scheduleDelivery", schedule, "Sales Order"),
    "deliver": ("deliver", deliver, "Sales Order"),
}
