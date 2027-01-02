"""Phone app server tests.

Run on a fresh demo site, after homework_furniture.demo.phone_users. They make
real documents and do not undo them.
"""

import base64
import io
import unittest
import uuid

import frappe
from frappe.utils import add_days, flt, nowdate

from homework_furniture.mobile.actions import act
from homework_furniture.mobile.roles import RuleError, get_staff
from homework_furniture.mobile.snapshot import signature_image, sync

USERS = dict(
    owner="haris@example.com", kochi="kochi@example.com", calicut="calicut@example.com",
    production="production@example.com", upholstery="upholstery@example.com",
    polishing="polishing@example.com", truck="truck@example.com",
)


def view(who):
    frappe.set_user(USERS[who])
    return sync()


def do(who, type, request_id=None, **values):
    frappe.set_user(USERS[who])
    return act(request_id or str(uuid.uuid4()), dict(type=type, **values))


def order_of(data, customer):
    return next((o for o in data["orders"] if o["customer"].startswith(customer)), None)


def photo():
    from PIL import Image

    out = io.BytesIO()
    image = Image.new("RGB", (2400, 1200), "#A4472A")
    exif = image.getexif()
    exif[0x010E] = "secret place"
    image.save(out, "JPEG", exif=exif)
    return base64.b64encode(out.getvalue()).decode()


