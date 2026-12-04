import os
import sys
from unittest.mock import MagicMock, patch
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

# Ensure backend directory is in python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from main import app
from app.api.auth import (
    verify_firebase_bearer_token,
    resolve_user_id,
    AuthVerifyResponse,
    _firebase_audience,
)

client = TestClient(app)


# ==========================================
# 1. verify_firebase_bearer_token Unit Tests
# ==========================================
class TestVerifyFirebaseBearerToken:
    def test_none_or_empty_header_returns_none(self):
        """None, empty, or whitespace-only Authorization header returns None."""
        assert verify_firebase_bearer_token(None) is None
        assert verify_firebase_bearer_token("") is None
        assert verify_firebase_bearer_token("   ") is None

    def test_header_not_starting_with_bearer_raises_401(self):
        """Authorization headers not using Bearer scheme raise 401."""
        for invalid_header in [
            "Basic dXNlcjpwYXNz",
            "Token xyz123",
            "BearerXYZ",
            "Digest xyz",
            "CustomToken 999",
        ]:
            with pytest.raises(HTTPException) as exc_info:
                verify_firebase_bearer_token(invalid_header)
            assert exc_info.value.status_code == 401
            assert "Expected 'Bearer <token>'" in exc_info.value.detail

    def test_bearer_with_empty_token_raises_401(self):
        """Bearer headers without a token payload raise 401."""
        for invalid_header in ["Bearer", "Bearer ", "Bearer    "]:
            with pytest.raises(HTTPException) as exc_info:
                verify_firebase_bearer_token(invalid_header)
            assert exc_info.value.status_code == 401
            assert "Expected 'Bearer <token>'" in exc_info.value.detail

    @patch("google.oauth2.id_token.verify_firebase_token")
    def test_token_verification_exception_raises_401(self, mock_verify):
        """Exceptions raised by google.oauth2.id_token raise 401 with standard detail message."""
        mock_verify.side_effect = ValueError("Token signature is invalid or expired")

        with pytest.raises(HTTPException) as exc_info:
            verify_firebase_bearer_token("Bearer corrupted_or_expired_token")
        assert exc_info.value.status_code == 401
        assert "Invalid or expired Firebase authentication token" in exc_info.value.detail

    @patch("google.oauth2.id_token.verify_firebase_token")
    def test_token_payload_missing_uid_and_sub_raises_401(self, mock_verify):
        """Token payloads that do not contain 'uid' or 'sub' raise 401."""
        mock_verify.return_value = {
            "email": "anonymous@civicsense.lk",
            "name": "Anonymous User",
        }

        with pytest.raises(HTTPException) as exc_info:
            verify_firebase_bearer_token("Bearer valid_structure_no_uid")
        assert exc_info.value.status_code == 401
        assert "valid user identifier" in exc_info.value.detail.lower()

    @patch("google.oauth2.id_token.verify_firebase_token")
    def test_non_dict_token_payload_raises_401(self, mock_verify):
        """Non-dictionary payload returned from verification raises 401."""
        mock_verify.return_value = "invalid_string_payload"

        with pytest.raises(HTTPException) as exc_info:
            verify_firebase_bearer_token("Bearer some_token")
        assert exc_info.value.status_code == 401
        assert "valid user identifier" in exc_info.value.detail.lower()

    @patch("google.oauth2.id_token.verify_firebase_token")
    def test_valid_token_returns_verified_uid(self, mock_verify):
        """Valid Firebase token containing 'uid' returns the verified UID string."""
        mock_verify.return_value = {
            "uid": "fb_uid_sri_lanka_12345",
            "sub": "fb_uid_sri_lanka_12345",
            "email": "citizen@colombo.gov.lk",
        }

        result = verify_firebase_bearer_token("Bearer valid_mock_jwt_token")
        assert result == "fb_uid_sri_lanka_12345"

    @patch("google.oauth2.id_token.verify_firebase_token")
    def test_valid_token_with_sub_only_returns_sub(self, mock_verify):
        """Valid Firebase token containing only 'sub' returns the verified UID string."""
        mock_verify.return_value = {
            "sub": "sub_uid_kandy_67890",
            "email": "citizen@kandy.gov.lk",
        }

        result = verify_firebase_bearer_token("Bearer valid_mock_sub_token")
        assert result == "sub_uid_kandy_67890"

    def test_firebase_audience_resolution(self):
        """Audience resolution checks environment variable fallbacks."""
        with patch.dict(os.environ, {"FIREBASE_PROJECT_ID": "civicsense-test-prod"}, clear=False):
            assert _firebase_audience() == "civicsense-test-prod"


