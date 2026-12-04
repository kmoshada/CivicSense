import os
import json
import uuid
import time
import base64
import hashlib
import logging
import secrets
from email.mime.text import MIMEText
from email.header import Header
from datetime import datetime
from typing import Optional, Dict, Any, Tuple, List

from cryptography.fernet import Fernet
import httpx
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from google.auth.transport.requests import Request
from google.auth.exceptions import RefreshError, GoogleAuthError
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

from app.models.schemas import (
    ComplaintRecord,
    Department,
    ApprovalStatusEnum,
    ComplaintSubmissionRecord,
    GmailConnectionStatusResponse,
    SendComplaintResponse,
    EmailPreviewResponse,
)
from app.database.paths import is_production_env
from app.database.store import store

logger = logging.getLogger("civicsense.email_service")
logger.setLevel(logging.INFO)

GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send"
USERINFO_EMAIL_SCOPE = "https://www.googleapis.com/auth/userinfo.email"
OPENID_SCOPE = "openid"
DEFAULT_SCOPES = [GMAIL_SEND_SCOPE, USERINFO_EMAIL_SCOPE, OPENID_SCOPE]


# ==========================================
# Domain Exceptions
# ==========================================
class EmailServiceError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class GmailConfigError(EmailServiceError):
    def __init__(self, message: str = "Google OAuth credentials not configured in backend environment."):
        super().__init__(message, status_code=503)


class GmailNotConnectedError(EmailServiceError):
    def __init__(self, message: str = "Citizen Gmail account is not connected. Please authorize Gmail access first."):
        super().__init__(message, status_code=401)


class UnverifiedRecipientError(EmailServiceError):
    def __init__(self, message: str = "Target department email address is unverified or missing."):
        super().__init__(message, status_code=422)


class UnapprovedComplaintError(EmailServiceError):
    def __init__(self, message: str = "Complaint has not been approved by the citizen. Explicit approval is required before sending."):
        super().__init__(message, status_code=400)


class DuplicateSubmissionError(EmailServiceError):
    def __init__(self, message: str = "This complaint has already been submitted or is currently sending."):
        super().__init__(message, status_code=409)


class RateLimitExceededError(EmailServiceError):
    def __init__(self, message: str = "Email submission rate limit exceeded. Please wait before submitting another report."):
        super().__init__(message, status_code=429)


class OAuthStateValidationError(EmailServiceError):
    def __init__(self, message: str = "Invalid or expired OAuth state parameter. Potential CSRF detected."):
        super().__init__(message, status_code=400)


