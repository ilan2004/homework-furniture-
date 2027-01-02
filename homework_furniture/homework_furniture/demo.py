"""Demo data. Run on a NEW, EMPTY site only:

    bench --site <site> execute homework_furniture.demo.run

Product names and pre-tax list prices come from homeworkliving.in (22 Dec 2026).
Everything else is invented for the demo: customers, suppliers, GSTINs, recipes
(bills of materials), material rates, labour times, orders and payments.
"""

import frappe
from frappe.utils import add_days, add_to_date, flt, get_datetime, getdate, nowdate

COMPANY = "Homework Living (Demo)"
ABBR = "HL"
STATES = {"Kerala": "32", "Karnataka": "29"}

# name: (pre-tax price, group, HSN, kind)
PRODUCTS = {
    "Ektha Sofa": (154793, "Sofas", "94016100", "sofa"),
    "Eleanor Sofa": (113057, "Sofas", "94016100", "sofa"),
    "Dia Bedcot": (105207, "Beds", "94035010", "bed"),
    "Paloma Bedside Table": (25400, "Tables", "94036000", "small"),
    "Lira Dining Chair": (22404, "Chairs", "94016100", "chair"),
    "Vana Dining Table": (78875, "Tables", "94036000", "table"),
    "Lento Center Table": (13500, "Tables", "94036000", "small"),
}
# name: (unit, invented rate, HSN, opening qty)
MATERIALS = {
    "Ash Wood": ("Cubic Foot", 2800, "44079500", 250),
    "Foam 40 Density": ("Kg", 420, "39211310", 200),
    "Upholstery Fabric - Cream Woven": ("Meter", 850, "54077300", 200),
    "Polish - Natural Matt": ("Litre", 650, "32089090", 100),
    "Furniture Hardware Set": ("Nos", 450, "83024200", 200),
}
RECIPES = {
    "sofa": [("Ash Wood", 6), ("Foam 40 Density", 14), ("Upholstery Fabric - Cream Woven", 12),
             ("Polish - Natural Matt", 2), ("Furniture Hardware Set", 1)],
    "bed": [("Ash Wood", 9), ("Polish - Natural Matt", 3), ("Furniture Hardware Set", 2)],
    "table": [("Ash Wood", 6), ("Polish - Natural Matt", 2), ("Furniture Hardware Set", 1)],
    "small": [("Ash Wood", 1.5), ("Polish - Natural Matt", 0.5), ("Furniture Hardware Set", 1)],
    "chair": [("Ash Wood", 1), ("Foam 40 Density", 1), ("Upholstery Fabric - Cream Woven", 0.8),
              ("Polish - Natural Matt", 0.4), ("Furniture Hardware Set", 1)],
}
# stage: (work area, invented hourly rate, minutes per piece)
STAGES = {
    "Cutting": ("Machine Shop", 250, 60),
    "Joinery": ("Carpentry", 220, 120),
    "Polishing": ("Polish Booth", 200, 90),
    "Upholstery": ("Upholstery Room", 220, 90),
    "Quality Check": ("Finishing Area", 180, 20),
}


def run():
    if frappe.db.count("Company"):
        frappe.throw("This site already has a company. Run the demo on a new, empty site.")
    setup_company()
    frappe.set_user("Administrator")
    setup_masters()
    make_orders()
    prepare_phone_app()
    frappe.db.commit()
    print("Demo ready")


# ---------- setup ----------

def setup_company():
    from frappe.desk.page.setup_wizard.setup_wizard import setup_complete

    today = getdate(nowdate())
    year = today.year if today.month >= 4 else today.year - 1
    setup_complete(dict(
        language="English", country="India", timezone="Asia/Kolkata", currency="INR",
        full_name="Demo Owner", email="owner@example.com",
        password=frappe.generate_hash(length=20),
        company_name=COMPANY, company_abbr=ABBR, chart_of_accounts="Standard",
        fy_start_date=f"{year}-04-01", fy_end_date=f"{year + 1}-03-31",
        bank_account="Bank Account", default_gst_rate="18.0", enable_audit_trail=0,
        enable_telemetry=0, setup_demo=0,
    ))
    if not frappe.db.exists("Company", COMPANY):
        frappe.throw("Company setup did not finish")


def demo_gstin(state, letters):
    """An invented GSTIN with a valid check digit."""
    body = f"{STATES[state]}{letters}0000A1Z"
    chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    total = 0
    for i, char in enumerate(body):
        value = chars.index(char) * (1 + i % 2)
        total += value // 36 + value % 36
    return body + chars[(36 - total % 36) % 36]


