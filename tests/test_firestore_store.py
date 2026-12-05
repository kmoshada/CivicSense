import sys
import os
import unittest
from datetime import datetime
from unittest.mock import MagicMock, patch

# Ensure backend directory is in python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from app.models.schemas import (
    Department,
    IncidentReport,
    IncidentStatus,
    SeverityLevel,
    ComplaintRecord,
    ComplaintData,
    ComplaintLanguageEnum,
    ApprovalStatusEnum,
    ComplaintUpdateRequest,
    ComplaintSubmissionRecord,
)
from app.database.firestore_store import FirestoreIncidentStore
from app.database.store import InMemoryIncidentStore, get_store_instance


def create_sample_complaint(
    complaint_id: str = "cmp_test_123",
    user_id: str = "citizen_test_01",
    department_id: str = "rda",
    approval_status: ApprovalStatusEnum = ApprovalStatusEnum.APPROVED,
    subject: str = "Test Pothole on Route A2",
    body: str = "Formal complaint text for testing."
) -> ComplaintRecord:
    return ComplaintRecord(
        complaint_id=complaint_id,
        incident_id="inc_test_01",
        user_id=user_id,
        department_id=department_id,
        language=ComplaintLanguageEnum.EN,
        subject=subject,
        body=body,
        original_ai_subject=subject,
        original_ai_body=body,
        recipient_department="Road Development Authority (RDA)",
        greeting="Dear Director General,",
        closing="Yours respectfully,",
        incident_summary="Pothole hazard",
        location_description="Route A2, Bambalapitiya",
        requested_action="Immediate repair",
        missing_information=[],
        disclaimer="AI generated",
        generation_timestamp=datetime.now().isoformat(),
        last_modified_timestamp=datetime.now().isoformat(),
        approval_status=approval_status,
        routing_verification_status="verified"
    )


