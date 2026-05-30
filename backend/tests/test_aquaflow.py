"""End-to-end API tests for AquaFlow backend.

Tests cover: auth, customers CRUD + search, delivery boys, orders
(create/status/assignment), payments, inventory, and dashboard stats.
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://water-delivery-hub-13.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@aquaflow.in"
ADMIN_PASSWORD = "admin123"


@pytest.fixture(scope="session")
def token():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=20)
    assert r.status_code == 200, f"Login failed: {r.status_code} {r.text}"
    data = r.json()
    assert "access_token" in data
    assert data["user"]["email"] == ADMIN_EMAIL
    return data["access_token"]


@pytest.fixture(scope="session")
def client(token):
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    return s


# ---------------- Auth ----------------
class TestAuth:
    def test_login_invalid(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "bad"}, timeout=15)
        assert r.status_code == 401

    def test_me(self, client):
        r = client.get(f"{API}/auth/me")
        assert r.status_code == 200
        data = r.json()
        assert data["email"] == ADMIN_EMAIL
        assert data["role"] == "owner"

    def test_me_no_token(self):
        r = requests.get(f"{API}/auth/me", timeout=15)
        assert r.status_code == 401


# ---------------- Dashboard ----------------
class TestDashboard:
    def test_stats(self, client):
        r = client.get(f"{API}/dashboard/stats")
        assert r.status_code == 200
        d = r.json()
        for k in ["total_orders", "pending_deliveries", "active_customers", "delivery_boys",
                  "monthly_revenue", "outstanding_dues", "full_jars", "empty_jars",
                  "status_counts", "recent_orders", "trend"]:
            assert k in d, f"missing {k}"
        assert isinstance(d["recent_orders"], list)
        assert isinstance(d["trend"], list) and len(d["trend"]) == 7


# ---------------- Customers ----------------
class TestCustomers:
    def test_list_seeded(self, client):
        r = client.get(f"{API}/customers")
        assert r.status_code == 200
        rows = r.json()
        assert isinstance(rows, list)
        assert len(rows) >= 1, f"expected seeded customers, got {len(rows)}"

    def test_search_rahul(self, client):
        r = client.get(f"{API}/customers", params={"q": "rahul"})
        assert r.status_code == 200
        rows = r.json()
        assert len(rows) >= 1
        assert any("rahul" in c["name"].lower() for c in rows)

    def test_crud(self, client):
        # CREATE
        payload = {"name": "TEST_Ramesh", "phone": "9000000001", "address": "TEST addr", "area": "TESTArea",
                   "jar_quantity": 2, "price_per_jar": 40, "delivery_schedule": "daily"}
        r = client.post(f"{API}/customers", json=payload)
        assert r.status_code == 200, r.text
        cust = r.json()
        assert cust["name"] == "TEST_Ramesh"
        assert "id" in cust
        cid = cust["id"]

        # GET
        r = client.get(f"{API}/customers/{cid}")
        assert r.status_code == 200
        assert r.json()["phone"] == "9000000001"

        # PATCH
        r = client.patch(f"{API}/customers/{cid}", json={"address": "Updated addr"})
        assert r.status_code == 200
        assert r.json()["address"] == "Updated addr"

        # Verify persist
        r = client.get(f"{API}/customers/{cid}")
        assert r.json()["address"] == "Updated addr"

        # DELETE
        r = client.delete(f"{API}/customers/{cid}")
        assert r.status_code == 200

        # Confirm gone
        r = client.get(f"{API}/customers/{cid}")
        assert r.status_code == 404


# ---------------- Delivery Boys ----------------
class TestDeliveryBoys:
    def test_list_seeded(self, client):
        r = client.get(f"{API}/delivery-boys")
        assert r.status_code == 200
        rows = r.json()
        assert len(rows) >= 1

    def test_crud_toggle(self, client):
        r = client.post(f"{API}/delivery-boys", json={"name": "TEST_Boy", "phone": "9111111111", "area": "TESTArea", "active": True})
        assert r.status_code == 200
        bid = r.json()["id"]

        r = client.patch(f"{API}/delivery-boys/{bid}", json={"active": False})
        assert r.status_code == 200
        assert r.json()["active"] is False

        r = client.delete(f"{API}/delivery-boys/{bid}")
        assert r.status_code == 200


# ---------------- Orders, Payments, Inventory integrated ----------------
class TestOrderLifecycle:
    def test_full_flow(self, client):
        # create a test customer
        r = client.post(f"{API}/customers", json={"name": "TEST_OrderCust", "phone": "9000000099",
                                                   "address": "TEST", "area": "TESTArea", "jar_quantity": 1, "price_per_jar": 50.0,
                                                   "delivery_schedule": "daily"})
        assert r.status_code == 200
        cust = r.json()
        cid = cust["id"]
        initial_balance = cust["balance_due"]

        # Get delivery boy
        boys = client.get(f"{API}/delivery-boys").json()
        assert len(boys) > 0
        boy_id = boys[0]["id"]

        # Pre-inventory
        inv_before = client.get(f"{API}/inventory").json()
        assert inv_before.get("full_jars") is not None

        # Create order (jar_quantity=2)
        r = client.post(f"{API}/orders", json={"customer_id": cid, "jar_quantity": 2, "price_per_jar": 50.0})
        assert r.status_code == 200, r.text
        order = r.json()
        oid = order["id"]
        assert order["total_amount"] == 100.0
        assert order["status"] == "pending"

        # Customer balance increased
        r = client.get(f"{API}/customers/{cid}")
        assert r.json()["balance_due"] == initial_balance + 100.0

        # Assign delivery boy
        r = client.patch(f"{API}/orders/{oid}", json={"delivery_boy_id": boy_id})
        assert r.status_code == 200
        assert r.json()["delivery_boy_id"] == boy_id
        assert r.json()["delivery_boy_name"] is not None

        # Status -> dispatched
        r = client.patch(f"{API}/orders/{oid}", json={"status": "dispatched"})
        assert r.status_code == 200
        assert r.json()["status"] == "dispatched"

        # Filter orders by status
        r = client.get(f"{API}/orders", params={"status": "dispatched"})
        assert r.status_code == 200
        assert any(o["id"] == oid for o in r.json())

        # Status -> delivered (should set delivered_at and update inventory)
        r = client.patch(f"{API}/orders/{oid}", json={"status": "delivered"})
        assert r.status_code == 200
        updated = r.json()
        assert updated["status"] == "delivered"
        assert updated["delivered_at"]

        inv_after = client.get(f"{API}/inventory").json()
        assert inv_after["full_jars"] == inv_before["full_jars"] - 2
        assert inv_after["empty_jars"] == inv_before["empty_jars"] + 2

        # Record partial payment
        r = client.post(f"{API}/payments", json={"customer_id": cid, "amount": 50.0, "mode": "cash", "order_id": oid})
        assert r.status_code == 200
        assert r.json()["amount"] == 50.0

        # Order payment_status should be partial
        r = client.get(f"{API}/orders", params={"customer_id": cid})
        o = next(x for x in r.json() if x["id"] == oid)
        assert o["payment_status"] == "partial"

        # Balance decreased by 50
        r = client.get(f"{API}/customers/{cid}")
        assert r.json()["balance_due"] == initial_balance + 50.0

        # NOTE: backend only marks "paid" when a SINGLE payment >= order total.
        # Cumulative payments are not tracked for payment_status. Verified below.
        r = client.post(f"{API}/payments", json={"customer_id": cid, "amount": 100.0, "mode": "online", "order_id": oid})
        assert r.status_code == 200
        r = client.get(f"{API}/orders", params={"customer_id": cid})
        o = next(x for x in r.json() if x["id"] == oid)
        assert o["payment_status"] == "paid"

        # Cleanup: order cleanup
        client.delete(f"{API}/customers/{cid}")


# ---------------- Inventory ----------------
class TestInventory:
    def test_get_and_update(self, client):
        r = client.get(f"{API}/inventory")
        assert r.status_code == 200
        orig = r.json()

        new_threshold = (orig.get("low_stock_threshold", 20) or 20) + 5
        r = client.patch(f"{API}/inventory", json={"low_stock_threshold": new_threshold})
        assert r.status_code == 200
        assert r.json()["low_stock_threshold"] == new_threshold

        # restore
        client.patch(f"{API}/inventory", json={"low_stock_threshold": orig.get("low_stock_threshold", 20)})


# ---------------- Payments list ----------------
class TestPayments:
    def test_list(self, client):
        r = client.get(f"{API}/payments")
        assert r.status_code == 200
        assert isinstance(r.json(), list)
