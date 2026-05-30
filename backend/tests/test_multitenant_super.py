"""Tests for multi-tenant scoping, super-admin endpoints, signup, and plan enforcement."""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"

OWNER_EMAIL = "admin@aquaflow.in"
OWNER_PASSWORD = "admin123"
SUPER_EMAIL = "super@aquaflow.in"
SUPER_PASSWORD = "super123"


def _login(email, password):
    r = requests.post(f"{API}/auth/login", json={"email": email, "password": password}, timeout=20)
    assert r.status_code == 200, f"Login {email} failed: {r.status_code} {r.text}"
    return r.json()


@pytest.fixture(scope="session")
def owner_session():
    data = _login(OWNER_EMAIL, OWNER_PASSWORD)
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {data['access_token']}", "Content-Type": "application/json"})
    s.user = data["user"]
    return s


@pytest.fixture(scope="session")
def super_session():
    data = _login(SUPER_EMAIL, SUPER_PASSWORD)
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {data['access_token']}", "Content-Type": "application/json"})
    s.user = data["user"]
    return s


@pytest.fixture(scope="session")
def signup_tenant():
    """Create a fresh tenant via /api/auth/signup and return (session, biz_id, email)."""
    ts = int(time.time())
    email = f"e2e+{ts}@test.in"
    payload = {
        "email": email,
        "password": "tenant123",
        "business_name": f"TEST_Biz_{ts}",
        "owner_name": "TEST Owner",
        "phone": "9999900001",
        "city": "Mumbai",
        "default_price_per_jar": 45.0,
        "upi_id": "test@upi",
    }
    r = requests.post(f"{API}/auth/signup", json=payload, timeout=20)
    assert r.status_code == 200, f"Signup failed: {r.status_code} {r.text}"
    data = r.json()
    assert "access_token" in data
    assert data["user"]["role"] == "owner"
    assert data["user"]["business_id"]
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {data['access_token']}", "Content-Type": "application/json"})
    s.user = data["user"]
    s.business_id = data["user"]["business_id"]
    s.email = email
    return s


# ---------- Auth: roles + my-business ----------
class TestAuthRoles:
    def test_owner_role(self, owner_session):
        r = owner_session.get(f"{API}/auth/me")
        assert r.status_code == 200
        d = r.json()
        assert d["role"] == "owner"
        assert d["business_id"]

    def test_super_role(self, super_session):
        r = super_session.get(f"{API}/auth/me")
        assert r.status_code == 200
        d = r.json()
        assert d["role"] == "super_admin"

    def test_my_business_owner(self, owner_session):
        r = owner_session.get(f"{API}/auth/my-business")
        assert r.status_code == 200
        d = r.json()
        assert d is not None
        assert d["plan"] == "pro"
        assert d["plan_label"] == "Pro"
        assert "customer_limit" in d and "customer_count" in d

    def test_my_business_super_none(self, super_session):
        r = super_session.get(f"{API}/auth/my-business")
        assert r.status_code == 200
        # super-admin has no business
        assert r.json() in (None, {})


# ---------- Signup ----------
class TestSignup:
    def test_signup_creates_tenant(self, signup_tenant):
        s = signup_tenant
        r = s.get(f"{API}/auth/my-business")
        assert r.status_code == 200
        d = r.json()
        assert d["plan"] == "free"
        assert d["customer_limit"] == 50
        assert d["customer_count"] == 0

    def test_signup_duplicate_email(self, signup_tenant):
        # Try signing up with same email again
        payload = {
            "email": signup_tenant.email,
            "password": "tenant123",
            "business_name": "dup",
            "owner_name": "dup",
            "phone": "0",
            "city": "x",
        }
        r = requests.post(f"{API}/auth/signup", json=payload, timeout=20)
        assert r.status_code == 400


# ---------- Super-admin endpoints ----------
class TestSuperAdmin:
    def test_stats(self, super_session):
        r = super_session.get(f"{API}/super/stats")
        assert r.status_code == 200
        d = r.json()
        for k in ["businesses_total", "businesses_active", "by_plan",
                  "total_customers", "total_orders", "total_revenue", "new_signups_30d"]:
            assert k in d
        assert d["businesses_total"] >= 1
        assert set(d["by_plan"].keys()) == {"free", "basic", "pro"}

    def test_list_businesses(self, super_session, signup_tenant):
        r = super_session.get(f"{API}/super/businesses")
        assert r.status_code == 200
        rows = r.json()
        assert isinstance(rows, list) and len(rows) >= 2
        # Should include our new signup tenant
        ids = [b["id"] for b in rows]
        assert signup_tenant.business_id in ids
        biz = next(b for b in rows if b["id"] == signup_tenant.business_id)
        assert biz["owner_email"] == signup_tenant.email
        assert biz["plan"] == "free"
        assert biz["customer_count"] == 0

    def test_change_plan(self, super_session, signup_tenant):
        bid = signup_tenant.business_id
        # Change to basic
        r = super_session.patch(f"{API}/super/businesses/{bid}/plan", json={"plan": "basic"})
        assert r.status_code == 200
        assert r.json()["plan"] == "basic"
        # Verify via owner my-business
        r = signup_tenant.get(f"{API}/auth/my-business")
        assert r.json()["plan"] == "basic"
        assert r.json()["customer_limit"] == 200
        # Invalid plan
        r = super_session.patch(f"{API}/super/businesses/{bid}/plan", json={"plan": "enterprise"})
        assert r.status_code == 400
        # Revert to free for plan-limit test
        r = super_session.patch(f"{API}/super/businesses/{bid}/plan", json={"plan": "free"})
        assert r.status_code == 200

    def test_change_active(self, super_session, signup_tenant):
        bid = signup_tenant.business_id
        r = super_session.patch(f"{API}/super/businesses/{bid}/active", json={"active": False})
        assert r.status_code == 200
        assert r.json()["active"] is False
        r = super_session.patch(f"{API}/super/businesses/{bid}/active", json={"active": True})
        assert r.status_code == 200

    def test_plan_404(self, super_session):
        r = super_session.patch(f"{API}/super/businesses/nonexistent-id/plan", json={"plan": "free"})
        assert r.status_code == 404


