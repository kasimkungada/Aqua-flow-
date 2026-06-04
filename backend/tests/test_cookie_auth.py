"""Tests for cookie-based auth (Set-Cookie, /auth/me via cookie, logout, RBAC, WhatsApp via cookie)."""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"

OWNER_EMAIL = "admin@aquaflow.in"
OWNER_PASS = "admin123"
SUPER_EMAIL = "super@aquaflow.in"
SUPER_PASS = "super123"


def _assert_cookie(set_cookie_header: str, name: str = "access_token"):
    assert set_cookie_header, "No Set-Cookie header on response"
    assert name in set_cookie_header, f"Cookie {name} not in: {set_cookie_header}"


# ---------------- Login Set-Cookie ----------------
class TestLoginSetCookie:
    def test_login_sets_cookie(self):
        r = requests.post(f"{API}/auth/login", json={"email": OWNER_EMAIL, "password": OWNER_PASS}, timeout=20)
        assert r.status_code == 200
        sc = r.headers.get("set-cookie", "")
        _assert_cookie(sc)
        low = sc.lower()
        assert "httponly" in low, f"HttpOnly missing: {sc}"
        assert "secure" in low, f"Secure missing: {sc}"
        assert "samesite=lax" in low, f"SameSite=Lax missing: {sc}"
        assert "max-age=86400" in low, f"Max-Age=86400 missing: {sc}"
        assert "path=/" in low, f"Path=/ missing: {sc}"
        # response still returns the token in body for backward compat
        assert "access_token" in r.json()
        # Cookie jar should hold it
        assert "access_token" in r.cookies

    def test_signup_sets_cookie(self):
        ts = int(time.time())
        email = f"e2e_cookie+{ts}@test.in"
        payload = {
            "email": email, "password": "tenant123",
            "business_name": f"TEST_CookieBiz_{ts}", "owner_name": "TEST Owner",
            "phone": "9999900002", "city": "Mumbai",
            "default_price_per_jar": 45.0, "upi_id": "test@upi",
        }
        r = requests.post(f"{API}/auth/signup", json=payload, timeout=20)
        assert r.status_code == 200
        sc = r.headers.get("set-cookie", "")
        _assert_cookie(sc)
        low = sc.lower()
        assert "httponly" in low and "secure" in low and "samesite=lax" in low
        # cleanup tenant
        s_super = requests.Session()
        rr = s_super.post(f"{API}/auth/login", json={"email": SUPER_EMAIL, "password": SUPER_PASS}, timeout=20)
        assert rr.status_code == 200
        bid = r.json()["user"]["business_id"]
        s_super.delete(f"{API}/super/businesses/{bid}")


# ---------------- Cookie-only auth flow ----------------
class TestCookieAuthFlow:
    def test_me_via_cookie_only(self):
        s = requests.Session()
        r = s.post(f"{API}/auth/login", json={"email": OWNER_EMAIL, "password": OWNER_PASS}, timeout=20)
        assert r.status_code == 200
        assert "access_token" in s.cookies
        # New session that uses ONLY the cookie (no Authorization header)
        r = s.get(f"{API}/auth/me")
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["email"] == OWNER_EMAIL
        assert d["role"] == "owner"

    def test_me_no_cookie_401(self):
        r = requests.get(f"{API}/auth/me", timeout=15)
        assert r.status_code == 401

    def test_logout_clears_cookie_and_blocks_further(self):
        s = requests.Session()
        r = s.post(f"{API}/auth/login", json={"email": OWNER_EMAIL, "password": OWNER_PASS}, timeout=20)
        assert r.status_code == 200
        # Confirm authenticated
        assert s.get(f"{API}/auth/me").status_code == 200
        # Logout - should send back a clearing Set-Cookie
        r = s.post(f"{API}/auth/logout")
        assert r.status_code == 200
        sc = r.headers.get("set-cookie", "")
        # Server delete_cookie sets Max-Age=0 or expires in the past
        assert "access_token" in sc
        low = sc.lower()
        assert ("max-age=0" in low) or ("expires=" in low and "1970" in low) or ('access_token=""' in sc) or ("access_token=;" in sc), (
            f"logout did not appear to clear cookie: {sc}"
        )
        # Requests session should have dropped or invalidated the cookie
        # After logout the same session should be unauthenticated
        r = s.get(f"{API}/auth/me")
        assert r.status_code == 401, f"Expected 401 after logout, got {r.status_code}: {r.text}"