def insert(doctype, **values):
    return frappe.get_doc(dict(doctype=doctype, **values)).insert(ignore_permissions=True)


def submit(doc):
    doc.flags.ignore_permissions = True
    if doc.is_new():
        doc.insert()
    doc.submit()
    return doc


def wh(name):
    return f"{name} - {ABBR}"


def add_address(party_type, party, title, city, state, pincode, gstin=None):
    return insert(
        "Address", address_title=title, address_type="Billing", address_line1="Demo address",
        city=city, state=state, pincode=pincode, country="India", gstin=gstin,
        gst_category="Registered Regular" if gstin else "Unregistered",
        is_primary_address=1, is_shipping_address=1, is_your_company_address=party_type == "Company",
        links=[dict(link_doctype=party_type, link_name=party)],
    )


def setup_masters():
    frappe.db.set_single_value("Stock Settings", "allow_negative_stock", 0)
    frappe.db.set_single_value("Manufacturing Settings", "disable_capacity_planning", 1)
    frappe.db.set_single_value("Manufacturing Settings", "enable_operations_and_job_cards", 1)

    gstin = demo_gstin("Kerala", "AAACD")
    company = frappe.get_doc("Company", COMPANY)
    company.gstin, company.gst_category = gstin, "Registered Regular"
    # Labour added to finished goods is credited here.
    company.default_operating_cost_account = frappe.db.get_value(
        "Account", {"company": COMPANY, "account_type": "Expenses Included In Valuation", "is_group": 0})
    company.save()
    add_address("Company", COMPANY, "Demo Calicut", "Kozhikode", "Kerala", "673631", gstin)

    for name in ("Showroom Calicut", "Showroom Kochi", "Showroom Bangalore"):
        insert("Warehouse", warehouse_name=name, company=COMPANY, parent_warehouse=wh("All Warehouses"))

    for uom in ("Cubic Foot", "Kg", "Meter", "Litre", "Nos"):
        if not frappe.db.exists("UOM", uom):
            insert("UOM", uom_name=uom)
    for group in ("Sofas", "Beds", "Tables", "Chairs"):
        insert("Item Group", item_group_name=group, parent_item_group="All Item Groups")

    for name, (uom, rate, hsn, _qty) in MATERIALS.items():
        make_item(name, "Raw Material", uom, hsn, is_sales_item=0, valuation_rate=rate)
    for name, (area, hourly, _minutes) in STAGES.items():
        insert("Workstation", workstation_name=area, production_capacity=20,
               workstation_costs=[dict(operating_component=wage_component(), operating_cost=hourly)])
        insert("Operation", name=name, workstation=area)
    buy_materials()
    for name, (price, group, hsn, kind) in PRODUCTS.items():
        make_item(name, group, "Nos", hsn, is_purchase_item=0, include_item_in_manufacturing=0)
        insert("Item Price", item_code=name, price_list="Standard Selling", price_list_rate=price)
        make_bom(name, kind)


def wage_component():
    existing = frappe.get_all("Workstation Operating Component", pluck="name", limit=1)
    return existing[0] if existing else insert("Workstation Operating Component", component_name="Wages").name


def make_item(name, group, uom, hsn, **extra):
    if not frappe.db.exists("GST HSN Code", hsn):
        insert("GST HSN Code", hsn_code=hsn, description="Demo")
    insert("Item", item_code=name, item_name=name, item_group=group, stock_uom=uom, gst_hsn_code=hsn,
           is_stock_item=1, item_defaults=[dict(company=COMPANY, default_warehouse=wh(
               "Stores" if group == "Raw Material" else "Finished Goods"))], **extra)


def make_bom(name, kind):
    padded = kind in ("sofa", "chair")
    submit(frappe.get_doc(dict(
        doctype="BOM", item=name, company=COMPANY, quantity=1, with_operations=1, is_default=1, is_active=1,
        rm_cost_as_per="Valuation Rate", transfer_material_against="Work Order",
        items=[dict(item_code=code, qty=qty, uom=MATERIALS[code][0], stock_uom=MATERIALS[code][0],
                    rate=MATERIALS[code][1], source_warehouse=wh("Stores")) for code, qty in RECIPES[kind]],
        operations=[dict(operation=op, workstation=area, time_in_mins=minutes, hour_rate=hourly, sequence_id=i)
                    for i, (op, (area, hourly, minutes)) in enumerate(
                        ((k, v) for k, v in STAGES.items() if padded or k != "Upholstery"), 1)],
    )))