class TestMobile(unittest.TestCase):
    def tearDown(self):
        frappe.set_user("Administrator")

    def refuses(self, words, who, type, **values):
        with self.assertRaises(RuleError) as caught:
            do(who, type, **values)
        self.assertIn(words, str(caught.exception))
        frappe.db.rollback()

    def test_1_each_role_sees_only_its_own(self):
        owner = view("owner")
        self.assertEqual(len([o for o in owner["orders"] if not o.get("delivered")]), 4)
        self.assertEqual({o["showroom"] for o in view("kochi")["orders"]}, {"Kochi"})
        self.assertEqual(view("truck")["orders"], [])
        self.assertNotIn("collected", view("kochi"))
        self.assertEqual(len(owner["collected"]), 6)
        self.assertGreater(sum(week["amount"] for week in owner["collected"]), 0)
        for o in owner["orders"]:
            self.assertAlmostEqual(sum(p["amount"] for p in o["payments"]), o["paid"], 1, o["id"])
        jobs = view("upholstery")["orders"]
        self.assertEqual([l["item"] for o in jobs for l in o["lines"]], ["Eleanor Sofa"])
        for who in ("production", "upholstery", "polishing"):
            data = view(who)
            self.assertTrue(data["orders"])
            self.assertEqual(data["quotes"], [])
            self.assertEqual(data["catalog"]["products"], [])
            self.assertNotIn("collected", data)
            for o in data["orders"]:
                self.assertNotIn("total", o)
                self.assertNotIn("payments", o)
                self.assertNotIn("paid", o)
                self.assertEqual(o["phone"] + o["address"], "")

    def test_2_app_roles_open_nothing_else_in_erpnext(self):
        for user in USERS.values():
            for doctype in ("Sales Order", "Customer", "Payment Entry", "Job Card", "Homework Phone Login"):
                self.assertFalse(frappe.has_permission(doctype, "read", user=user), (user, doctype))

    def test_3_people_cannot_change_their_own_showroom(self):
        frappe.set_user(USERS["kochi"])
        doc = frappe.get_doc("User", USERS["kochi"])
        doc.hw_showroom = "Calicut"
        doc.append("roles", dict(role="Homework Owner"))
        try:
            doc.save()
        except frappe.PermissionError:
            pass
        frappe.db.rollback()
        frappe.clear_cache(user=USERS["kochi"])
        staff = get_staff(USERS["kochi"])
        self.assertEqual((staff.role, staff.showroom), ("sales", "Kochi"))

    def test_4_wrong_role_or_showroom_is_refused(self):
        rahul = order_of(view("owner"), "Rahul")
        piece = dict(orderId=rahul["id"], lineId=rahul["lines"][0]["id"])
        self.refuses("role", "upholstery", "pay", orderId=rahul["id"], amount=1, method="Cash")
        self.refuses("role", "kochi", "release", **piece)
        self.refuses("not found", "calicut", "pay", orderId=rahul["id"], amount=1, method="Cash")
        self.refuses("not found", "polishing", "start", **piece)
        self.refuses("Start", "upholstery", "finish", **piece)
        self.refuses("more than", "kochi", "pay", orderId=rahul["id"], amount=10**7, method="Cash")
        self.refuses("received", "kochi", "pay", orderId=rahul["id"], amount=-5, method="Cash")
        self.refuses("received", "kochi", "pay", orderId=rahul["id"], amount="5", method="Cash")
        self.refuses("not finished", "production", "schedule", orderId=rahul["id"], date=nowdate(), crewId=USERS["truck"])
        self.refuses("another showroom", "kochi", "quote", quote=dict(
            customer="X", phone="0000000009", showroom="Calicut", lines=[dict(code="Ektha Sofa", qty=1, spec={})]))

    def test_5_same_payment_sent_twice_counts_once(self):
        rahul = order_of(view("kochi"), "Rahul")
        before = rahul["paid"]
        same = str(uuid.uuid4())
        for _ in range(2):
            data = do("kochi", "pay", same, orderId=rahul["id"], amount=1000, method="UPI")
        rahul = order_of(data, "Rahul")
        self.assertEqual(rahul["paid"], before + 1000)
        last = rahul["payments"][-1]
        self.assertEqual((last["amount"], last["method"], last["by"]), (1000, "UPI", "Faisal"))
        self.assertEqual(frappe.db.get_value("Homework Phone Action", same, "user"), USERS["kochi"])

    def test_6_whole_order_from_quotation_to_signature(self):
        address = dict(line="Demo road", city="Kochi", pincode="682020", state="Kerala")
        wish = dict(customer="Sara Mathew (Demo)", phone="+91 00000 00042", showroom="Kochi", total=1, lines=[
                    dict(code="Eleanor Sofa", qty=1, price=1, spec=dict(
                        wood="Solid ash wood", polish="Walnut matt", fabric="Ink velvet", size="3 seater", note="Narrow <b>lift</b>"))])
        data = do("kochi", "quote", quote=wish)
        quote = next(q for q in data["quotes"] if q["customer"].startswith("Sara"))
        self.assertEqual(quote["total"], round(113057 * 1.18))  # the phone's own price is ignored
        deal = dict(quoteId=quote["id"], promised=add_days(nowdate(), 45), advance=50000, method="UPI")
        self.refuses("address", "kochi", "confirm", **deal)
        self.refuses("not found", "calicut", "confirm", **deal)
        data = do("kochi", "confirm", address=address, **deal)
        order = order_of(data, "Sara")
        self.assertEqual(flt(order["total"] - order["paid"]), quote["total"] - 50000)
        self.assertEqual(frappe.db.get_value("Sales Order", order["id"], ["owner", "hw_showroom"]), (USERS["kochi"], "Kochi"))

        piece = dict(orderId=order["id"], lineId=order["lines"][0]["id"])
        data = do("production", "release", **piece)
        self.refuses("already", "production", "release", **piece)
        stages = [s["stage"] for s in order_of(data, "Sara")["lines"][0]["stages"]]
        self.assertEqual(stages, ["Cutting", "Joinery", "Polishing", "Upholstery", "Quality Check"])
        for stage in stages:
            who = {"Polishing": "polishing", "Upholstery": "upholstery"}.get(stage, "production")
            do(who, "start", **piece)
            if stage == "Polishing":
                do(who, "problem", text="Material short", **piece)
                self.refuses("problem", who, "finish", **piece)
                data = do("production", "resolve", **piece)
                self.assertNotIn("problem", order_of(data, "Sara")["lines"][0])
            do(who, "finish", **piece)
        line = order_of(view("owner"), "Sara")["lines"][0]
        self.assertTrue(all(s.get("doneAt") for s in line["stages"]))

        self.refuses("crew", "production", "schedule", orderId=order["id"], date=nowdate(), crewId=USERS["kochi"])
        do("production", "schedule", orderId=order["id"], date=nowdate(), crewId=USERS["truck"])
        give = dict(orderId=order["id"], receivedBy="Sara", photo=photo(), signature=["M1.0 2.0 L3.0 4.0"])
        self.refuses("balance", "truck", "deliver", **give)
        due = int(quote["total"] - 50000)
        do("truck", "pay", orderId=order["id"], amount=due, method="Cash")
        self.refuses("photo", "truck", "deliver", **{**give, "photo": "bm90IGEgcGljdHVyZQ=="})
        self.refuses("sign", "truck", "deliver", **{**give, "signature": ['"/><script>']})
        data = do("truck", "deliver", **give)
        done = order_of(data, "Sara")["delivered"]
        self.assertEqual((done["receivedBy"], done["by"], done["signature"]), ("Sara", "Salim", give["signature"]))
        self.refuses("already", "truck", "deliver", **give)

        frappe.set_user("Administrator")
        note = frappe.get_last_doc("Delivery Note")
        self.assertEqual((note.docstatus, note.hw_crew), (1, USERS["truck"]))
        from PIL import Image

        saved = Image.open(io.BytesIO(frappe.get_doc("File", {"file_url": note.hw_photo}).get_content()))
        self.assertEqual((saved.size, len(saved.getexif())), ((1600, 800), 0))

    def test_7_other_state_tax_and_hotel_on_account(self):
        data = do("owner", "quote", quote=dict(customer="Dev (Demo)", phone="0000000077", showroom="Bangalore", address=None, lines=[
                  dict(code="Lento Center Table", qty=2, spec={}), dict(code="Vana Dining Table", qty=1, spec=dict(size="6 seater"))]))
        q = next(x for x in data["quotes"] if x["customer"] == "Dev (Demo)")
        self.assertEqual([(l["item"], l["qty"]) for l in q["lines"]], [("Lento Center Table", 2), ("Vana Dining Table", 1)])
        self.assertEqual(q["total"], round((13500 * 2 + 78875) * 1.18))
        data = do("owner", "confirm", quoteId=q["id"], promised=add_days(nowdate(), 30), advance=1000, method="Card",
                  address=dict(line="1st Main", city="Bengaluru", pincode="560038", state="Karnataka"))
        name = order_of(data, "Dev")["id"]
        taxes = frappe.get_all("Sales Taxes and Charges", {"parent": name, "tax_amount": [">", 0]}, pluck="account_head")
        self.assertEqual(len(taxes), 1)
        self.assertIn("IGST", taxes[0])
        self.assertTrue(order_of(view("owner"), "Lakeview")["onAccount"])

    def test_signature_allows_only_plain_strokes(self):
        for bad in ([], ["M0 0"], ["M0 0 L1 1 url(x)"], "M0 0 L1 1", [1]):
            with self.assertRaises(RuleError):
                signature_image(bad)

    def test_phone_key_ends_with_password_change_idle_time_or_leaving(self):
        from frappe.utils.password import update_password

        from homework_furniture.mobile import auth

        user = USERS["polishing"]
        key = "test-key-" + uuid.uuid4().hex
        row = frappe.get_doc(dict(
            doctype=auth.DOCTYPE, user=user, device="Test", last_seen=frappe.utils.now_datetime(),
            token_hash=auth._hash(key), password_mark=auth._password_mark(user),
        )).insert()

        def works():
            frappe.local.request = frappe._dict(
                path=auth.PATH + "snapshot.sync", headers={"Authorization": f"{auth.SCHEME} {key}"})
            try:
                auth.validate_phone()
                return frappe.session.user == user
            except frappe.AuthenticationError:
                return False
            finally:
                frappe.local.request = None
                frappe.set_user("Administrator")

        self.assertTrue(works())
        row.db_set("last_seen", add_days(nowdate(), -61))
        self.assertFalse(works())
        row.db_set("last_seen", frappe.utils.now_datetime())
        frappe.db.set_value("User", user, "enabled", 0)
        self.assertFalse(works())
        frappe.db.set_value("User", user, "enabled", 1)
        self.assertTrue(works())
        update_password(user, "another-" + uuid.uuid4().hex)
        self.assertFalse(works())
