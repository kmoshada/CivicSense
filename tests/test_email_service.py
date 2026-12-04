import sys
import os
import json
import base64
import email
import time
from datetime import datetime, timedelta
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from googleapiclient.errors import HttpError
from httplib2 import Response

# Ensure backend directory is in python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from main import app
from app.database.store import store
from app.models.schemas import (
    ComplaintRecord,
    ComplaintData,
    ComplaintLanguageEnum,
    ApprovalStatusEnum,
    Department,
    SendComplaintRequest,
)
from app.services.email_service import (
    email_service,
    EmailServiceError,
    UnverifiedRecipientError,
    UnapprovedComplaintError,
    DuplicateSubmissionError,
    GmailNotConnectedError,
    OAuthStateValidationError,
    RateLimitExceededError,
)

client = TestClient(app)


# ==========================================
# Test Fixtures & Helpers
# ==========================================
def create_test_complaint(
    complaint_id: str = "cmp_test_001",
    user_id: str = "test_citizen",
    department_id: str = "rda",
    approval_status: ApprovalStatusEnum = ApprovalStatusEnum.APPROVED,
    routing_verification_status: str = "verified",
    language: ComplaintLanguageEnum = ComplaintLanguageEnum.EN,
    subject: str = "Formal Notice: Road Hazard on Route A2",
    body: str = "Notice of severe infrastructure failure on Galle Road.",
) -> ComplaintRecord:
    record = ComplaintRecord(
        complaint_id=complaint_id,
        incident_id="inc_test_001",
        user_id=user_id,
        department_id=department_id,
        language=language,
        subject=subject,
        body=body,
        original_ai_subject=subject,
        original_ai_body=body,
        recipient_department="Road Development Authority (RDA)",
        greeting="Dear Director General,",
        closing="Yours respectfully,\nConcerned Citizen",
        incident_summary="Road hazard reported",
        location_description="Galle Road, Colombo 04",
        requested_action="Immediate resurfacing",
        missing_information=[],
        disclaimer="AI generated draft.",
        generation_timestamp=datetime.now().isoformat(),
        last_modified_timestamp=datetime.now().isoformat(),
        approval_status=approval_status,
        routing_verification_status=routing_verification_status,
        submission_history=[],
    )
    store.save_complaint(record)
    return record


def store_mock_user_token(user_id: str, email: str = "citizen@gmail.com", expired: bool = False):
    expiry = (
        (datetime.now() - timedelta(hours=1)).isoformat()
        if expired
        else (datetime.now() + timedelta(hours=2)).isoformat()
    )
    token_record = {
        "token": "mock_access_token_xyz",
        "refresh_token": "mock_refresh_token_abc",
        "token_uri": "https://oauth2.googleapis.com/token",
        "client_id": "test_client_id.apps.googleusercontent.com",
        "client_secret": "test_client_secret",
        "scopes": ["https://www.googleapis.com/auth/gmail.send", "openid", "https://www.googleapis.com/auth/userinfo.email"],
        "email": email,
        "expiry": expiry,
        "stored_at": datetime.now().isoformat(),
    }
    encrypted = email_service._encrypt_token_payload(token_record)
    store.save_user_token(user_id, encrypted)
    return token_record