def tax_template(kind, interstate=False):
    category = "Out-State" if interstate else "In-State"
    doctype = f"{kind} Taxes and Charges Template"
    name = frappe.db.get_value(doctype, {"company": COMPANY, "tax_category": category, "disabled": 0})
    if not name:
        frappe.throw(f"No {kind} GST template for {category}")
    return name


def apply_tax(doc, kind, interstate=False):
    from erpnext.controllers.accounts_controller import get_taxes_and_charges

    doctype = f"{kind} Taxes and Charges Template"
    doc.taxes_and_charges = tax_template(kind, interstate)
    doc.set("taxes", [])
    for row in get_taxes_and_charges(doctype, doc.taxes_and_charges):
        doc.append("taxes", row)


def buy_materials():
    supplier = insert("Supplier", supplier_name="Demo Timber & Materials", supplier_group="Raw Material",
                      gst_category="Registered Regular", gstin=demo_gstin("Kerala", "AABCT"))
    add_address("Supplier", supplier.name, supplier.name, "Kozhikode", "Kerala", "673001", supplier.gstin)
    bill_date = add_days(nowdate(), -50)
    bill = frappe.get_doc(dict(
        doctype="Purchase Invoice", supplier=supplier.name, company=COMPANY, update_stock=1, set_posting_time=1,
        posting_date=bill_date, bill_no="DEMO-101", bill_date=bill_date, due_date=add_days(bill_date, 60),
        items=[dict(item_code=code, qty=qty, rate=rate, uom=uom, warehouse=wh("Stores"))
               for code, (uom, rate, _hsn, qty) in MATERIALS.items()],
    ))
    apply_tax(bill, "Purchase")
    submit(bill)


# ---------- orders ----------

def make_customer(name, city, state, pincode, group="Individual", gstin=None):
    customer = insert("Customer", customer_name=name, customer_type="Company" if gstin else "Individual",
                      customer_group=group, territory="India",
                      gst_category="Registered Regular" if gstin else "Unregistered", gstin=gstin)
    add_address("Customer", customer.name, name, city, state, pincode, gstin)
    return customer.name


def line(item, qty=1, discount=0, **spec):
    return dict(item_code=item, qty=qty, rate=flt(PRODUCTS[item][0] * (1 - discount / 100), 2),
                price_list_rate=PRODUCTS[item][0], discount_percentage=discount,
                **{f"hw_{key}": value for key, value in spec.items()})


def quote(customer, lines, days_ago, interstate=False, send=True):
    date = add_days(nowdate(), -days_ago)
    doc = frappe.get_doc(dict(
        doctype="Quotation", quotation_to="Customer", party_name=customer, company=COMPANY,
        transaction_date=date, valid_till=add_days(date, 60), selling_price_list="Standard Selling",
        ignore_pricing_rule=1, items=lines))
    doc.set_missing_values()
    apply_tax(doc, "Sales", interstate)
    doc.insert()
    return submit(doc) if send else doc


def order(quotation, due_in, days_ago, advance_percent):
    from erpnext.selling.doctype.quotation.quotation import make_sales_order

    doc = make_sales_order(quotation.name)
    doc.transaction_date = add_days(nowdate(), -days_ago)
    doc.delivery_date = add_days(nowdate(), due_in)
    doc.payment_schedule = []
    for row in doc.items:
        row.delivery_date = doc.delivery_date
        row.warehouse = wh("Finished Goods")
    submit(doc)
    receive_payment("Sales Order", doc.name, flt((doc.rounded_total or doc.grand_total) * advance_percent / 100, 0),
                    doc.transaction_date, "Advance")
    doc.reload()
    return doc


def receive_payment(doctype, name, amount, date, note):
    from erpnext.accounts.doctype.payment_entry.payment_entry import get_payment_entry

    bank = frappe.db.get_value("Account", {"company": COMPANY, "account_type": "Bank", "is_group": 0})
    entry = get_payment_entry(doctype, name, party_amount=amount, bank_account=bank)
    entry.posting_date = entry.reference_date = date
    entry.reference_no = f"UPI-DEMO-{note}"
    submit(entry)