# ---------- RBAC ----------
class TestRBAC:
    def test_owner_blocked_from_super(self, owner_session):
        for url in [f"{API}/super/stats", f"{API}/super/businesses"]:
            r = owner_session.get(url)
            assert r.status_code == 403, f"{url} should be 403 for owner, got {r.status_code}"

    def test_owner_blocked_from_super_mutations(self, owner_session, signup_tenant):
        r = owner_session.patch(f"{API}/super/businesses/{signup_tenant.business_id}/plan", json={"plan": "pro"})
        assert r.status_code == 403

    def test_unauth_blocked(self):
        r = requests.get(f"{API}/super/stats", timeout=15)
        assert r.status_code == 401

    def test_super_blocked_from_tenant_routes(self, super_session):
        # super has no business_id, so tenant routes must 403
        r = super_session.get(f"{API}/customers")
        assert r.status_code == 403
        r = super_session.get(f"{API}/orders")
        assert r.status_code == 403


# ---------- Multi-tenant isolation ----------
class TestTenantIsolation:
    def test_new_tenant_empty(self, signup_tenant):
        # Fresh tenant must see zero data
        for path in ["/customers", "/orders", "/payments"]:
            r = signup_tenant.get(f"{API}{path}")
            assert r.status_code == 200, f"{path}: {r.status_code} {r.text}"
            assert r.json() == [], f"{path} should be empty for fresh tenant, got {r.json()}"

    def test_data_isolation(self, signup_tenant, owner_session):
        # Tenant creates a customer
        r = signup_tenant.post(f"{API}/customers", json={
            "name": "TEST_TenantCust", "phone": "9000099999",
            "address": "isolated", "area": "iso", "jar_quantity": 1,
            "price_per_jar": 40, "delivery_schedule": "daily",
        })
        assert r.status_code == 200, r.text
        cid = r.json()["id"]
        # Owner (different tenant) must NOT see it
        r = owner_session.get(f"{API}/customers")
        assert r.status_code == 200
        owner_ids = [c["id"] for c in r.json()]
        assert cid not in owner_ids
        # Owner cannot fetch it directly either
        r = owner_session.get(f"{API}/customers/{cid}")
        assert r.status_code == 404
        # Cleanup
        signup_tenant.delete(f"{API}/customers/{cid}")


# ---------- Plan enforcement ----------
class TestPlanEnforcement:
    def test_free_plan_50_block(self, signup_tenant, super_session):
        bid = signup_tenant.business_id
        # Ensure plan is free
        super_session.patch(f"{API}/super/businesses/{bid}/plan", json={"plan": "free"})
        # Bulk create up to limit
        created = []
        try:
            for i in range(50):
                r = signup_tenant.post(f"{API}/customers", json={
                    "name": f"TEST_PL_{i}", "phone": f"900000{i:04d}",
                    "address": "x", "area": "x", "jar_quantity": 1,
                    "price_per_jar": 40, "delivery_schedule": "daily",
                })
                assert r.status_code == 200, f"Customer {i} failed within limit: {r.status_code} {r.text}"
                created.append(r.json()["id"])
            # 51st should be blocked
            r = signup_tenant.post(f"{API}/customers", json={
                "name": "TEST_PL_overflow", "phone": "9000099000",
                "address": "x", "area": "x", "jar_quantity": 1,
                "price_per_jar": 40, "delivery_schedule": "daily",
            })
            assert r.status_code == 403, f"Expected 403 over plan limit, got {r.status_code} {r.text}"
        finally:
            for cid in created:
                try:
                    signup_tenant.delete(f"{API}/customers/{cid}")
                except Exception:
                    pass


# ---------- Cleanup (delete tenant) ----------
class TestTenantCleanup:
    def test_delete_tenant(self, super_session, signup_tenant):
        bid = signup_tenant.business_id
        r = super_session.delete(f"{API}/super/businesses/{bid}")
        assert r.status_code == 200
        # Listing should no longer show it
        r = super_session.get(f"{API}/super/businesses")
        ids = [b["id"] for b in r.json()]
        assert bid not in ids
