import base64
import contextvars
import json
import logging
import os
from typing import Optional

from fastapi import APIRouter, Header, HTTPException
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from pydantic import BaseModel

from app.database.paths import is_truthy_env
from app.google_credentials import get_service_account_credentials

logger = logging.getLogger("civicsense.auth")

_REQUEST_ADAPTER = google_requests.Request()
_CURRENT_TOKEN_PAYLOAD: contextvars.ContextVar[Optional[dict]] = contextvars.ContextVar(
    "_CURRENT_TOKEN_PAYLOAD", default=None
)


def _firebase_audience() -> Optional[str]:
    for var in ("FIREBASE_PROJECT_ID", "FIRESTORE_PROJECT_ID"):
        val = os.getenv(var, "").strip()
        if val:
            return val
    return get_service_account_credentials().project_id


def _extract_email_from_token(authorization: Optional[str]) -> Optional[str]:
    """Best-effort extraction of email claim from an already-verified Bearer token."""
    if not authorization:
        return None
    try:
        parts = authorization.strip().split(" ", 1)
        if len(parts) == 2:
            token = parts[1].strip()
            segments = token.split(".")
            if len(segments) >= 2:
                payload_segment = segments[1]
                padded = payload_segment + "=" * (-len(payload_segment) % 4)
                data = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
                email = data.get("email")
                return str(email) if email else None
    except Exception:
        pass
    return None


def verify_firebase_bearer_token(authorization: Optional[str]) -> Optional[str]:
    """
    Verify a Firebase Auth ID token from an Authorization: Bearer <token> header.
    Returns the verified Firebase UID if header is present, or None if absent/empty.
    Raises HTTPException(401) if the header is malformed or verification fails.
    """
    if not authorization or not authorization.strip():
        return None

    parts = authorization.strip().split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1].strip():
        raise HTTPException(
            status_code=401,
            detail="Invalid Authorization header format. Expected 'Bearer <token>'.",
        )

    token = parts[1].strip()
    audience = _firebase_audience()
    try:
        decoded = id_token.verify_firebase_token(token, _REQUEST_ADAPTER, audience=audience)
    except Exception as e:
        logger.warning(f"Firebase ID token verification failed: {e}")
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired Firebase authentication token.",
        )

    if not isinstance(decoded, dict):
        raise HTTPException(
            status_code=401,
            detail="Firebase token does not contain a valid user identifier.",
        )

    uid = decoded.get("uid") or decoded.get("sub")
    if not uid:
        raise HTTPException(
            status_code=401,
            detail="Firebase token does not contain a valid user identifier.",
        )

    _CURRENT_TOKEN_PAYLOAD.set(decoded)
    return str(uid)


def resolve_user_id(
    authorization: Optional[str] = None,
    x_user_id: Optional[str] = None,
    query_user_id: Optional[str] = None,
    body_user_id: Optional[str] = None,
    default_user_id: Optional[str] = None,
    require_user: bool = False,
) -> Optional[str]:
    """
    Resolve the effective acting user_id safely.
    - When Authorization: Bearer <token> is supplied, cryptographically verifies the
      Firebase ID token. If verified, candidate user IDs matching 'citizen_default' or
      empty/None are safely superseded by verified_uid. A candidate providing a distinct
      real UID raises HTTP 403 Forbidden.
    - When REQUIRE_FIREBASE_AUTH=true, rejects unauthenticated requests with 401.
    - In local dev / test mode without a Bearer token, preserves X-User-Id / user_id
      compatibility and enforces X-User-Id vs body_user_id consistency.
    """
    verified_uid = verify_firebase_bearer_token(authorization)
    if verified_uid:
        for candidate in (x_user_id, query_user_id, body_user_id):
            if candidate and candidate != verified_uid and candidate != "citizen_default":
                raise HTTPException(
                    status_code=403,
                    detail="Authenticated user mismatch: token UID does not match requested user_id.",
                )
        return verified_uid

    if is_truthy_env("REQUIRE_FIREBASE_AUTH", default=False):
        raise HTTPException(
            status_code=401,
            detail="Firebase authentication required. Provide Authorization: Bearer <token>.",
        )

    if x_user_id and body_user_id and x_user_id != body_user_id:
        raise HTTPException(
            status_code=403,
            detail="Authenticated user mismatch: cannot act on behalf of another user.",
        )

    effective = x_user_id or body_user_id or query_user_id or default_user_id
    if require_user and not effective:
        raise HTTPException(
            status_code=403,
            detail="User identification (Authorization Bearer token, user_id, or X-User-Id) is required.",
        )
    return effective


class AuthVerifyResponse(BaseModel):
    authenticated: bool = True
    uid: str
    email: Optional[str] = None


auth_router = APIRouter(prefix="/v1/auth", tags=["auth"])


@auth_router.get("/verify", response_model=AuthVerifyResponse)
async def verify_auth_token(
    authorization: Optional[str] = Header(None, alias="Authorization")
):
    """
    Verify Firebase Authentication Bearer token.
    Returns authenticated status, UID, and email if available.
    Raises 401 if missing, invalid, or expired.
    """
    if not authorization or not authorization.strip():
        raise HTTPException(
            status_code=401,
            detail="Missing or invalid Firebase authentication token.",
        )

    verified_uid = verify_firebase_bearer_token(authorization)
    if not verified_uid:
        raise HTTPException(
            status_code=401,
            detail="Missing or invalid Firebase authentication token.",
        )

    payload = _CURRENT_TOKEN_PAYLOAD.get()
    email = payload.get("email") if payload else _extract_email_from_token(authorization)

    return AuthVerifyResponse(authenticated=True, uid=verified_uid, email=email)