class TestFirestoreStore(unittest.TestCase):
    @patch("google.cloud.firestore.Client")
    def test_firestore_store_initialization(self, mock_firestore_cls):
        mock_client = MagicMock()
        mock_firestore_cls.return_value = mock_client

        # Mock collection streams returning empty (triggering seed check)
        mock_stream = MagicMock(return_value=[])
        mock_limit = MagicMock()
        mock_limit.stream.return_value = []
        mock_col = MagicMock()
        mock_col.limit.return_value = mock_limit
        mock_col.stream.return_value = []
        mock_client.collection.return_value = mock_col
        mock_batch = MagicMock()
        mock_client.batch.return_value = mock_batch

        store = FirestoreIncidentStore(project_id="test-civicsense-lk")
        self.assertEqual(store.project_id, "test-civicsense-lk")
        mock_firestore_cls.assert_called_with(project="test-civicsense-lk", database="(default)")

    @patch("google.cloud.firestore.Client")
    def test_firestore_seeds_missing_content_and_backfills_missing_fields(self, mock_firestore_cls):
        mock_client = MagicMock()
        mock_firestore_cls.return_value = mock_client
        collections = {}
        mock_client.collection.side_effect = lambda name: collections.setdefault(name, MagicMock())

        existing_ref = MagicMock()
        existing_ref.get.return_value.exists = True
        existing_ref.get.return_value.to_dict.return_value = {
            "title": "Keep database version",
            "items": [{"title": "Edited item"}],
        }
        missing_ref = MagicMock()
        missing_ref.get.return_value.exists = False
        site_content_col = collections.setdefault("site_content", MagicMock())
        site_content_col.document.side_effect = {
            "existing": existing_ref,
            "missing": missing_ref,
        }.get
        mock_batch = MagicMock()
        mock_client.batch.return_value = mock_batch
        seed_content = [
            {
                "key": "existing",
                "title": "Seed title must not overwrite",
                "items": [{"title": "Seed item must not overwrite", "description": "New field"}],
            },
            {"key": "missing", "title": "Add new content"},
        ]

        with patch.object(
            FirestoreIncidentStore,
            "_load_local_catalog_files",
            return_value=([], [], [], [], seed_content),
        ):
            FirestoreIncidentStore(project_id="test-civicsense-lk")

        self.assertEqual(mock_batch.set.call_count, 2)
        mock_batch.set.assert_any_call(
            missing_ref, {"title": "Add new content"}, merge=False
        )
        mock_batch.set.assert_any_call(
            existing_ref,
            {
                "title": "Keep database version",
                "items": [{"title": "Edited item", "description": "New field"}],
            },
            merge=True,
        )
        mock_batch.commit.assert_called_once()

    @patch("google.cloud.firestore.Client")
    def test_firestore_complaint_crud_operations(self, mock_firestore_cls):
        mock_client = MagicMock()
        mock_firestore_cls.return_value = mock_client

        mock_doc_ref = MagicMock()
        mock_doc_snapshot = MagicMock()
        mock_doc_snapshot.exists = True

        test_record = create_sample_complaint()
        mock_doc_snapshot.to_dict.return_value = test_record.model_dump()
        mock_doc_ref.get.return_value = mock_doc_snapshot

        mock_col = MagicMock()
        mock_col.document.return_value = mock_doc_ref
        mock_col.limit.return_value.stream.return_value = []
        mock_col.stream.return_value = []
        mock_client.collection.return_value = mock_col

        store = FirestoreIncidentStore(project_id="test-civicsense-lk")

        # Save complaint
        saved = store.save_complaint(test_record)
        self.assertEqual(saved.complaint_id, "cmp_test_123")
        mock_col.document.assert_called_with("cmp_test_123")
        mock_doc_ref.set.assert_called()

        # Retrieve complaint
        retrieved = store.get_complaint("cmp_test_123", user_id="citizen_test_01")
        self.assertIsNotNone(retrieved)
        self.assertEqual(retrieved.subject, "Test Pothole on Route A2")

        # Unauthorized access check
        with self.assertRaises(PermissionError):
            store.get_complaint("cmp_test_123", user_id="unauthorized_citizen")

    @patch("google.cloud.firestore.Client")
    def test_firestore_submission_record(self, mock_firestore_cls):
        mock_client = MagicMock()
        mock_firestore_cls.return_value = mock_client

        mock_doc_ref = MagicMock()
        mock_doc_snapshot = MagicMock()
        mock_doc_snapshot.exists = True

        parent_complaint = create_sample_complaint(
            complaint_id="cmp_parent_01",
            user_id="citizen_sub_01",
            department_id="nwsdb",
            subject="Water Main Leak"
        )
        mock_doc_snapshot.to_dict.return_value = parent_complaint.model_dump()
        mock_doc_ref.get.return_value = mock_doc_snapshot

        mock_col = MagicMock()
        mock_col.document.return_value = mock_doc_ref
        mock_col.limit.return_value.stream.return_value = []
        mock_col.stream.return_value = []
        mock_client.collection.return_value = mock_col

        store = FirestoreIncidentStore(project_id="test-civicsense-lk")

        sub_record = ComplaintSubmissionRecord(
            submission_id="sub_test_99",
            complaint_id="cmp_parent_01",
            user_id="citizen_sub_01",
            department_id="nwsdb",
            recipient_email="info@waterboard.lk",
            gmail_message_id="msg_gmail_999",
            submission_timestamp="2026-12-03T00:00:00",
            submission_status="sent",
            idempotency_key="idemp_key_111"
        )

        saved_sub = store.save_submission(sub_record)
        self.assertEqual(saved_sub.submission_id, "sub_test_99")
        self.assertEqual(saved_sub.submission_status, "sent")

    @patch("google.cloud.firestore.Client")
    def test_firestore_token_encryption_storage(self, mock_firestore_cls):
        mock_client = MagicMock()
        mock_firestore_cls.return_value = mock_client

        mock_doc_ref = MagicMock()
        mock_doc_snapshot = MagicMock()
        mock_doc_snapshot.exists = True
        mock_doc_snapshot.to_dict.return_value = {
            "user_id": "citizen_token_user",
            "encrypted_token": "gAAAAABn...fernet...token..."
        }
        mock_doc_ref.get.return_value = mock_doc_snapshot

        mock_col = MagicMock()
        mock_col.document.return_value = mock_doc_ref
        mock_col.limit.return_value.stream.return_value = []
        mock_col.stream.return_value = []
        mock_client.collection.return_value = mock_col

        store = FirestoreIncidentStore(project_id="test-civicsense-lk")

        # Save token
        store.save_user_token("citizen_token_user", "gAAAAABn...fernet...token...")
        mock_col.document.assert_called_with("citizen_token_user")

        # Get token
        token = store.get_user_token("citizen_token_user")
        self.assertEqual(token, "gAAAAABn...fernet...token...")

        # Delete token
        deleted = store.delete_user_token("citizen_token_user")
        self.assertTrue(deleted)

    def test_store_factory_fallback(self):
        # When USE_FIRESTORE is not set, factory returns InMemoryIncidentStore
        with patch.dict(os.environ, {"USE_FIRESTORE": "false"}, clear=False):
            s = get_store_instance()
            self.assertIsInstance(s, InMemoryIncidentStore)


if __name__ == "__main__":
    unittest.main()
