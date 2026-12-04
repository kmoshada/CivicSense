import os
import sys
import unittest
from datetime import datetime
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from main import app, validate_production_config
from app.database.paths import resolve_data_dir
from app.database.store import get_store_instance
from app.database.firestore_store import FirestoreIncidentStore
from app.models.schemas import (
    ApprovalStatusEnum,
    ComplaintLanguageEnum,
    ComplaintRecord,
    ComplaintSubmissionRecord,
)
from app.services.email_service import EmailService, GmailConfigError

client = TestClient(app)


def _make_complaint(status: ApprovalStatusEnum = ApprovalStatusEnum.APPROVED) -> ComplaintRecord:
    now = datetime.now().isoformat()
    return ComplaintRecord(
        complaint_id="cmp_srv_001",
        incident_id="inc_srv_001",
        user_id="firebase_uid_123",
        department_id="rda",
        language=ComplaintLanguageEnum.EN,
        subject="Serverless Test Subject",
        body="Serverless Test Body",
        original_ai_subject="Serverless Test Subject",
        original_ai_body="Serverless Test Body",
        recipient_department="Road Development Authority (RDA)",
        greeting="Dear Sir/Madam,",
        closing="Respectfully,",
        incident_summary="Road pothole",
        location_description="Route A2",
        requested_action="Repair",
        missing_information=[],
        disclaimer="AI generated",
        generation_timestamp=now,
        last_modified_timestamp=now,
        approval_status=status,
        routing_verification_status="verified",
        submission_history=[],
    )