# ==========================================
# 2. resolve_user_id Unit Tests
# ==========================================
class TestResolveUserId:
    @patch("app.api.auth.verify_firebase_bearer_token")
    def test_verified_uid_supersedes_citizen_default(self, mock_verify):
        """
        When Bearer token verifies a real UID, fallback candidate 'citizen_default'
        is cleanly superseded without raising HTTP 403 Forbidden.
        """
        mock_verify.return_value = "verified_citizen_100"

        # Candidate in query_user_id
        res_query = resolve_user_id(
            authorization="Bearer valid_token",
            query_user_id="citizen_default",
        )
        assert res_query == "verified_citizen_100"

        # Candidate in x_user_id
        res_header = resolve_user_id(
            authorization="Bearer valid_token",
            x_user_id="citizen_default",
        )
        assert res_header == "verified_citizen_100"

        # Candidate in body_user_id
        res_body = resolve_user_id(
            authorization="Bearer valid_token",
            body_user_id="citizen_default",
        )
        assert res_body == "verified_citizen_100"

        # Candidate in all locations simultaneously
        res_all = resolve_user_id(
            authorization="Bearer valid_token",
            x_user_id="citizen_default",
            query_user_id="citizen_default",
            body_user_id="citizen_default",
            default_user_id="citizen_default",
        )
        assert res_all == "verified_citizen_100"

    @patch("app.api.auth.verify_firebase_bearer_token")
    def test_verified_uid_matching_query_param_returns_uid(self, mock_verify):
        """Verified UID matching query param user_id returns verified UID."""
        mock_verify.return_value = "verified_citizen_200"

        res = resolve_user_id(
            authorization="Bearer valid_token",
            query_user_id="verified_citizen_200",
        )
        assert res == "verified_citizen_200"

    @patch("app.api.auth.verify_firebase_bearer_token")
    def test_verified_uid_mismatch_query_param_raises_403(self, mock_verify):
        """Verified UID mismatching a distinct, non-default query param user_id raises 403."""
        mock_verify.return_value = "verified_citizen_200"

        with pytest.raises(HTTPException) as exc_info:
            resolve_user_id(
                authorization="Bearer valid_token",
                query_user_id="other_citizen_999",
            )
        assert exc_info.value.status_code == 403
        assert "Authenticated user mismatch" in exc_info.value.detail

    @patch("app.api.auth.verify_firebase_bearer_token")
    def test_verified_uid_mismatch_x_user_id_raises_403(self, mock_verify):
        """Verified UID mismatching a distinct X-User-Id header raises 403."""
        mock_verify.return_value = "verified_citizen_200"

        with pytest.raises(HTTPException) as exc_info:
            resolve_user_id(
                authorization="Bearer valid_token",
                x_user_id="impersonated_citizen_888",
            )
        assert exc_info.value.status_code == 403
        assert "Authenticated user mismatch" in exc_info.value.detail

    @patch("app.api.auth.verify_firebase_bearer_token")
    def test_verified_uid_mismatch_body_user_id_raises_403(self, mock_verify):
        """Verified UID mismatching a distinct body_user_id raises 403."""
        mock_verify.return_value = "verified_citizen_200"

        with pytest.raises(HTTPException) as exc_info:
            resolve_user_id(
                authorization="Bearer valid_token",
                body_user_id="impersonated_body_user",
            )
        assert exc_info.value.status_code == 403
        assert "Authenticated user mismatch" in exc_info.value.detail

    def test_require_firebase_auth_true_without_token_raises_401(self):
        """When REQUIRE_FIREBASE_AUTH=true, unauthenticated requests raise 401."""
        with patch.dict(os.environ, {"REQUIRE_FIREBASE_AUTH": "true"}, clear=False):
            with pytest.raises(HTTPException) as exc_info:
                resolve_user_id(authorization=None)
            assert exc_info.value.status_code == 401
            assert "Firebase authentication required" in exc_info.value.detail

            # Even if X-User-Id or query_user_id is supplied
            with pytest.raises(HTTPException) as exc_info:
                resolve_user_id(authorization=None, query_user_id="citizen_local")
            assert exc_info.value.status_code == 401

    def test_require_firebase_auth_false_returns_candidates(self):
        """In dev/offline mode (REQUIRE_FIREBASE_AUTH=false), legacy candidates are resolved."""
        with patch.dict(os.environ, {"REQUIRE_FIREBASE_AUTH": "false"}, clear=False):
            # Query user ID
            assert resolve_user_id(authorization=None, query_user_id="dev_query_user") == "dev_query_user"

            # X-User-Id
            assert resolve_user_id(authorization=None, x_user_id="dev_header_user") == "dev_header_user"

            # Fallback default
            assert (
                resolve_user_id(authorization=None, default_user_id="citizen_default")
                == "citizen_default"
            )

    def test_require_user_without_effective_id_raises_403(self):
        """When require_user=True and no user identifier can be resolved, raises 403."""
        with patch.dict(os.environ, {"REQUIRE_FIREBASE_AUTH": "false"}, clear=False):
            with pytest.raises(HTTPException) as exc_info:
                resolve_user_id(authorization=None, require_user=True)
            assert exc_info.value.status_code == 403
            assert "User identification" in exc_info.value.detail

    def test_mismatched_x_user_id_and_body_user_id_raises_403(self):
        """In dev mode, conflicting X-User-Id and body_user_id raises 403."""
        with patch.dict(os.environ, {"REQUIRE_FIREBASE_AUTH": "false"}, clear=False):
            with pytest.raises(HTTPException) as exc_info:
                resolve_user_id(
                    authorization=None,
                    x_user_id="user_alpha",
                    body_user_id="user_beta",
                )
            assert exc_info.value.status_code == 403
            assert "cannot act on behalf of another user" in exc_info.value.detail