def produce(sales_order, row, stages_done, finish=False, days_ago=1):
    """Release a work order and complete the first few stages on its job cards."""
    from erpnext.manufacturing.doctype.work_order.work_order import make_stock_entry

    start = get_datetime(f"{add_days(nowdate(), -days_ago)} 09:00:00")
    work = frappe.get_doc(dict(
        doctype="Work Order", production_item=row.item_code, qty=row.qty, company=COMPANY,
        bom_no=frappe.db.get_value("BOM", {"item": row.item_code, "is_default": 1, "docstatus": 1}),
        sales_order=sales_order.name, sales_order_item=row.name, source_warehouse=wh("Stores"),
        wip_warehouse=wh("Work In Progress"), fg_warehouse=wh("Finished Goods"), planned_start_date=start,
        use_multi_level_bom=0))
    work.set_work_order_operations()
    work.get_items_and_operations_from_bom()
    submit(work)

    transfer = frappe.get_doc(make_stock_entry(work.name, "Material Transfer for Manufacture", row.qty))
    submit(transfer)

    cards = frappe.get_all("Job Card", {"work_order": work.name, "docstatus": 0}, order_by="sequence_id", pluck="name")
    for name in cards[:stages_done]:
        card = frappe.get_doc("Job Card", name)
        end = add_to_date(start, minutes=max(10, card.time_required or 60))
        card.append("time_logs", dict(from_time=start, to_time=end, completed_qty=card.for_quantity))
        submit(card)
        start = end
    if finish:
        submit(frappe.get_doc(make_stock_entry(work.name, "Manufacture", row.qty)))
    return work


def deliver_and_bill(sales_order):
    from erpnext.selling.doctype.sales_order.sales_order import make_delivery_note
    from erpnext.stock.doctype.delivery_note.delivery_note import make_sales_invoice

    # Balance is collected before the truck leaves.
    sales_order.reload()
    balance = flt(sales_order.rounded_total or sales_order.grand_total) - flt(sales_order.advance_paid)
    receive_payment("Sales Order", sales_order.name, balance, nowdate(), "Balance")
    note = submit(make_delivery_note(sales_order.name))
    invoice = make_sales_invoice(note.name)
    invoice.allocate_advances_automatically = 1
    invoice.only_include_allocated_payments = 1
    submit(invoice)


def make_orders():
    ash = dict(wood="Solid ash wood")

    # 1. Finished story: quotation to paid GST invoice.
    asha = make_customer("Asha Menon (Demo)", "Kozhikode", "Kerala", "673001")
    done = order(quote(asha, [line("Ektha Sofa", discount=15, polish="Natural bleached matt",
                 fabric="Cream woven", size="2740 L x 800 W x 900 H mm", **ash)], 32), 2, 30, 50)
    produce(done, done.items[0], 5, finish=True, days_ago=3)
    deliver_and_bill(done)

    # 2. Late, waiting in upholstery.
    rahul = make_customer("Rahul Nair (Demo)", "Kochi", "Kerala", "682017")
    late = order(quote(rahul, [line("Eleanor Sofa", polish="Walnut matt", fabric="Olive linen, lot 14",
                 size="3 seater", special_note="Lift is narrow. Legs to be fitted at site.", **ash)], 52), -5, 48, 50)
    produce(late, late.items[0], 3, days_ago=6)

    # 3. Two items at different stages, due this week.
    joseph = make_customer("Joseph Family (Demo)", "Thrissur", "Kerala", "680001")
    risk = order(quote(joseph, [
        line("Dia Bedcot", polish="Natural matt", size="6.5 x 6 ft", **ash),
        line("Paloma Bedside Table", qty=2, polish="Natural matt", size="Standard", **ash)], 40), 4, 38, 40)
    produce(risk, risk.items[0], 2, days_ago=2)

    # 4. Made and waiting for the truck to Bangalore (IGST).
    kavya = make_customer("Kavya Rao (Demo)", "Bengaluru", "Karnataka", "560038")
    ready = order(quote(kavya, [line("Vana Dining Table", polish="Teak tone satin", size="6 seater", **ash)],
                        36, interstate=True), 3, 34, 50)
    produce(ready, ready.items[0], 4, finish=True, days_ago=4)

    # 5. Hotel project, comfortably on time.
    hotel = make_customer("Lakeview Resort (Demo)", "Wayanad", "Kerala", "673576", "Commercial",
                          demo_gstin("Kerala", "AADCL"))
    project = order(quote(hotel, [line("Lira Dining Chair", qty=24, discount=12, polish="Dark walnut",
                    fabric="Rust contract fabric", size="Standard", **ash)], 14), 25, 10, 30)
    produce(project, project.items[0], 1, days_ago=2)

    # 6. Still a quotation.
    arun = make_customer("Arun Thomas (Demo)", "Kochi", "Kerala", "682024")
    quote(arun, [line("Lento Center Table", polish="Natural matt", size="Standard", **ash),
                 line("Eleanor Sofa", polish="Natural matt", fabric="Not chosen yet", size="4 seater", **ash)], 2)