# ==========================================
# 1. Gmail Connection Status Tests
# ==========================================
def test_gmail_connection_status_disconnected():
    user_id = "user_disconnected_99"
    store.delete_user_token(user_id)
    response = client.get(f"/api/v1/email/connection-status?user_id={user_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["connected"] is False
    assert "email" not in data or data["email"] is None


def test_gmail_connection_status_connected():
    user_id = "user_connected_101"
    test_email = "test.citizen.sl@gmail.com"
    store_mock_user_token(user_id, email=test_email)

    with patch.object(email_service, "is_configured", return_value=True):
        response = client.get(f"/api/v1/email/connection-status?user_id={user_id}")
        assert response.status_code == 200
        data = response.json()
        assert data["connected"] is True
        assert data["email"] == test_email
        assert "scopes" in data


# ==========================================
# 2. OAuth State Validation Tests
# ==========================================
def test_oauth_state_validation_lifecycle():
    state = "state_csrf_token_test_abc123"
    payload = {"user_id": "citizen_test", "redirect_uri": "http://localhost:8000/callback"}

    # Save state
    store.save_oauth_state(state, payload)

    # First validation and consumption: succeeds
    consumed = store.validate_and_consume_oauth_state(state)
    assert consumed is not None
    assert consumed["user_id"] == "citizen_test"

    # Second consumption: fails (one-time CSRF token)
    consumed_again = store.validate_and_consume_oauth_state(state)
    assert consumed_again is None


def test_oauth_state_expiry():
    state = "state_expired_xyz"
    payload = {"user_id": "citizen_test"}
    store.save_oauth_state(state, payload)

    # Force expiration by simulating max_age_seconds exceeded
    consumed = store.validate_and_consume_oauth_state(state, max_age_seconds=-1)
    assert consumed is None


def test_oauth_callback_invalid_state_rejection():
    with patch.object(email_service, "is_configured", return_value=True):
        response = client.get("/api/v1/email/oauth/callback?code=mock_code&state=non_existent_state")
        assert response.status_code == 400
        data = response.json()
        assert "state" in data["detail"].lower() or "csrf" in data["detail"].lower()


def test_oauth_callback_successful_exchange_and_html_response():
    """
    Test successful OAuth callback:
    - Mock email_service.handle_oauth_callback returning email and credentials/metadata.
    - Call GET /api/v1/email/oauth/callback?code=mock_code&state=valid_state.
    - Verify 200 OK, HTML content type, and presence of window.opener.postMessage with 'GMAIL_CONNECTED' and success=true.
    """
    with patch.object(
        email_service,
        "handle_oauth_callback",
        return_value={
            "email": "verified.citizen@gmail.com",
            "user_id": "citizen_oauth_success",
            "scopes": ["https://www.googleapis.com/auth/gmail.send"],
        },
    ):
        response = client.get("/api/v1/email/oauth/callback?code=mock_auth_code_xyz&state=valid_state_123")
        assert response.status_code == 200
        assert "text/html" in response.headers.get("content-type", "").lower()
        html = response.text
        assert "window.opener.postMessage" in html
        assert "GMAIL_CONNECTED" in html
        assert "success: true" in html or "'success': true" in html or '"success": true' in html
        assert "verified.citizen@gmail.com" in html
        assert "Gmail Connected Successfully" in html


def test_oauth_callback_error_reporting_html():
    """
    Test error callback:
    - Call GET /api/v1/email/oauth/callback?error=access_denied&state=valid_state.
    - Verify returns 400 with error HTML notifying user of authorization failure.
    """
    response = client.get("/api/v1/email/oauth/callback?error=access_denied&state=valid_state")
    assert response.status_code == 400
    assert "text/html" in response.headers.get("content-type", "").lower()
    html = response.text
    assert "Authorization Cancelled" in html
    assert "access_denied" in html


def test_oauth_callback_missing_or_expired_state():
    """
    Test missing or expired state:
    - Missing code and state returns 400 Bad Request.
    - Expired/invalid state returns 400 Bad Request.
    """
    # Missing code & state parameters
    res_missing = client.get("/api/v1/email/oauth/callback")
    assert res_missing.status_code == 400
    assert "Missing required OAuth parameters" in res_missing.json()["detail"]

    # State expired or not found in store
    with patch.object(email_service, "is_configured", return_value=True):
        res_expired = client.get("/api/v1/email/oauth/callback?code=mock_code&state=expired_state_999")
        assert res_expired.status_code == 400
        assert "state" in res_expired.json()["detail"].lower()


# ==========================================
# 3. Successful Email Sending (Mocked Gmail API)
# ==========================================
@patch("app.services.email_service.build")
def test_successful_email_sending_mocked_gmail(mock_build):
    user_id = "citizen_send_01"
    complaint_id = "cmp_send_success_01"
    store_mock_user_token(user_id, email="citizen.sender@gmail.com")
    create_test_complaint(complaint_id=complaint_id, user_id=user_id, approval_status=ApprovalStatusEnum.APPROVED)

    # Mock Gmail API client
    mock_service = MagicMock()
    mock_messages = MagicMock()
    mock_send = MagicMock()
    mock_send.execute.return_value = {"id": "gmail_msg_id_987654321", "threadId": "thread_abc"}
    mock_messages.send.return_value = mock_send
    mock_service.users.return_value.messages.return_value = mock_messages
    mock_build.return_value = mock_service

    with patch.object(email_service, "is_configured", return_value=True):
        response = client.post(
            f"/api/v1/complaints/{complaint_id}/send",
            json={"user_id": user_id, "confirm_send": True, "idempotency_key": "idem_send_001"},
            headers={"X-User-Id": user_id},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["status"] == "sent"
        assert data["gmail_message_id"] == "gmail_msg_id_987654321"
        assert "info@rda.gov.lk" in data["recipient_email"]
        assert "Email sent successfully" in data["message"]

        # Verify complaint updated in store
        updated_complaint = store.get_complaint(complaint_id, user_id=user_id)
        assert updated_complaint.approval_status == ApprovalStatusEnum.SENT
        assert updated_complaint.gmail_message_id == "gmail_msg_id_987654321"

        # Verify submission record created
        submissions = store.get_submissions(complaint_id, user_id=user_id)
        assert len(submissions) >= 1
        assert submissions[-1].submission_status == "sent"
        assert submissions[-1].gmail_message_id == "gmail_msg_id_987654321"


# ==========================================
# 4. Failed Email Sending (Provider Error)
# ==========================================
@patch("app.services.email_service.build")
def test_failed_email_sending_http_error(mock_build):
    user_id = "citizen_fail_02"
    complaint_id = "cmp_send_fail_02"
    store_mock_user_token(user_id, email="citizen.fail@gmail.com")
    create_test_complaint(complaint_id=complaint_id, user_id=user_id, approval_status=ApprovalStatusEnum.APPROVED)

    # Mock Gmail API to raise HttpError
    mock_service = MagicMock()
    mock_messages = MagicMock()
    mock_send = MagicMock()
    mock_resp = Response({"status": 500, "reason": "Internal Server Error"})
    mock_send.execute.side_effect = HttpError(resp=mock_resp, content=b"Gmail service temporarily unavailable")
    mock_messages.send.return_value = mock_send
    mock_service.users.return_value.messages.return_value = mock_messages
    mock_build.return_value = mock_service

    with patch.object(email_service, "is_configured", return_value=True):
        response = client.post(
            f"/api/v1/complaints/{complaint_id}/send",
            json={"user_id": user_id, "confirm_send": True},
            headers={"X-User-Id": user_id},
        )

        assert response.status_code == 502
        data = response.json()
        assert "Gmail API error" in data["detail"] or "500" in data["detail"]

        # Verify failure logged in submissions
        submissions = store.get_submissions(complaint_id, user_id=user_id)
        assert len(submissions) >= 1
        assert submissions[-1].submission_status == "failed"
        assert submissions[-1].error_details is not None


# ==========================================
# 5. Unverified Recipient Rejection
# ==========================================
def test_unverified_recipient_rejection():
    user_id = "citizen_unverified_dept"
    complaint_id = "cmp_unverified_dept_03"
    store_mock_user_token(user_id)

    # Department dmlmc_demo is unverified in data/departments.json
    create_test_complaint(
        complaint_id=complaint_id,
        user_id=user_id,
        department_id="dmlmc_demo",
        approval_status=ApprovalStatusEnum.APPROVED,
    )

    with patch.object(email_service, "is_configured", return_value=True):
        response = client.post(
            f"/api/v1/complaints/{complaint_id}/send",
            json={"user_id": user_id, "confirm_send": True},
            headers={"X-User-Id": user_id},
        )

        assert response.status_code == 422
        data = response.json()
        assert "unverified" in data["detail"].lower()


# ==========================================
# 6. Missing Recipient Rejection
# ==========================================
def test_missing_recipient_rejection():
    user_id = "citizen_missing_email"
    complaint_id = "cmp_missing_email_04"
    store_mock_user_token(user_id)

    # Register temporary test department with no email
    store.departments["dept_no_email"] = Department(
        id="dept_no_email",
        name="Authority Without Email",
        level="local",
        jurisdiction="Test jurisdiction",
        statutory_basis="Test Act",
        official_email=None,
        contact_email=None,
        verification_status="verified",
    )

    create_test_complaint(
        complaint_id=complaint_id,
        user_id=user_id,
        department_id="dept_no_email",
        approval_status=ApprovalStatusEnum.APPROVED,
    )

    with patch.object(email_service, "is_configured", return_value=True):
        response = client.post(
            f"/api/v1/complaints/{complaint_id}/send",
            json={"user_id": user_id, "confirm_send": True},
            headers={"X-User-Id": user_id},
        )

        assert response.status_code == 422
        data = response.json()
        assert "email" in data["detail"].lower()


# ==========================================
# 7. Manual Review Routing Rejection
# ==========================================
def test_manual_review_rejection():
    user_id = "citizen_manual_triage"
    complaint_id = "cmp_manual_review_05"
    store_mock_user_token(user_id)

    create_test_complaint(
        complaint_id=complaint_id,
        user_id=user_id,
        department_id="rda",
        approval_status=ApprovalStatusEnum.APPROVED,
        routing_verification_status="manual_review",
    )

    with patch.object(email_service, "is_configured", return_value=True):
        response = client.post(
            f"/api/v1/complaints/{complaint_id}/send",
            json={"user_id": user_id, "confirm_send": True},
            headers={"X-User-Id": user_id},
        )

        assert response.status_code == 422
        data = response.json()
        assert "manual" in data["detail"].lower()


# ==========================================
# 8. Unapproved Complaint Rejection
# ==========================================
def test_unapproved_complaint_rejection():
    user_id = "citizen_unapproved_06"
    complaint_id = "cmp_unapproved_06"
    store_mock_user_token(user_id)

    # Draft status (not approved by citizen)
    create_test_complaint(
        complaint_id=complaint_id,
        user_id=user_id,
        department_id="rda",
        approval_status=ApprovalStatusEnum.DRAFT,
    )

    with patch.object(email_service, "is_configured", return_value=True):
        response = client.post(
            f"/api/v1/complaints/{complaint_id}/send",
            json={"user_id": user_id, "confirm_send": True},
            headers={"X-User-Id": user_id},
        )

        assert response.status_code == 400
        data = response.json()
        assert "approved" in data["detail"].lower()


# ==========================================
# 9. Unauthorized Complaint Access
# ==========================================
def test_unauthorized_complaint_access():
    owner_id = "citizen_alice"
    intruder_id = "citizen_bob"
    complaint_id = "cmp_alice_private_07"

    store_mock_user_token(intruder_id)
    create_test_complaint(
        complaint_id=complaint_id,
        user_id=owner_id,
        department_id="rda",
        approval_status=ApprovalStatusEnum.APPROVED,
    )

    # Intruder tries to preview Alice's complaint
    preview_res = client.get(
        f"/api/v1/complaints/{complaint_id}/email-preview?user_id={intruder_id}",
        headers={"X-User-Id": intruder_id},
    )
    assert preview_res.status_code == 403

    # Intruder tries to send Alice's complaint
    with patch.object(email_service, "is_configured", return_value=True):
        send_res = client.post(
            f"/api/v1/complaints/{complaint_id}/send",
            json={"user_id": intruder_id, "confirm_send": True},
            headers={"X-User-Id": intruder_id},
        )
        assert send_res.status_code == 403


# ==========================================
# 10. Duplicate Submission Prevention
# ==========================================
@patch("app.services.email_service.build")
def test_duplicate_submission_prevention(mock_build):
    user_id = "citizen_duplicate_08"
    complaint_id = "cmp_duplicate_08"
    store_mock_user_token(user_id)

    # Complaint is already SENT
    create_test_complaint(
        complaint_id=complaint_id,
        user_id=user_id,
        department_id="rda",
        approval_status=ApprovalStatusEnum.SENT,
    )

    with patch.object(email_service, "is_configured", return_value=True):
        response = client.post(
            f"/api/v1/complaints/{complaint_id}/send",
            json={"user_id": user_id, "confirm_send": True},
            headers={"X-User-Id": user_id},
        )

        assert response.status_code == 409
        data = response.json()
        assert "already" in data["detail"].lower()


@patch("app.services.email_service.build")
def test_idempotent_duplicate_request(mock_build):
    user_id = "citizen_idem_09"
    complaint_id = "cmp_idem_09"
    idempotency_key = "idemp_unique_key_999"
    store_mock_user_token(user_id)

    create_test_complaint(
        complaint_id=complaint_id,
        user_id=user_id,
        department_id="rda",
        approval_status=ApprovalStatusEnum.APPROVED,
    )

    mock_service = MagicMock()
    mock_messages = MagicMock()
    mock_send = MagicMock()
    mock_send.execute.return_value = {"id": "gmail_msg_first_call"}
    mock_messages.send.return_value = mock_send
    mock_service.users.return_value.messages.return_value = mock_messages
    mock_build.return_value = mock_service

    with patch.object(email_service, "is_configured", return_value=True):
        # First send
        res1 = client.post(
            f"/api/v1/complaints/{complaint_id}/send",
            json={"user_id": user_id, "confirm_send": True, "idempotency_key": idempotency_key},
            headers={"X-User-Id": user_id},
        )
        assert res1.status_code == 200
        assert res1.json()["gmail_message_id"] == "gmail_msg_first_call"

        # Second send with same idempotency key: returns stored record, does NOT call Gmail again
        mock_send.execute.reset_mock()
        res2 = client.post(
            f"/api/v1/complaints/{complaint_id}/send",
            json={"user_id": user_id, "confirm_send": True, "idempotency_key": idempotency_key},
            headers={"X-User-Id": user_id},
        )
        assert res2.status_code == 200
        assert res2.json()["gmail_message_id"] == "gmail_msg_first_call"
        mock_send.execute.assert_not_called()


# ==========================================
# 11. Expired OAuth Token Refresh
# ==========================================
@patch("app.services.email_service.Request")
def test_expired_oauth_token_refresh(mock_request_cls):
    user_id = "citizen_expired_token_10"
    store_mock_user_token(user_id, expired=True)

    with patch("google.oauth2.credentials.Credentials.refresh") as mock_refresh:
        # Mock refresh updating the token
        def do_refresh(request):
            pass
        mock_refresh.side_effect = do_refresh

        with patch("google.oauth2.credentials.Credentials.expired", True):
            creds = email_service.get_user_credentials(user_id)
            assert creds is not None
            mock_refresh.assert_called_once()


def test_expired_oauth_token_unrefreshable():
    user_id = "citizen_unrefreshable_11"
    # Store token with expired=True and no refresh token
    token_record = {
        "token": "expired_token",
        "refresh_token": None,
        "token_uri": "https://oauth2.googleapis.com/token",
        "client_id": "test_id",
        "client_secret": "test_secret",
        "scopes": [],
        "email": "user@example.com",
        "expiry": (datetime.now() - timedelta(hours=2)).isoformat(),
    }
    encrypted = email_service._encrypt_token_payload(token_record)
    store.save_user_token(user_id, encrypted)

    # Attempting to send should fail with 401 because token is expired and unrefreshable
    complaint_id = "cmp_expired_no_refresh"
    create_test_complaint(complaint_id=complaint_id, user_id=user_id)

    with patch.object(email_service, "is_configured", return_value=True):
        with patch("google.oauth2.credentials.Credentials.expired", True):
            response = client.post(
                f"/api/v1/complaints/{complaint_id}/send",
                json={"user_id": user_id, "confirm_send": True},
                headers={"X-User-Id": user_id},
            )
            # Either 401 unauthenticated or not connected
            assert response.status_code in [401, 503]


# ==========================================
# 12. Sinhala & Tamil Unicode Email Content
# ==========================================
def test_unicode_email_content_sinhala_and_tamil():
    # Sinhala text
    sinhala_subject = "මාර්ග අලුත්වැඩියා දැනුම්දීම: ගාලු පාර (A2)"
    sinhala_body = (
        "ගරු අධ්‍යක්ෂ ජනරාල්තුමනි,\n"
        "බම්බලපිටිය හන්දිය ආසන්නයේ ගාලු පාරේ දැඩි වලවල් කිහිපයක් හටගෙන ඇති බැවින් "
        "1981 අංක 73 දරන මාර්ග සංවර්ධන අධිකාරී පනත යටතේ වහාම ප්‍රතිසංස්කරණය කරන ලෙස ඉල්ලා සිටිමි."
    )

    # Tamil text
    tamil_subject = "வீதி புனரமைப்பு அறிவிப்பு: காலி வீதி (A2)"
    tamil_body = (
        "மதிப்பிற்குரிய பணிப்பாளர் நாயகம் அவர்களுக்கு,\n"
        "பம்பலப்பிட்டி சந்தியிலுள்ள காலி வீதியில் ஏற்பட்டுள்ள பாரிய குழிகளை "
        "உடனடியாக சீர்செய்யுமாறு கேட்டுக்கொள்கிறேன்."
    )

    dept = store.get_department_by_id("rda")
    assert dept is not None

    # Sinhala complaint
    cmp_si = create_test_complaint(
        complaint_id="cmp_unicode_si",
        user_id="citizen_si",
        language=ComplaintLanguageEnum.SI,
        subject=sinhala_subject,
        body=sinhala_body,
    )
    raw_b64_si, mime_si = email_service.prepare_email_mime(cmp_si, dept, sender_email="citizen@gmail.com")
    decoded_payload_si = mime_si.get_payload(decode=True).decode("utf-8")
    assert "ගාලු පාරේ" in decoded_payload_si
    assert "බම්බලපිටිය" in decoded_payload_si

    # Verify RFC 2822 base64 roundtrip
    parsed_msg_si = email.message_from_bytes(base64.urlsafe_b64decode(raw_b64_si))
    assert "ගාලු පාරේ" in parsed_msg_si.get_payload(decode=True).decode("utf-8")

    # Tamil complaint
    cmp_ta = create_test_complaint(
        complaint_id="cmp_unicode_ta",
        user_id="citizen_ta",
        language=ComplaintLanguageEnum.TA,
        subject=tamil_subject,
        body=tamil_body,
    )
    raw_b64_ta, mime_ta = email_service.prepare_email_mime(cmp_ta, dept, sender_email="citizen@gmail.com")
    decoded_payload_ta = mime_ta.get_payload(decode=True).decode("utf-8")
    assert "காலி வீதி" in decoded_payload_ta
    assert "பம்பலப்பிட்டி" in decoded_payload_ta

    # Verify RFC 2822 base64 roundtrip
    parsed_msg_ta = email.message_from_bytes(base64.urlsafe_b64decode(raw_b64_ta))
    assert "காலி வீதி" in parsed_msg_ta.get_payload(decode=True).decode("utf-8")


# ==========================================
# 13. Email Preview & Blocking Reasons
# ==========================================
def test_email_preview_blocking_reasons_unapproved():
    user_id = "citizen_preview_block"
    complaint_id = "cmp_preview_block_13"
    create_test_complaint(
        complaint_id=complaint_id,
        user_id=user_id,
        approval_status=ApprovalStatusEnum.DRAFT,
    )

    response = client.get(
        f"/api/v1/complaints/{complaint_id}/email-preview?user_id={user_id}",
        headers={"X-User-Id": user_id},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["can_send"] is False
    assert any("not approved" in r.lower() for r in data["blocking_reasons"])


def test_email_preview_can_send_when_approved_and_connected():
    user_id = "citizen_preview_ready"
    complaint_id = "cmp_preview_ready_14"
    store_mock_user_token(user_id)
    create_test_complaint(
        complaint_id=complaint_id,
        user_id=user_id,
        department_id="rda",
        approval_status=ApprovalStatusEnum.APPROVED,
    )

    with patch.object(email_service, "is_configured", return_value=True):
        response = client.get(
            f"/api/v1/complaints/{complaint_id}/email-preview?user_id={user_id}",
            headers={"X-User-Id": user_id},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["can_send"] is True
        assert len(data["blocking_reasons"]) == 0
        assert data["recipient_email"] == "info@rda.gov.lk"