# ==========================================
# EmailService Implementation
# ==========================================
class EmailService:
    def __init__(self):
        self._fernet: Optional[Fernet] = None
        self._init_fernet()

    def _init_fernet(self) -> None:
        raw_key = os.getenv("GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY", "").strip()
        if raw_key:
            try:
                self._fernet = Fernet(raw_key.encode("utf-8"))
            except Exception:
                # Derive 32-byte key from arbitrary string
                key_bytes = hashlib.sha256(raw_key.encode("utf-8")).digest()
                self._fernet = Fernet(base64.urlsafe_b64encode(key_bytes))
        elif is_production_env():
            raise RuntimeError(
                "GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY must be set when ENVIRONMENT=production. "
                "Ephemeral per-instance keys are unsafe in stateless Cloud Run containers."
            )
        else:
            logger.warning(
                "GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY is not set; using ephemeral in-memory Fernet key (dev/test only)."
            )
            self._fernet = Fernet(Fernet.generate_key())

    @property
    def client_id(self) -> Optional[str]:
        val = os.getenv("GOOGLE_CLIENT_ID", "").strip()
        return val if val else None

    @property
    def client_secret(self) -> Optional[str]:
        val = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
        return val if val else None

    @property
    def redirect_uri(self) -> str:
        val = os.getenv("GOOGLE_REDIRECT_URI", "").strip()
        if val:
            return val
        if is_production_env():
            raise GmailConfigError(
                "GOOGLE_REDIRECT_URI must be explicitly configured to the deployed HTTPS callback URL in production."
            )
        return "http://localhost:8000/api/v1/email/oauth/callback"

    def is_configured(self) -> bool:
        return bool(self.client_id and self.client_secret)

    # ------------------------------------------
    # Token Encryption at Rest
    # ------------------------------------------
    def _encrypt_token_payload(self, data: Dict[str, Any]) -> str:
        if not self._fernet:
            self._init_fernet()
        json_bytes = json.dumps(data).encode("utf-8")
        return self._fernet.encrypt(json_bytes).decode("utf-8")

    def _decrypt_token_payload(self, encrypted_str: str) -> Dict[str, Any]:
        if not self._fernet:
            self._init_fernet()
        decrypted_bytes = self._fernet.decrypt(encrypted_str.encode("utf-8"))
        return json.loads(decrypted_bytes.decode("utf-8"))

    # ------------------------------------------
    # OAuth Connection Status
    # ------------------------------------------
    def get_connection_status(self, user_id: str) -> GmailConnectionStatusResponse:
        configured = self.is_configured()
        if not configured:
            return GmailConnectionStatusResponse(
                connected=False,
                configured=False,
                message="Google OAuth credentials are not configured in backend environment. Configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env to connect Gmail."
            )

        encrypted = store.get_user_token(user_id)
        if not encrypted:
            return GmailConnectionStatusResponse(
                connected=False,
                configured=True,
                message="Gmail account not connected for this user."
            )

        try:
            data = self._decrypt_token_payload(encrypted)
            if not isinstance(data, dict):
                raise ValueError("Decrypted token payload is not a valid dictionary")

            token = data.get("token")
            refresh_token = data.get("refresh_token")
            if not token and not refresh_token:
                raise ValueError("Stored token payload has neither access token nor refresh token")

            email = data.get("email")
            expiry = data.get("expiry")
            scopes = data.get("scopes", [])
            return GmailConnectionStatusResponse(
                connected=True,
                configured=True,
                email=email,
                scopes=scopes,
                expiry=expiry,
                message="Gmail account is connected and authorized."
            )
        except Exception as e:
            logger.warning(f"Failed to decrypt or validate stored token for user '{user_id}': {e}")
            return GmailConnectionStatusResponse(
                connected=False,
                configured=True,
                message="Stored authorization token could not be decrypted or is invalid. Re-authentication required."
            )

    # ------------------------------------------
    # OAuth 2.0 Flow Initiation
    # ------------------------------------------
    def create_authorization_url(self, user_id: str, redirect_uri: Optional[str] = None) -> Tuple[str, str]:
        if not self.is_configured():
            raise GmailConfigError()

        target_redirect = redirect_uri or self.redirect_uri
        client_config = {
            "web": {
                "client_id": self.client_id,
                "client_secret": self.client_secret,
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
                "redirect_uris": [target_redirect],
            }
        }

        flow = Flow.from_client_config(
            client_config,
            scopes=DEFAULT_SCOPES,
            redirect_uri=target_redirect
        )

        state = secrets.token_urlsafe(32)
        effective_user_id = user_id or "citizen_default"
        # Store state for CSRF validation with TTL
        store.save_oauth_state(state, {
            "user_id": effective_user_id,
            "redirect_uri": target_redirect,
            "created_at": datetime.now().isoformat(),
            "ttl_seconds": 900
        })

        auth_url, _ = flow.authorization_url(
            access_type="offline",
            include_granted_scopes="true",
            prompt="consent",
            state=state
        )
        return auth_url, state

    # ------------------------------------------
    # OAuth 2.0 Callback Handling
    # ------------------------------------------
    def handle_oauth_callback(self, code: str, state: str) -> Dict[str, Any]:
        if not self.is_configured():
            raise GmailConfigError()

        # CSRF check: validates and consumes one-time state token
        state_data = store.validate_and_consume_oauth_state(state)
        if not state_data:
            raise OAuthStateValidationError("Invalid or expired OAuth state parameter. Please try connecting again.")

        user_id = state_data.get("user_id") or "citizen_default"
        redirect_uri = state_data.get("redirect_uri") or self.redirect_uri

        client_config = {
            "web": {
                "client_id": self.client_id,
                "client_secret": self.client_secret,
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
                "redirect_uris": [redirect_uri],
            }
        }

        flow = Flow.from_client_config(
            client_config,
            scopes=DEFAULT_SCOPES,
            redirect_uri=redirect_uri
        )

        try:
            flow.fetch_token(code=code)
            credentials: Credentials = flow.credentials
        except Exception as e:
            logger.error(f"Failed to exchange OAuth code for tokens: {e}")
            raise EmailServiceError(f"OAuth code exchange failed: {str(e)}", status_code=400)

        if not credentials:
            raise EmailServiceError("Failed to obtain OAuth credentials from exchange.", status_code=400)

        # Retrieve user email address
        user_email: Optional[str] = None
        if credentials.id_token and isinstance(credentials.id_token, dict):
            user_email = credentials.id_token.get("email")

        # Extract from JWT if id_token is string
        if not user_email and credentials.id_token and isinstance(credentials.id_token, str):
            try:
                parts = credentials.id_token.split(".")
                if len(parts) >= 2:
                    padded = parts[1] + "=" * ((4 - len(parts[1]) % 4) % 4)
                    decoded_claims = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
                    user_email = decoded_claims.get("email")
            except Exception as e:
                logger.debug(f"Could not extract email from id_token string: {e}")

        # Fallback: attempt to fetch email via OAuth2 userinfo if id_token wasn't parsed as dict
        if not user_email and credentials.token:
            try:
                resp = httpx.get(
                    "https://www.googleapis.com/oauth2/v2/userinfo",
                    headers={"Authorization": f"Bearer {credentials.token}"},
                    timeout=5.0,
                )
                if resp.status_code == 200:
                    user_email = resp.json().get("email")
            except Exception as e:
                logger.warning(f"Could not fetch user email via userinfo: {e}")

        resolved_email = user_email or "connected_user@gmail.com"

        token_record = {
            "token": credentials.token,
            "refresh_token": credentials.refresh_token,
            "token_uri": credentials.token_uri,
            "client_id": credentials.client_id,
            "client_secret": credentials.client_secret,
            "scopes": credentials.scopes or DEFAULT_SCOPES,
            "email": resolved_email,
            "expiry": credentials.expiry.isoformat() if credentials.expiry else None,
            "stored_at": datetime.now().isoformat()
        }

        encrypted = self._encrypt_token_payload(token_record)
        store.save_user_token(user_id, encrypted)
        store.log_audit(
            action="gmail_connected",
            user_id=user_id,
            details={"email": resolved_email, "scopes": token_record["scopes"]}
        )

        return {
            "success": True,
            "user_id": user_id,
            "email": resolved_email,
            "message": "Gmail account connected successfully."
        }

    def disconnect_user(self, user_id: str) -> bool:
        res = store.delete_user_token(user_id)
        store.log_audit(action="gmail_disconnected", user_id=user_id, details={})
        return res

    # ------------------------------------------
    # Credentials Retrieval & Refresh
    # ------------------------------------------
    def get_user_credentials(self, user_id: str) -> Credentials:
        encrypted = store.get_user_token(user_id)
        if not encrypted:
            raise GmailNotConnectedError()

        try:
            data = self._decrypt_token_payload(encrypted)
        except Exception as e:
            raise GmailNotConnectedError("Failed to decrypt stored credentials. Re-authentication required.")

        creds = Credentials(
            token=data.get("token"),
            refresh_token=data.get("refresh_token"),
            token_uri=data.get("token_uri", "https://oauth2.googleapis.com/token"),
            client_id=data.get("client_id", self.client_id),
            client_secret=data.get("client_secret", self.client_secret),
            scopes=data.get("scopes", DEFAULT_SCOPES),
        )

        # Refresh if expired
        if creds.expired:
            if creds.refresh_token:
                try:
                    creds.refresh(Request())
                    # Persist updated access token
                    data["token"] = creds.token
                    if creds.expiry:
                        data["expiry"] = creds.expiry.isoformat()
                    encrypted_updated = self._encrypt_token_payload(data)
                    store.save_user_token(user_id, encrypted_updated)
                except Exception as e:
                    logger.error(f"Failed to refresh expired OAuth token for user '{user_id}': {e}")
                    store.delete_user_token(user_id)
                    raise GmailNotConnectedError("OAuth session expired and could not be refreshed. Please reconnect Gmail.")
            else:
                store.delete_user_token(user_id)
                raise GmailNotConnectedError("OAuth session has expired. Please reconnect your Gmail account.")

        return creds

    # ------------------------------------------
    # Verified Recipient Validation
    # ------------------------------------------
    def validate_verified_recipient(self, complaint: ComplaintRecord) -> Department:
        """
        Retrieves recipient department from statutory ledger.
        Requires department to have verification_status == 'verified' and valid email.
        Rejects unverified or missing addresses and manual reviews.
        """
        if complaint.routing_verification_status == "manual_review":
            raise UnverifiedRecipientError(
                "Routing for this incident requires manual administrative review. "
                "Complaints cannot be dispatched until the responsible public authority is verified."
            )

        if not complaint.department_id:
            raise UnverifiedRecipientError("No department is assigned to this complaint.")

        dept = store.get_department_by_id(complaint.department_id)
        if not dept:
            raise UnverifiedRecipientError(
                f"Designated department '{complaint.department_id}' was not found in the verified authority ledger."
            )

        if dept.verification_status != "verified":
            raise UnverifiedRecipientError(
                f"Department '{dept.name}' is unverified ({dept.verification_status}). "
                "Dispatches are restricted to verified public departments only."
            )

        recipient_email = dept.official_email or dept.contact_email
        if not recipient_email or "@" not in recipient_email:
            raise UnverifiedRecipientError(
                f"Verified department '{dept.name}' does not have a valid official email address configured."
            )

        return dept

    # ------------------------------------------
    # MIME Message Assembly with Unicode Support
    # ------------------------------------------
    def prepare_email_mime(
        self,
        complaint: ComplaintRecord,
        department: Department,
        sender_email: Optional[str] = None
    ) -> Tuple[str, MIMEText]:
        """
        Creates an RFC 2822 MIME message strictly using citizen-approved subject and body.
        Correctly encodes English, Sinhala, and Tamil characters in UTF-8.
        Does not silently modify the complaint text.
        """
        recipient_email = department.official_email or department.contact_email or ""

        # Construct email message with UTF-8 encoding
        msg = MIMEText(complaint.body, "plain", "utf-8")
        msg["To"] = recipient_email
        msg["From"] = sender_email or "me"
        # Ensure subject is UTF-8 encoded Header
        msg["Subject"] = Header(complaint.subject, "utf-8")

        # Encode to URL-safe base64 for Gmail API
        raw_base64 = base64.urlsafe_b64encode(msg.as_bytes()).decode("utf-8")
        return raw_base64, msg

    # ------------------------------------------
    # Email Preview
    # ------------------------------------------
    def get_email_preview(self, complaint_id: str, user_id: str) -> EmailPreviewResponse:
        complaint = store.get_complaint(complaint_id, user_id=user_id)
        if not complaint:
            raise EmailServiceError("Complaint record not found", status_code=404)

        status = self.get_connection_status(user_id)
        dept = store.get_department_by_id(complaint.department_id) if complaint.department_id else None

        recipient_email = None
        if dept:
            recipient_email = dept.official_email or dept.contact_email

        blocking_reasons: List[str] = []

        if not status.connected:
            blocking_reasons.append("Gmail account is not connected.")

        if complaint.approval_status != ApprovalStatusEnum.APPROVED:
            if complaint.approval_status == ApprovalStatusEnum.SENT:
                blocking_reasons.append("This complaint has already been successfully sent.")
            else:
                blocking_reasons.append(f"Complaint is not approved (current status: {complaint.approval_status.value}).")

        if complaint.routing_verification_status == "manual_review":
            blocking_reasons.append("Routing requires manual administrative review before dispatch.")
        elif not dept:
            blocking_reasons.append("Responsible authority is not designated.")
        elif dept.verification_status != "verified":
            blocking_reasons.append(f"Department '{dept.name}' is unverified.")
        elif not recipient_email or "@" not in recipient_email:
            blocking_reasons.append(f"Department '{dept.name}' has no verified official email address.")

        can_send = (len(blocking_reasons) == 0)

        return EmailPreviewResponse(
            complaint_id=complaint.complaint_id,
            from_email=status.email,
            recipient_department=dept.name if dept else complaint.recipient_department,
            recipient_email=recipient_email,
            subject=complaint.subject,
            body=complaint.body,
            language=complaint.language,
            approval_status=complaint.approval_status.value,
            routing_verification_status=complaint.routing_verification_status,
            is_connected=status.connected,
            can_send=can_send,
            blocking_reasons=blocking_reasons,
            statutory_justification=dept.jurisdiction if dept else None
        )

    # ------------------------------------------
    # Send Complaint via Gmail API
    # ------------------------------------------
    def send_complaint_email(
        self,
        complaint_id: str,
        user_id: str,
        confirm_send: bool,
        idempotency_key: Optional[str] = None
    ) -> SendComplaintResponse:
        """
        Executes verified, authorized dispatch of a citizen-approved complaint via Gmail API.
        Enforces:
        - Rate limiting per citizen
        - Complaint ownership verification
        - Explicit citizen approval requirement
        - Explicit final confirmation parameter
        - Statutory department & recipient verification
        - Idempotency & duplicate submission prevention
        - Audit trail logging without secrets
        """
        if not confirm_send:
            raise EmailServiceError(
                "Explicit final confirmation is required to dispatch the complaint email.",
                status_code=400
            )

        # Rate limiting: max 5 emails per user per 60s
        if not store.check_rate_limit(user_id, max_requests=5, window_seconds=60):
            raise RateLimitExceededError()

        # Idempotency check
        if idempotency_key:
            existing = store.get_submission_by_idempotency_key(complaint_id, idempotency_key)
            if existing and existing.submission_status == "sent":
                dept = store.get_department_by_id(existing.department_id)
                dept_name = dept.name if dept else "Government Department"
                return SendComplaintResponse(
                    success=True,
                    complaint_id=complaint_id,
                    submission_id=existing.submission_id,
                    status="sent",
                    gmail_message_id=existing.gmail_message_id,
                    recipient_email=existing.recipient_email,
                    department_name=dept_name,
                    sent_at=existing.submission_timestamp,
                    message="Email sent successfully"
                )

        # Retrieve complaint and enforce ownership before credential/recipient checks
        complaint = store.get_complaint(complaint_id, user_id=user_id)
        if not complaint:
            raise EmailServiceError("Complaint record not found", status_code=404)

        if complaint.approval_status == ApprovalStatusEnum.SENT:
            raise DuplicateSubmissionError(
                "This complaint has already been successfully sent to the verified authority."
            )
        if complaint.approval_status == ApprovalStatusEnum.SENDING:
            raise DuplicateSubmissionError("This complaint is currently being processed for dispatch.")
        if complaint.approval_status != ApprovalStatusEnum.APPROVED:
            raise UnapprovedComplaintError(
                f"Complaint must be explicitly approved before sending (status: {complaint.approval_status.value})."
            )

        # Revalidate statutory recipient
        dept = self.validate_verified_recipient(complaint)
        recipient_email = dept.official_email or dept.contact_email or ""

        # Retrieve user credentials
        creds = self.get_user_credentials(user_id)

        # Atomically acquire send lock and transition complaint to 'sending'
        submission_id = f"sub_{uuid.uuid4().hex[:10]}"
        now = datetime.now().isoformat()
        sending_record = ComplaintSubmissionRecord(
            submission_id=submission_id,
            complaint_id=complaint_id,
            user_id=user_id,
            department_id=dept.id,
            recipient_email=recipient_email,
            submission_timestamp=now,
            submission_status="sending",
            idempotency_key=idempotency_key
        )
        lock_status, locked_complaint = store.acquire_complaint_send_lock(
            complaint_id=complaint_id,
            user_id=user_id,
            submission_record=sending_record,
        )
        if lock_status == "not_found":
            raise EmailServiceError("Complaint record not found", status_code=404)
        if lock_status == "already_sent":
            raise DuplicateSubmissionError(
                "This complaint has already been successfully sent to the verified authority."
            )
        if lock_status == "already_sending":
            raise DuplicateSubmissionError("This complaint is currently being processed for dispatch.")
        if lock_status == "not_approved" and locked_complaint is not None:
            raise UnapprovedComplaintError(
                f"Complaint must be explicitly approved before sending (status: {locked_complaint.approval_status.value})."
            )

        # Build MIME payload
        sender_email = None
        conn_status = self.get_connection_status(user_id)
        if conn_status.email:
            sender_email = conn_status.email

        raw_base64, _ = self.prepare_email_mime(complaint, dept, sender_email)

        # Execute send via Google Gmail API
        try:
            service = build("gmail", "v1", credentials=creds, cache_discovery=False)
            message_body = {"raw": raw_base64}
            sent_message = service.users().messages().send(userId="me", body=message_body).execute()
            gmail_msg_id = sent_message.get("id")

            # Record success
            success_record = ComplaintSubmissionRecord(
                submission_id=submission_id,
                complaint_id=complaint_id,
                user_id=user_id,
                department_id=dept.id,
                recipient_email=recipient_email,
                gmail_message_id=gmail_msg_id,
                submission_timestamp=datetime.now().isoformat(),
                submission_status="sent",
                idempotency_key=idempotency_key
            )
            store.save_submission(success_record)

            store.log_audit(
                action="complaint_email_sent",
                user_id=user_id,
                details={
                    "complaint_id": complaint_id,
                    "submission_id": submission_id,
                    "department_id": dept.id,
                    "recipient_email": recipient_email,
                    "gmail_message_id": gmail_msg_id,
                    "language": complaint.language,
                }
            )

            return SendComplaintResponse(
                success=True,
                complaint_id=complaint_id,
                submission_id=submission_id,
                status="sent",
                gmail_message_id=gmail_msg_id,
                recipient_email=recipient_email,
                department_name=dept.name,
                sent_at=success_record.submission_timestamp,
                message="Email sent successfully"
            )

        except HttpError as e:
            error_msg = f"Gmail API HTTP error ({e.resp.status}): {e.reason if hasattr(e, 'reason') else str(e)}"
            logger.error(f"Failed to send email via Gmail API: {error_msg}")
            failed_record = ComplaintSubmissionRecord(
                submission_id=submission_id,
                complaint_id=complaint_id,
                user_id=user_id,
                department_id=dept.id,
                recipient_email=recipient_email,
                submission_timestamp=datetime.now().isoformat(),
                submission_status="failed",
                error_details=error_msg,
                idempotency_key=idempotency_key
            )
            store.save_submission(failed_record)
            store.log_audit(
                action="complaint_email_failed",
                user_id=user_id,
                details={
                    "complaint_id": complaint_id,
                    "submission_id": submission_id,
                    "department_id": dept.id,
                    "error": error_msg,
                }
            )
            raise EmailServiceError(f"Email sending failed: {error_msg}", status_code=502)

        except (RefreshError, GoogleAuthError) as e:
            store.delete_user_token(user_id)
            error_msg = f"Gmail authorization error: {str(e)}"
            logger.error(error_msg)
            failed_record = ComplaintSubmissionRecord(
                submission_id=submission_id,
                complaint_id=complaint_id,
                user_id=user_id,
                department_id=dept.id,
                recipient_email=recipient_email,
                submission_timestamp=datetime.now().isoformat(),
                submission_status="failed",
                error_details=error_msg,
                idempotency_key=idempotency_key
            )
            store.save_submission(failed_record)
            raise GmailNotConnectedError(f"OAuth session expired: {str(e)}. Please reconnect your Gmail account.")

        except Exception as e:
            error_msg = f"Unexpected failure sending email: {str(e)}"
            logger.error(error_msg)
            failed_record = ComplaintSubmissionRecord(
                submission_id=submission_id,
                complaint_id=complaint_id,
                user_id=user_id,
                department_id=dept.id,
                recipient_email=recipient_email,
                submission_timestamp=datetime.now().isoformat(),
                submission_status="failed",
                error_details=error_msg,
                idempotency_key=idempotency_key
            )
            store.save_submission(failed_record)
            store.log_audit(
                action="complaint_email_failed",
                user_id=user_id,
                details={
                    "complaint_id": complaint_id,
                    "submission_id": submission_id,
                    "department_id": dept.id,
                    "error": str(e),
                }
            )
            raise EmailServiceError(f"Email sending failed: {error_msg}", status_code=500)


# Global singleton instance
email_service = EmailService()