# ---------- phone app ----------

# Invented range. Replace with the real swatch book in the Homework Swatch list.
SWATCHES = {
    "Fabric": {"Cream woven": "#DDD3BF", "Olive linen": "#7B7F55", "Rust contract fabric": "#A4472A",
               "Slate wool": "#5C6770", "Ink velvet": "#2F3A4A"},
    "Polish": {"Natural matt": "#C99B63", "Natural bleached matt": "#DCC097", "Teak tone satin": "#A86B35",
               "Walnut matt": "#6F4A2F", "Dark walnut": "#46301F"},
}
SHOWROOM_OF = {
    "Asha Menon (Demo)": "Calicut", "Rahul Nair (Demo)": "Kochi", "Joseph Family (Demo)": "Kochi",
    "Kavya Rao (Demo)": "Bangalore", "Lakeview Resort (Demo)": "Calicut", "Arun Thomas (Demo)": "Kochi",
}
# login: (first name, role, showroom or stage)
PHONE_USERS = {
    "owner": ("Haris", "Homework Owner", {}),
    "kochi": ("Faisal", "Homework Sales", {"hw_showroom": "Kochi"}),
    "calicut": ("Anjali", "Homework Sales", {"hw_showroom": "Calicut"}),
    "production": ("Meera", "Homework Production", {}),
    "upholstery": ("Biju", "Homework Workshop", {"hw_stage": "Upholstery"}),
    "polishing": ("Ramesh", "Homework Workshop", {"hw_stage": "Polishing"}),
    "truck": ("Salim", "Homework Delivery", {}),
}


def prepare_phone_app():
    """Add what the phone app needs to the demo data. Safe to run again, and on an older demo site."""
    for number, (customer, showroom) in enumerate(SHOWROOM_OF.items(), 1):
        for doctype, field in (("Sales Order", "customer"), ("Quotation", "party_name")):
            for name in frappe.get_all(doctype, {field: customer, "hw_showroom": ["is", "not set"]}, pluck="name"):
                frappe.db.set_value(doctype, name, "hw_showroom", showroom, update_modified=False)
        if frappe.db.exists("Customer", customer) and not frappe.db.get_value("Customer", customer, "mobile_no"):
            # 00000 numbers cannot be dialled, so a demo tap never rings a real person.
            frappe.db.set_value("Customer", customer, "mobile_no", f"+91 00000 {number:05d}")
    if frappe.db.exists("Customer", "Lakeview Resort (Demo)"):
        frappe.db.set_value("Customer", "Lakeview Resort (Demo)", "hw_on_account", 1)
    for kind, swatches in SWATCHES.items():
        for name, colour in swatches.items():
            if not frappe.db.exists("Homework Swatch", name):
                insert("Homework Swatch", swatch_name=name, kind=kind, colour=colour)
    for name in ("Paloma Bedside Table", "Lento Center Table"):
        frappe.db.set_value("Item", name, "hw_kind", "small")


def phone_users():
    """Create or reset the demo phone logins and print one shared new password.

        bench --site <site> execute homework_furniture.demo.phone_users
    """
    from frappe.utils.password import update_password

    if not frappe.db.exists("Company", COMPANY):
        frappe.throw("These invented people are for the demo site only.")
    prepare_phone_app()
    password = frappe.generate_hash(length=12)
    frappe.flags.mute_emails = True
    for login, (first_name, role, extra) in PHONE_USERS.items():
        email = f"{login}@example.com"
        # The demo's own set-up already uses owner@example.com for an administrator.
        email = "haris@example.com" if login == "owner" else email
        if not frappe.db.exists("User", email):
            insert("User", email=email, username=f"demo-{login}", first_name=first_name, send_welcome_email=0,
                   roles=[dict(role=role)], **extra)
        update_password(email, password)
    frappe.db.set_single_value("System Settings", "allow_login_using_user_name", 1)
    frappe.db.commit()
    print("Usernames:", ", ".join(f"demo-{login}" for login in PHONE_USERS))
    print("Password for all of them:", password)
