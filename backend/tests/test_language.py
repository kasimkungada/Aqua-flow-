"""Tests for the language field on /api/business (PUT/GET)."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://water-delivery-hub-13.preview.emergentagent.com").rstrip("/")

OWNER_EMAIL = "admin@aquaflow.in"
OWNER_PASS = "admin123"

VALID_LANGS = ["en", "hi", "gu", "bn", "ur", "ar", "es", "fr"]


@pytest.fixture(scope="module")
def owner_token():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": OWNER_EMAIL, "password": OWNER_PASS}, timeout=20)
    assert r.status_code == 200, r.text
    token = r.json().get("access_token")
    assert token
    return token


@pytest.fixture(scope="module")
def auth_headers(owner_token):
    return {"Authorization": f"Bearer {owner_token}", "Content-Type": "application/json"}


@pytest.fixture(scope="module")
def baseline_business(auth_headers):
    r = requests.get(f"{BASE_URL}/api/business", headers=auth_headers, timeout=20)
    assert r.status_code == 200, r.text
    return r.json()


def test_get_business_returns_language_field(baseline_business):
    """GET /api/business returns the language field."""
    assert "language" in baseline_business
    assert isinstance(baseline_business["language"], str)
    assert baseline_business["language"] in VALID_LANGS


@pytest.mark.parametrize("code", VALID_LANGS)
def test_put_business_accepts_each_language(auth_headers, baseline_business, code):
    """PUT /api/business accepts each of the 8 supported language codes and GET reflects it."""
    payload = {
        "business_name": baseline_business["business_name"],
        "owner_name": baseline_business["owner_name"],
        "phone": baseline_business["phone"],
        "city": baseline_business["city"],
        "default_price_per_jar": baseline_business.get("default_price_per_jar", 40.0),
        "logo_data_url": baseline_business.get("logo_data_url"),
        "upi_id": baseline_business.get("upi_id"),
        "language": code,
    }
    r = requests.put(f"{BASE_URL}/api/business", headers=auth_headers, json=payload, timeout=20)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body.get("language") == code

    # GET reflects new value (persistence)
    g = requests.get(f"{BASE_URL}/api/business", headers=auth_headers, timeout=20)
    assert g.status_code == 200
    assert g.json().get("language") == code


def test_restore_admin_language_to_en(auth_headers, baseline_business):
    """Leave the admin's language as 'en' per testing instructions."""
    payload = {
        "business_name": baseline_business["business_name"],
        "owner_name": baseline_business["owner_name"],
        "phone": baseline_business["phone"],
        "city": baseline_business["city"],
        "default_price_per_jar": baseline_business.get("default_price_per_jar", 40.0),
        "logo_data_url": baseline_business.get("logo_data_url"),
        "upi_id": baseline_business.get("upi_id"),
        "language": "en",
    }
    r = requests.put(f"{BASE_URL}/api/business", headers=auth_headers, json=payload, timeout=20)
    assert r.status_code == 200
    g = requests.get(f"{BASE_URL}/api/business", headers=auth_headers, timeout=20)
    assert g.json().get("language") == "en"


def test_put_business_without_language_keeps_existing(auth_headers, baseline_business):
    """Omitting `language` should not blow up; existing language should remain valid."""
    payload = {
        "business_name": baseline_business["business_name"],
        "owner_name": baseline_business["owner_name"],
        "phone": baseline_business["phone"],
        "city": baseline_business["city"],
        "default_price_per_jar": baseline_business.get("default_price_per_jar", 40.0),
    }
    r = requests.put(f"{BASE_URL}/api/business", headers=auth_headers, json=payload, timeout=20)
    assert r.status_code == 200, r.text
    g = requests.get(f"{BASE_URL}/api/business", headers=auth_headers, timeout=20)
    assert g.status_code == 200
    assert g.json().get("language") in VALID_LANGS