class TestServerlessReadiness(unittest.TestCase):
    def test_resolve_data_dir_honors_env_override(self):
        with patch.dict(os.environ, {"DATA_DIR": "/app/data"}, clear=False):
            self.assertEqual(resolve_data_dir(), os.path.abspath("/app/data"))

    def test_production_requires_firestore_no_inmemory_fallback(self):
        with patch.dict(
            os.environ,
            {"ENVIRONMENT": "production", "USE_FIRESTORE": "false"},
            clear=False,
        ):
            with self.assertRaises(RuntimeError):
                get_store_instance()

    def test_production_requires_fernet_encryption_key(self):
        with patch.dict(
            os.environ,
            {"ENVIRONMENT": "production", "GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY": ""},
            clear=False,
        ):
            with self.assertRaises(RuntimeError):
                EmailService()

    def test_production_requires_https_redirect_uri(self):
        with patch.dict(
            os.environ,
            {
                "ENVIRONMENT": "production",
                "GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY": "test-production-secret-key",
                "GOOGLE_REDIRECT_URI": "",
            },
            clear=False,
        ):
            svc = EmailService()
            with self.assertRaises(GmailConfigError):
                _ = svc.redirect_uri

    def test_validate_production_config_fails_fast(self):
        with patch.dict(
            os.environ,
            {
                "ENVIRONMENT": "production",
                "GEMINI_API_KEY": "",
                "GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY": "",
                "USE_FIRESTORE": "false",
                "FIRESTORE_PROJECT_ID": "",
            },
            clear=False,
        ):
            with self.assertRaises(RuntimeError) as ctx:
                validate_production_config()
            self.assertIn("GEMINI_API_KEY", str(ctx.exception))
            self.assertIn("GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY", str(ctx.exception))

        with patch.dict(
            os.environ,
            {
                "ENVIRONMENT": "production",
                "GEMINI_API_KEY": "gem-test",
                "GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY": "fernet-test",
                "USE_FIRESTORE": "true",
            },
            clear=False,
        ):
            validate_production_config()

    @patch("google.cloud.firestore.Client")
    def test_firestore_skips_sample_incident_seeding_in_production(self, mock_firestore_cls):
        mock_client = MagicMock()
        mock_firestore_cls.return_value = mock_client

        collections = {}

        def _get_col(name):
            if name not in collections:
                col = MagicMock()
                col.limit.return_value.stream.return_value = []
                col.stream.return_value = []
                collections[name] = col
            return collections[name]

        mock_client.collection.side_effect = _get_col

        with patch.dict(os.environ, {"ENVIRONMENT": "production"}, clear=False):
            FirestoreIncidentStore(project_id="civicsense-prod")

        # Incidents collection should not receive sample_1/sample_2 writes in production
        if "incidents" in collections:
            collections["incidents"].document.assert_not_called()

    @patch("google.cloud.firestore.Client")
    def test_firestore_distributed_rate_limit_and_ttl(self, mock_firestore_cls):
        mock_client = MagicMock()
        mock_firestore_cls.return_value = mock_client

        saved_docs = {}
        mock_doc_ref = MagicMock()

        def _get_snap():
            snap = MagicMock()
            if "rl_user" in saved_docs:
                snap.exists = True
                snap.to_dict.return_value = saved_docs["rl_user"]
            else:
                snap.exists = False
            return snap

        def _set_doc(payload):
            saved_docs["rl_user"] = payload

        mock_doc_ref.get.side_effect = _get_snap
        mock_doc_ref.set.side_effect = _set_doc

        mock_col = MagicMock()
        mock_col.document.return_value = mock_doc_ref
        mock_col.limit.return_value.stream.return_value = []
        mock_client.collection.return_value = mock_col

        fs_store = FirestoreIncidentStore(project_id="civicsense-test")
        self.assertTrue(fs_store.check_rate_limit("rl_user", max_requests=2, window_seconds=60))
        self.assertIn("expire_at", saved_docs["rl_user"])
        self.assertTrue(fs_store.check_rate_limit("rl_user", max_requests=2, window_seconds=60))
        self.assertFalse(fs_store.check_rate_limit("rl_user", max_requests=2, window_seconds=60))

    @patch("google.cloud.firestore.Client")
    def test_firestore_atomic_send_lock_blocks_concurrent_send(self, mock_firestore_cls):
        mock_client = MagicMock()
        mock_firestore_cls.return_value = mock_client

        complaint_state = {"data": _make_complaint(ApprovalStatusEnum.APPROVED).model_dump()}

        complaint_ref = MagicMock()
        sub_ref = MagicMock()

        def _get_complaint_snap():
            snap = MagicMock()
            snap.exists = True
            snap.to_dict.return_value = complaint_state["data"]
            return snap

        def _set_complaint_data(data):
            complaint_state["data"] = data

        complaint_ref.get.side_effect = _get_complaint_snap
        complaint_ref.set.side_effect = _set_complaint_data

        complaints_col = MagicMock()
        complaints_col.document.return_value = complaint_ref
        submissions_col = MagicMock()
        submissions_col.document.return_value = sub_ref
        default_col = MagicMock()
        default_col.limit.return_value.stream.return_value = []

        def _col_router(name):
            if name == "complaints":
                return complaints_col
            if name == "submissions":
                return submissions_col
            return default_col

        mock_client.collection.side_effect = _col_router

        fs_store = FirestoreIncidentStore(project_id="civicsense-test")
        sub = ComplaintSubmissionRecord(
            submission_id="sub_lock_1",
            complaint_id="cmp_srv_001",
            user_id="firebase_uid_123",
            department_id="rda",
            recipient_email="info@rda.gov.lk",
            submission_timestamp=datetime.now().isoformat(),
            submission_status="sending",
        )

        status1, _ = fs_store.acquire_complaint_send_lock("cmp_srv_001", "firebase_uid_123", sub)
        self.assertEqual(status1, "locked")

        status2, _ = fs_store.acquire_complaint_send_lock("cmp_srv_001", "firebase_uid_123", sub)
        self.assertEqual(status2, "already_sending")

    def test_health_endpoint_uses_o1_counts(self):
        with patch("app.api.endpoints.store.get_incidents_count", return_value=42) as mock_count, patch(
            "app.api.endpoints.store.get_incidents", side_effect=AssertionError("Must not stream incidents in /health")
        ):
            res = client.get("/api/health")
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.json()["incidents_count"], 42)
            mock_count.assert_called_once()

    def test_firebase_bearer_token_enforcement(self):
        with patch.dict(os.environ, {"REQUIRE_FIREBASE_AUTH": "true"}, clear=False):
            res = client.get("/api/v1/complaints/cmp_any?user_id=spoofed_user")
            self.assertEqual(res.status_code, 401)

        with patch("app.api.auth.id_token.verify_firebase_token", return_value={"uid": "real_uid_1", "sub": "real_uid_1"}):
            res_mismatch = client.get(
                "/api/v1/complaints/cmp_any?user_id=other_user",
                headers={"Authorization": "Bearer valid.jwt.token"},
            )
            self.assertEqual(res_mismatch.status_code, 403)

            # Ensure citizen_default fallback does NOT cause 403 mismatch regression
            res_default = client.get(
                "/api/v1/complaints/cmp_any?user_id=citizen_default",
                headers={"Authorization": "Bearer valid.jwt.token"},
            )
            self.assertNotEqual(res_default.status_code, 403)

    def test_cloud_run_dockerfiles_and_configs(self):
        repo_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

        # Backend container check
        backend_df = os.path.join(repo_root, "backend", "Dockerfile")
        backend_di = os.path.join(repo_root, "backend", ".dockerignore")
        self.assertTrue(os.path.isfile(backend_df), "backend/Dockerfile must exist")
        self.assertTrue(os.path.isfile(backend_di), "backend/.dockerignore must exist")

        with open(backend_df, "r", encoding="utf-8") as f:
            b_content = f.read()
        self.assertIn("PORT=8080", b_content)
        self.assertIn("EXPOSE 8080", b_content)
        self.assertIn("civicsense", b_content)
        self.assertIn("DATA_DIR=/app/data", b_content)

        with open(backend_di, "r", encoding="utf-8") as f:
            bi_content = f.read()
        self.assertIn(".venv", bi_content)
        self.assertIn("__pycache__", bi_content)
        self.assertIn(".env", bi_content)

        # Frontend container check
        frontend_df = os.path.join(repo_root, "frontend", "Dockerfile")
        frontend_di = os.path.join(repo_root, "frontend", ".dockerignore")
        frontend_nginx = os.path.join(repo_root, "frontend", "nginx.conf.template")

        self.assertTrue(os.path.isfile(frontend_df), "frontend/Dockerfile must exist")
        self.assertTrue(os.path.isfile(frontend_di), "frontend/.dockerignore must exist")
        self.assertTrue(os.path.isfile(frontend_nginx), "frontend/nginx.conf.template must exist")

        with open(frontend_df, "r", encoding="utf-8") as f:
            f_content = f.read()
        self.assertIn("node:20-alpine", f_content)
        self.assertIn("nginx:1.27-alpine", f_content)
        self.assertIn("VITE_API_BASE_URL", f_content)
        self.assertIn("EXPOSE 8080", f_content)

        with open(frontend_di, "r", encoding="utf-8") as f:
            fi_content = f.read()
        self.assertIn("node_modules", fi_content)
        self.assertIn("dist", fi_content)
        self.assertIn(".env", fi_content)

        with open(frontend_nginx, "r", encoding="utf-8") as f:
            n_content = f.read()
        self.assertIn("listen ${PORT};", n_content)
        self.assertIn("try_files $uri $uri/ /index.html;", n_content)
        self.assertIn("/healthz", n_content)


if __name__ == "__main__":
    unittest.main()
