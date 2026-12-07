import os
import sys

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from main import app
from app.api.auth import resolve_user_id, verify_firebase_bearer_token


client = TestClient(app)


def test_empty_authorization_header_returns_none():
    assert verify_firebase_bearer_token(None) is None
    assert verify_firebase_bearer_token("") is None
    assert verify_firebase_bearer_token("   ") is None


def test_invalid_bearer_scheme_is_rejected_without_provider_call():
    with pytest.raises(HTTPException) as exc_info:
        verify_firebase_bearer_token("Basic dXNlcjpwYXNz")

    assert exc_info.value.status_code == 401
    assert "Expected 'Bearer <token>'" in exc_info.value.detail


def test_required_firebase_auth_rejects_missing_token(monkeypatch):
    monkeypatch.setenv("REQUIRE_FIREBASE_AUTH", "true")

    with pytest.raises(HTTPException) as exc_info:
        resolve_user_id(authorization=None, query_user_id="citizen_local")

    assert exc_info.value.status_code == 401
    assert "Firebase authentication required" in exc_info.value.detail


def test_development_auth_resolves_explicit_user_id(monkeypatch):
    monkeypatch.setenv("REQUIRE_FIREBASE_AUTH", "false")

    assert resolve_user_id(authorization=None, query_user_id="local_user") == "local_user"


def test_auth_verify_endpoint_rejects_missing_token():
    response = client.get("/api/v1/auth/verify")

    assert response.status_code == 401
    assert "detail" in response.json()