# ---------------- Cookie-based access on tenant endpoints ----------------
@pytest.fixture(scope="module")
def owner_cookie_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": OWNER_EMAIL, "password": OWNER_PASS}, timeout=20)
    assert r.status_code == 200
    return s


@pytest.fixture(scope="module")
def super_cookie_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": SUPER_EMAIL, "password": SUPER_PASS}, timeout=20)
    assert r.status_code == 200
    return s


class TestEndpointsViaCookie:
    def test_my_business(self, owner_cookie_session):
        r = owner_cookie_session.get(f"{API}/auth/my-business")
        assert r.status_code == 200
        assert r.json()["plan"] == "pro"

    def test_customers(self, owner_cookie_session):
        r = owner_cookie_session.get(f"{API}/customers")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_orders(self, owner_cookie_session):
        r = owner_cookie_session.get(f"{API}/orders")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_dashboard_stats(self, owner_cookie_session):
        r = owner_cookie_session.get(f"{API}/dashboard/stats")
        assert r.status_code == 200
        assert "total_orders" in r.json()

    def test_business_get(self, owner_cookie_session):
        r = owner_cookie_session.get(f"{API}/business")
        assert r.status_code == 200
        assert "business_name" in r.json()

    def test_business_put_with_language(self, owner_cookie_session):
        baseline = owner_cookie_session.get(f"{API}/business").json()
        payload = {
            "business_name": baseline["business_name"],
            "owner_name": baseline["owner_name"],
            "phone": baseline["phone"],
            "city": baseline["city"],
            "default_price_per_jar": baseline.get("default_price_per_jar", 40.0),
            "language": "en",
        }
        r = owner_cookie_session.put(f"{API}/business", json=payload)
        assert r.status_code == 200
        assert r.json().get("language") == "en"

    def test_business_put_without_language(self, owner_cookie_session):
        baseline = owner_cookie_session.get(f"{API}/business").json()
        payload = {
            "business_name": baseline["business_name"],
            "owner_name": baseline["owner_name"],
            "phone": baseline["phone"],
            "city": baseline["city"],
            "default_price_per_jar": baseline.get("default_price_per_jar", 40.0),
        }
        r = owner_cookie_session.put(f"{API}/business", json=payload)
        assert r.status_code == 200, r.text
        g = owner_cookie_session.get(f"{API}/business")
        # language must still be a string and unchanged
        assert isinstance(g.json().get("language"), str)

    def test_whatsapp_banners(self, owner_cookie_session):
        r = owner_cookie_session.get(f"{API}/whatsapp/banners")
        assert r.status_code == 200
        # banners endpoint returns a dict of per-banner counts for the tenant
        body = r.json()
        assert isinstance(body, dict)
        assert "customers_total" in body


# ---------------- Super-admin via cookie + RBAC ----------------
class TestSuperViaCookie:
    def test_super_stats(self, super_cookie_session):
        r = super_cookie_session.get(f"{API}/super/stats")
        assert r.status_code == 200
        assert "businesses_total" in r.json()

    def test_super_businesses(self, super_cookie_session):
        r = super_cookie_session.get(f"{API}/super/businesses")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_owner_blocked_from_super(self, owner_cookie_session):
        r = owner_cookie_session.get(f"{API}/super/stats")
        assert r.status_code == 403

    def test_super_blocked_from_tenant_routes(self, super_cookie_session):
        # whatsapp/banners requires business_id
        r = super_cookie_session.get(f"{API}/whatsapp/banners")
        assert r.status_code == 403
