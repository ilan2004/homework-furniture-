"""Phone sign-in over real HTTP. Skipped unless these are set:

HOMEWORK_TEST_URL       e.g. http://127.0.0.1:8000, a server with the demo data
HOMEWORK_TEST_SITE      the site's name
HOMEWORK_TEST_PASSWORD  printed by homework_furniture.demo.phone_users
"""

import json
import os
import unittest
import urllib.error
import urllib.request
import uuid
from concurrent.futures import ThreadPoolExecutor

URL = os.environ.get("HOMEWORK_TEST_URL")
SITE = os.environ.get("HOMEWORK_TEST_SITE", "")
PASSWORD = os.environ.get("HOMEWORK_TEST_PASSWORD", "")
APP = "homework_furniture.mobile."


def call(method, token=None, scheme="Homework-Phone", path="/api/method/", **data):
    headers = {"Content-Type": "application/json", "X-Frappe-Site-Name": SITE}
    if token:
        headers["Authorization"] = f"{scheme} {token}"
    request = urllib.request.Request(URL + path + method, json.dumps(data).encode(), headers, method="POST")
    try:
        with urllib.request.urlopen(request) as answer:
            return answer.status, json.loads(answer.read()).get("message")
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode()


def sign_in(who, password=None):
    return call(APP + "auth.login", usr=f"demo-{who}", pwd=password or PASSWORD, device="Test phone")


@unittest.skipUnless(URL, "needs a running server")
class TestMobileLogin(unittest.TestCase):
    def test_wrong_password_and_no_key(self):
        self.assertEqual(sign_in("kochi", "wrong")[0], 401)
        self.assertIn(call(APP + "snapshot.sync")[0], (401, 403))
        self.assertEqual(call(APP + "snapshot.sync", token="nonsense")[0], 401)

    def test_key_opens_the_app_only(self):
        status, answer = sign_in("kochi")
        self.assertEqual((status, answer["user"]["role"], answer["user"]["showroom"]), (200, "sales", "Kochi"))
        token = answer["token"]
        status, data = call(APP + "snapshot.sync", token=token)
        self.assertEqual((status, data["user"]["name"]), (200, "Faisal"))
        for method in ("frappe.client.get_list", "frappe.auth.get_logged_user", APP + "actions.frappe.client.get_list"):
            self.assertNotEqual(call(method, token=token, doctype="User")[0], 200, method)
        self.assertEqual(call("Customer", token=token, path="/api/resource/")[0], 401)
        self.assertNotEqual(call("", token=token, path="/", cmd="frappe.auth.get_logged_user")[0], 200)
        self.assertNotEqual(call(APP + "snapshot.sync", token=token, scheme="Bearer")[0], 200)
        self.assertEqual(call(APP + "auth.logout", token=token)[0], 200)
        self.assertEqual(call(APP + "snapshot.sync", token=token)[0], 401)

    def test_two_phones_tapping_together(self):
        """Two people take the same free piece at the same moment; only one gets it."""
        tokens = [sign_in("production")[1]["token"] for _ in range(2)]
        data = call(APP + "snapshot.sync", token=tokens[0])[1]
        order, line = next(
            (o, l) for o in data["orders"] for l in o["lines"]
            if l["released"] and not l.get("problem")
            and next((s for s in l["stages"] if not s.get("doneAt")), {"startedAt": 1}).get("startedAt") is None
        )
        action = dict(type="start", orderId=order["id"], lineId=line["id"])
        with ThreadPoolExecutor(2) as pool:
            codes = sorted(pool.map(lambda t: call(APP + "actions.act", token=t, request_id=str(uuid.uuid4()), action=action)[0], tokens))
        self.assertEqual(codes, [200, 417])

    def test_many_payments_at_once_all_count(self):
        tokens = [sign_in("kochi")[1]["token"] for _ in range(4)]

        def order():
            data = call(APP + "snapshot.sync", token=tokens[0])[1]
            return next(o for o in data["orders"] if not o.get("delivered"))

        before = order()
        action = dict(type="pay", orderId=before["id"], amount=1, method="Cash")
        with ThreadPoolExecutor(4) as pool:
            codes = list(pool.map(lambda t: call(APP + "actions.act", token=t, request_id=str(uuid.uuid4()), action=action)[0], tokens * 4))
        self.assertEqual(codes, [200] * 16)
        self.assertEqual(order()["payments"][0]["amount"] - before["payments"][0]["amount"], 16)