# ==========================================
# 3. GET /api/v1/auth/verify Integration Tests
# ==========================================
class TestAuthVerifyEndpoint:
    @patch("google.oauth2.id_token.verify_firebase_token")
    def test_valid_bearer_token_returns_200(self, mock_verify):
        """GET /api/v1/auth/verify with valid Bearer token returns 200 with authenticated status."""
        mock_verify.return_value = {
            "uid": "verified_citizen_sri_lanka",
            "sub": "verified_citizen_sri_lanka",
            "email": "citizen@civicsense.lk",
        }

        response = client.get(
            "/api/v1/auth/verify",
            headers={"Authorization": "Bearer mock_valid_firebase_jwt"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["authenticated"] is True
        assert data["uid"] == "verified_citizen_sri_lanka"
        assert data["email"] == "citizen@civicsense.lk"

    def test_missing_bearer_token_returns_401(self):
        """GET /api/v1/auth/verify without Authorization header returns 401."""
        response = client.get("/api/v1/auth/verify")
        assert response.status_code == 401
        data = response.json()
        assert "detail" in data

        # Empty header
        response_empty = client.get("/api/v1/auth/verify", headers={"Authorization": ""})
        assert response_empty.status_code == 401

    @patch("google.oauth2.id_token.verify_firebase_token")
    def test_invalid_or_expired_token_returns_401(self, mock_verify):
        """GET /api/v1/auth/verify with invalid or expired token returns 401."""
        mock_verify.side_effect = ValueError("Token has expired")

        response = client.get(
            "/api/v1/auth/verify",
            headers={"Authorization": "Bearer expired_jwt_token"},
        )
        assert response.status_code == 401
        assert "Invalid or expired Firebase authentication token" in response.json()["detail"]

    def test_malformed_auth_header_scheme_returns_401(self):
        """GET /api/v1/auth/verify with non-Bearer scheme returns 401."""
        response = client.get(
            "/api/v1/auth/verify",
            headers={"Authorization": "Basic dXNlcjpwYXNz"},
        )
        assert response.status_code == 401
        assert "Expected 'Bearer <token>'" in response.json()["detail"]

    @patch("google.oauth2.id_token.verify_firebase_token")
    def test_auth_verify_alias_endpoint(self, mock_verify):
        """GET /api/auth/verify alias operates identically to /api/v1/auth/verify."""
        mock_verify.return_value = {
            "uid": "alias_endpoint_citizen",
            "email": "alias@civicsense.lk",
        }

        response = client.get(
            "/api/auth/verify",
            headers={"Authorization": "Bearer mock_alias_token"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["authenticated"] is True
        assert data["uid"] == "alias_endpoint_citizen"
        assert data["email"] == "alias@civicsense.lk"
