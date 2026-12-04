import os
import json
import logging
import uuid
import time
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Dict, Any, Tuple

from app.database.paths import is_production_env, is_truthy_env, resolve_data_dir
from app.models.schemas import (
    Department,
    IncidentReport,
    IncidentStatus,
    SeverityLevel,
    ComplaintRecord,
    ApprovalStatusEnum,
    ComplaintUpdateRequest,
    ComplaintSubmissionRecord,
)

logger = logging.getLogger(__name__)

DATA_DIR = resolve_data_dir()


class FirestoreIncidentStore:
    """
    Cloud Firestore persistent store implementation for CivicSense.
    Provides identical public interface to InMemory IncidentStore with
    transactional concurrency control, bounded queries, and TTL metadata
    for stateless Google Cloud Run deployments.
    """

    def __init__(self, project_id: Optional[str] = None, database_id: Optional[str] = None):
        try:
            from google.cloud import firestore
        except ImportError:
            raise ImportError(
                "google-cloud-firestore is required for FirestoreIncidentStore. "
                "Install it with 'uv add google-cloud-firestore'."
            )

        self._firestore = firestore
        self.project_id = (
            project_id
            or os.getenv("FIRESTORE_PROJECT_ID")
            or os.getenv("GOOGLE_CLOUD_PROJECT")
            or os.getenv("FIREBASE_PROJECT_ID")
            or os.getenv("VITE_FIREBASE_PROJECT_ID")
        )
        self.database_id = database_id or os.getenv("FIRESTORE_DATABASE_ID", "(default)")

        # Read-only static catalog cache per instance (populated from bundled JSON / Firestore)
        self.cached_departments: Dict[str, Department] = {}
        self.cached_routing_rules: List[Dict[str, Any]] = []

        # Initialize Firestore Client
        if self.project_id:
            logger.info(f"Initializing Firestore client for project: {self.project_id}")
            self.db = firestore.Client(project=self.project_id, database=self.database_id)
        else:
            logger.info("Initializing Firestore client with default environment credentials")
            self.db = firestore.Client(database=self.database_id)

        # Seed static catalogs (and dev sample incidents only outside production)
        self._ensure_seed_data()

    # ----------------------------------------------------
    # Transaction Helpers
    # ----------------------------------------------------
    @staticmethod
    def _is_real_transaction(tx: Any) -> bool:
        return isinstance(getattr(tx, "_max_attempts", None), int)

    def _run_transaction(self, fn):
        tx = self.db.transaction()
        if self._is_real_transaction(tx):
            return self._firestore.transactional(fn)(tx)
        return fn(tx)

    def _tx_get(self, tx: Any, doc_ref: Any):
        if self._is_real_transaction(tx):
            return doc_ref.get(transaction=tx)
        return doc_ref.get()

    def _tx_set(self, tx: Any, doc_ref: Any, data: Dict[str, Any]) -> None:
        if self._is_real_transaction(tx):
            tx.set(doc_ref, data)
        else:
            doc_ref.set(data)

    def _tx_delete(self, tx: Any, doc_ref: Any) -> None:
        if self._is_real_transaction(tx):
            tx.delete(doc_ref)
        else:
            doc_ref.delete()

    # ----------------------------------------------------
    # Collections References
    # ----------------------------------------------------
    @property
    def depts_col(self):
        return self.db.collection("departments")

    @property
    def rules_col(self):
        return self.db.collection("routing_rules")

    @property
    def incidents_col(self):
        return self.db.collection("incidents")

    @property
    def complaints_col(self):
        return self.db.collection("complaints")

    @property
    def submissions_col(self):
        return self.db.collection("complaint_submissions")

    @property
    def tokens_col(self):
        return self.db.collection("user_tokens")

    @property
    def oauth_states_col(self):
        return self.db.collection("oauth_states")

    @property
    def rate_limits_col(self):
        return self.db.collection("rate_limits")

    @property
    def audit_col(self):
        return self.db.collection("audit_logs")

    # ----------------------------------------------------
    # Seeding & Cache Loading
    # ----------------------------------------------------
    def _load_local_catalog_files(self) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
        data_dir = resolve_data_dir()
        dept_file = os.path.join(data_dir, "departments.json")
        rules_file = os.path.join(data_dir, "routing_rules.json")

        depts_data: List[Dict[str, Any]] = []
        rules_list: List[Dict[str, Any]] = []

        if os.path.exists(dept_file):
            with open(dept_file, "r", encoding="utf-8") as f:
                depts_data = json.load(f)

        if os.path.exists(rules_file):
            with open(rules_file, "r", encoding="utf-8") as f:
                rules_data = json.load(f)
                rules_list = rules_data if isinstance(rules_data, list) else rules_data.get("rules", [])

        return depts_data, rules_list

    def _ensure_seed_data(self):
        """Loads static JSON seed data into Firestore if collections are empty."""
        try:
            local_depts, local_rules = self._load_local_catalog_files()
        except Exception as e:
            logger.warning(f"Failed to read local seed files: {e}")
            local_depts, local_rules = [], []

        # 1. Departments
        try:
            dept_docs = list(self.depts_col.limit(1).stream())
            if not dept_docs and local_depts:
                logger.info("Seeding Firestore 'departments' collection from departments.json...")
                batch = self.db.batch()
                for d in local_depts:
                    doc_ref = self.depts_col.document(d["id"])
                    batch.set(doc_ref, d)
                    self.cached_departments[d["id"]] = Department(**d)
                batch.commit()
            elif local_depts:
                # Prefer bundled authoritative ledger in cache to avoid cold-start full scans
                for d in local_depts:
                    self.cached_departments[d["id"]] = Department(**d)
            else:
                for doc in self.depts_col.limit(200).stream():
                    d_data = doc.to_dict()
                    self.cached_departments[d_data["id"]] = Department(**d_data)
        except Exception as e:
            logger.warning(f"Failed to check/seed Firestore departments: {e}. Fallback to local file.")
            for d in local_depts:
                self.cached_departments[d["id"]] = Department(**d)

        # 2. Routing Rules
        try:
            rule_docs = list(self.rules_col.limit(1).stream())
            if not rule_docs and local_rules:
                logger.info("Seeding Firestore 'routing_rules' collection from routing_rules.json...")
                batch = self.db.batch()
                for r in local_rules:
                    rule_id = r.get("id") or f"rule_{uuid.uuid4().hex[:8]}"
                    r["id"] = rule_id
                    doc_ref = self.rules_col.document(rule_id)
                    batch.set(doc_ref, r)
                batch.commit()
                self.cached_routing_rules = local_rules
            elif local_rules:
                self.cached_routing_rules = local_rules
            else:
                self.cached_routing_rules = [doc.to_dict() for doc in self.rules_col.limit(500).stream()]
        except Exception as e:
            logger.warning(f"Failed to check/seed Firestore routing rules: {e}. Fallback to local file.")
            self.cached_routing_rules = local_rules

        # 3. Sample Incidents (strictly disabled in production)
        if not is_production_env() and is_truthy_env("SEED_SAMPLE_DATA", default=True):
            try:
                inc_docs = list(self.incidents_col.limit(1).stream())
                if not inc_docs:
                    logger.info("Seeding sample verified incidents into Firestore...")
                    sample_1 = IncidentReport(
                        id=str(uuid.uuid4()),
                        reference_id="CS-LK-89421",
                        title="Severe Asphalt Pothole on Route A2",
                        category="Roads & Highways",
                        description="Deep multi-layer asphalt failure in lane 2 near Bambalapitiya junction. High accident risk for two-wheelers.",
                        location="Galle Road (Route A2), Bambalapitiya, Colombo 04",
                        coordinates="6.8912° N, 79.8562° E",
                        severity=SeverityLevel.HIGH,
                        status=IncidentStatus.ROUTED,
                        is_private_property=False,
                        target_authority_id="rda",
                        target_authority_name="Road Development Authority (RDA)",
                        target_authority_email="info@rda.gov.lk",
                        citizen_name="Malik Perera",
                        citizen_phone="+94 77 234 5678",
                        citizen_email="malik.p@example.lk",
                        statutory_justification="Class A National Highway (A2) under RDA Act No. 73 of 1981.",
                        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                        updated_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                    )
                    sample_2 = IncidentReport(
                        id=str(uuid.uuid4()),
                        reference_id="CS-LK-89422",
                        title="Internal Domestic PVC Line Burst",
                        category="Water & Sanitation",
                        description="Ruptured PVC pipe in residential front garden, downstream of customer water meter assembly.",
                        location="No. 42/3, Temple Road, Mount Lavinia",
                        coordinates="6.8344° N, 79.8655° E",
                        severity=SeverityLevel.MODERATE,
                        status=IncidentStatus.PRIVATE_CASE,
                        is_private_property=True,
                        target_authority_id="private_case",
                        target_authority_name="Private Domestic Repair (Not NWSDB)",
                        target_authority_email="N/A",
                        citizen_name="Sunil De Silva",
                        citizen_phone="+94 71 888 9999",
                        citizen_email="sunil.ds@example.lk",
                        statutory_justification="Post-meter private residential asset. Municipal dispatch rejected under NWSDB By-Laws.",
                        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                        updated_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                    )
                    self.add_incident(sample_1)
                    self.add_incident(sample_2)
            except Exception as e:
                logger.warning(f"Could not verify sample incidents in Firestore: {e}")

    # ----------------------------------------------------
    # Department & Rules Access
    # ----------------------------------------------------
    @property
    def departments(self) -> Dict[str, Department]:
        return self.cached_departments

    @property
    def routing_rules(self) -> List[Dict[str, Any]]:
        return self.cached_routing_rules

    def get_departments(self) -> List[Department]:
        if self.cached_departments:
            return list(self.cached_departments.values())
        depts = []
        for doc in self.depts_col.limit(200).stream():
            d = Department(**doc.to_dict())
            self.cached_departments[d.id] = d
            depts.append(d)
        return depts

    def get_departments_count(self) -> int:
        if self.cached_departments:
            return len(self.cached_departments)
        try:
            agg = self.depts_col.count().get()
            if agg and agg[0]:
                return int(agg[0][0].value)
        except Exception:
            pass
        return 0

    def get_department_by_id(self, dept_id: str) -> Optional[Department]:
        if dept_id in self.cached_departments:
            return self.cached_departments[dept_id]
        doc = self.depts_col.document(dept_id).get()
        if doc.exists:
            d = Department(**doc.to_dict())
            self.cached_departments[dept_id] = d
            return d
        return None

    # ----------------------------------------------------
    # Incident Ledger
    # ----------------------------------------------------
    def get_incidents(
        self,
        limit: int = 100,
        department_id: Optional[str] = None,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[IncidentReport]:
        query = self.incidents_col
        if department_id:
            query = query.where("target_authority_id", "==", department_id.strip())
        if status:
            query = query.where("status", "==", status.strip())
        if severity:
            query = query.where("severity", "==", severity.strip())
        try:
            query = query.order_by("created_at", direction=self._firestore.Query.DESCENDING)
        except Exception:
            pass
        if limit > 0 and not search:
            query = query.limit(limit)
        incidents = [IncidentReport(**doc.to_dict()) for doc in query.stream()]
        if search:
            s = search.strip().lower()
            incidents = [
                i for i in incidents
                if s in i.title.lower()
                or s in i.reference_id.lower()
                or s in i.location.lower()
                or (i.target_authority_name and s in i.target_authority_name.lower())
                or (i.description and s in i.description.lower())
            ]
            if limit > 0:
                incidents = incidents[:limit]
        incidents.sort(key=lambda x: x.created_at, reverse=True)
        return incidents


    def get_incidents_count(self) -> int:
        try:
            agg = self.incidents_col.count().get()
            if agg and agg[0]:
                val = getattr(agg[0][0], "value", None)
                if isinstance(val, int):
                    return val
        except Exception as e:
            logger.warning(f"Failed to run Firestore incidents count aggregation: {e}")
        return 0

    def get_incident_by_id(self, incident_id: str) -> Optional[IncidentReport]:
        doc = self.incidents_col.document(incident_id).get()
        if doc.exists:
            return IncidentReport(**doc.to_dict())
        docs = list(self.incidents_col.where("reference_id", "==", incident_id).limit(1).stream())
        if docs:
            return IncidentReport(**docs[0].to_dict())
        return None

    def add_incident(self, incident: IncidentReport) -> IncidentReport:
        self.incidents_col.document(incident.id).set(incident.model_dump())
        return incident

    def update_incident_status(self, incident_id: str, new_status: IncidentStatus) -> Optional[IncidentReport]:
        inc = self.get_incident_by_id(incident_id)
        if not inc:
            return None
        doc_ref = self.incidents_col.document(inc.id)

        def _update(tx):
            snap = self._tx_get(tx, doc_ref)
            if not snap.exists:
                return None
            current = IncidentReport(**snap.to_dict())
            current.status = new_status
            current.updated_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            self._tx_set(tx, doc_ref, current.model_dump())
            return current

        return self._run_transaction(_update)

    # ----------------------------------------------------
    # Complaints (Phase 4 - Transactional)
    # ----------------------------------------------------
    def save_complaint(self, record: ComplaintRecord) -> ComplaintRecord:
        data = record.model_dump()
        self.complaints_col.document(record.complaint_id).set(data)
        return record

    def get_complaint(self, complaint_id: str, user_id: Optional[str] = None) -> Optional[ComplaintRecord]:
        doc = self.complaints_col.document(complaint_id).get()
        if not doc.exists:
            return None
        record = ComplaintRecord(**doc.to_dict())
        if user_id and record.user_id != user_id:
            raise PermissionError(f"User '{user_id}' is not authorized to access complaint '{complaint_id}'")
        return record

    def update_complaint(self, complaint_id: str, update_data: ComplaintUpdateRequest) -> Optional[ComplaintRecord]:
        doc_ref = self.complaints_col.document(complaint_id)

        def _update(tx):
            snap = self._tx_get(tx, doc_ref)
            if not snap.exists:
                return None
            record = ComplaintRecord(**snap.to_dict())
            if record.user_id != update_data.user_id:
                raise PermissionError(
                    f"User '{update_data.user_id}' is not authorized to modify complaint '{complaint_id}'"
                )
            if update_data.subject is not None:
                record.subject = update_data.subject
            if update_data.body is not None:
                record.body = update_data.body
            if update_data.approval_status is not None:
                record.approval_status = update_data.approval_status
            else:
                record.approval_status = ApprovalStatusEnum.EDITED
            record.last_modified_timestamp = datetime.now().isoformat()
            self._tx_set(tx, doc_ref, record.model_dump())
            return record

        return self._run_transaction(_update)

    def approve_complaint(self, complaint_id: str, user_id: str) -> Optional[ComplaintRecord]:
        doc_ref = self.complaints_col.document(complaint_id)

        def _approve(tx):
            snap = self._tx_get(tx, doc_ref)
            if not snap.exists:
                return None
            record = ComplaintRecord(**snap.to_dict())
            if record.user_id != user_id:
                raise PermissionError(f"User '{user_id}' is not authorized to approve complaint '{complaint_id}'")
            record.approval_status = ApprovalStatusEnum.APPROVED
            record.last_modified_timestamp = datetime.now().isoformat()
            self._tx_set(tx, doc_ref, record.model_dump())
            return record

        return self._run_transaction(_approve)

    def get_all_complaints(self, user_id: Optional[str] = None, limit: int = 100) -> List[ComplaintRecord]:
        query = self.complaints_col.where("user_id", "==", user_id) if user_id else self.complaints_col
        if limit > 0:
            query = query.limit(limit)
        complaints = [ComplaintRecord(**doc.to_dict()) for doc in query.stream()]
        complaints.sort(key=lambda x: x.last_modified_timestamp or x.generation_timestamp or "", reverse=True)
        return complaints

    # ----------------------------------------------------
    # Complaint Submissions & Atomic Locking (Phase 5)
    # ----------------------------------------------------
    def _apply_submission_to_complaint(
        self, complaint: ComplaintRecord, record: ComplaintSubmissionRecord
    ) -> ComplaintRecord:
        hist_idx = None
        for i, s in enumerate(complaint.submission_history):
            if s.submission_id == record.submission_id:
                hist_idx = i
                break
        if hist_idx is not None:
            complaint.submission_history[hist_idx] = record
        else:
            complaint.submission_history.append(record)

        if record.submission_status == "sent":
            complaint.approval_status = ApprovalStatusEnum.SENT
            complaint.gmail_message_id = record.gmail_message_id
            complaint.recipient_email = record.recipient_email
        elif record.submission_status == "failed":
            complaint.approval_status = ApprovalStatusEnum.FAILED
        elif record.submission_status == "sending":
            complaint.approval_status = ApprovalStatusEnum.SENDING
        complaint.last_modified_timestamp = datetime.now().isoformat()
        return complaint

    def acquire_complaint_send_lock(
        self,
        complaint_id: str,
        user_id: str,
        submission_record: ComplaintSubmissionRecord,
    ) -> Tuple[str, Optional[ComplaintRecord]]:
        """
        Atomically verifies complaint ownership/approval status and transitions it
        to 'sending' inside a Firestore transaction so concurrent Cloud Run instances
        cannot trigger duplicate dispatches.
        """
        complaint_ref = self.complaints_col.document(complaint_id)
        sub_ref = self.submissions_col.document(submission_record.submission_id)

        def _lock(tx):
            snap = self._tx_get(tx, complaint_ref)
            if not snap.exists:
                return ("not_found", None)
            complaint = ComplaintRecord(**snap.to_dict())
            if complaint.user_id != user_id:
                raise PermissionError(
                    f"User '{user_id}' is not authorized to send complaint '{complaint_id}'"
                )
            if complaint.approval_status == ApprovalStatusEnum.SENT:
                return ("already_sent", complaint)
            if complaint.approval_status == ApprovalStatusEnum.SENDING:
                return ("already_sending", complaint)
            if complaint.approval_status != ApprovalStatusEnum.APPROVED:
                return ("not_approved", complaint)

            updated_complaint = self._apply_submission_to_complaint(complaint, submission_record)
            self._tx_set(tx, sub_ref, submission_record.model_dump())
            self._tx_set(tx, complaint_ref, updated_complaint.model_dump())
            return ("locked", updated_complaint)

        return self._run_transaction(_lock)

    def save_submission(self, record: ComplaintSubmissionRecord) -> ComplaintSubmissionRecord:
        sub_ref = self.submissions_col.document(record.submission_id)
        complaint_ref = self.complaints_col.document(record.complaint_id)

        def _save(tx):
            snap = self._tx_get(tx, complaint_ref)
            self._tx_set(tx, sub_ref, record.model_dump())
            if snap.exists:
                complaint = ComplaintRecord(**snap.to_dict())
                updated_complaint = self._apply_submission_to_complaint(complaint, record)
                self._tx_set(tx, complaint_ref, updated_complaint.model_dump())
            return record

        return self._run_transaction(_save)

    def get_submissions(self, complaint_id: str, user_id: Optional[str] = None) -> List[ComplaintSubmissionRecord]:
        complaint = self.get_complaint(complaint_id)
        if complaint and user_id and complaint.user_id != user_id:
            raise PermissionError(
                f"User '{user_id}' is not authorized to access submissions for complaint '{complaint_id}'"
            )

        docs = self.submissions_col.where("complaint_id", "==", complaint_id).limit(100).stream()
        subs = [ComplaintSubmissionRecord(**doc.to_dict()) for doc in docs]
        subs.sort(key=lambda x: x.submission_timestamp)
        return subs

    def get_all_submissions(self, user_id: Optional[str] = None, limit: int = 100) -> List[ComplaintSubmissionRecord]:
        query = self.submissions_col.where("user_id", "==", user_id) if user_id else self.submissions_col
        if limit > 0:
            query = query.limit(limit)
        subs = [ComplaintSubmissionRecord(**doc.to_dict()) for doc in query.stream()]
        subs.sort(key=lambda x: x.submission_timestamp, reverse=True)
        return subs

    def get_submission_by_idempotency_key(
        self, complaint_id: str, idempotency_key: str
    ) -> Optional[ComplaintSubmissionRecord]:
        docs = list(
            self.submissions_col.where("complaint_id", "==", complaint_id)
            .where("idempotency_key", "==", idempotency_key)
            .limit(10)
            .stream()
        )
        if not docs:
            return None
        subs = [ComplaintSubmissionRecord(**d.to_dict()) for d in docs]
        subs.sort(key=lambda x: x.submission_timestamp, reverse=True)
        return subs[0]

    # ----------------------------------------------------
    # User OAuth Tokens (Fernet Encrypted at Rest)
    # ----------------------------------------------------
    def save_user_token(self, user_id: str, encrypted_token: str) -> None:
        self.tokens_col.document(user_id).set(
            {
                "user_id": user_id,
                "encrypted_token": encrypted_token,
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
        )

    def get_user_token(self, user_id: str) -> Optional[str]:
        doc = self.tokens_col.document(user_id).get()
        if doc.exists:
            return doc.to_dict().get("encrypted_token")
        return None

    def delete_user_token(self, user_id: str) -> bool:
        doc_ref = self.tokens_col.document(user_id)
        if doc_ref.get().exists:
            doc_ref.delete()
            return True
        return False

    # ----------------------------------------------------
    # OAuth CSRF State Validation (Transactional + TTL)
    # ----------------------------------------------------
    def save_oauth_state(self, state: str, data: Dict[str, Any], ttl_seconds: int = 900) -> None:
        payload = dict(data)
        payload["created_at_time"] = time.time()
        payload["expire_at"] = datetime.now(timezone.utc) + timedelta(seconds=ttl_seconds)
        self.oauth_states_col.document(state).set(payload)

    def validate_and_consume_oauth_state(self, state: str, max_age_seconds: int = 900) -> Optional[Dict[str, Any]]:
        doc_ref = self.oauth_states_col.document(state)

        def _consume(tx):
            snap = self._tx_get(tx, doc_ref)
            if not snap.exists:
                return None
            data = snap.to_dict()
            self._tx_delete(tx, doc_ref)
            created_at = data.get("created_at_time", 0) if isinstance(data, dict) else 0
            if (time.time() - created_at) > max_age_seconds:
                return None
            return data

        return self._run_transaction(_consume)

    # ----------------------------------------------------
    # Distributed Rate Limiting (Firestore Transaction + TTL)
    # ----------------------------------------------------
    def check_rate_limit(self, user_id: str, max_requests: int = 10, window_seconds: int = 60) -> bool:
        doc_ref = self.rate_limits_col.document(user_id)

        def _check(tx):
            now = time.time()
            snap = self._tx_get(tx, doc_ref)
            timestamps: List[float] = []
            if snap.exists:
                raw = snap.to_dict()
                if isinstance(raw, dict):
                    raw_ts = raw.get("timestamps", [])
                    if isinstance(raw_ts, list):
                        timestamps = [float(t) for t in raw_ts if isinstance(t, (int, float)) and (now - float(t)) < window_seconds]

            if len(timestamps) >= max_requests:
                return False

            timestamps.append(now)
            self._tx_set(
                tx,
                doc_ref,
                {
                    "user_id": user_id,
                    "timestamps": timestamps,
                    "expire_at": datetime.now(timezone.utc) + timedelta(seconds=window_seconds),
                },
            )
            return True

        return self._run_transaction(_check)

    def log_audit(self, action: str, user_id: str, details: Dict[str, Any]) -> None:
        sanitized = {}
        for k, v in details.items():
            if any(term in k.lower() for term in ["token", "secret", "password", "key", "credential"]):
                sanitized[k] = "[REDACTED]"
            else:
                sanitized[k] = v

        entry_id = f"aud_{uuid.uuid4().hex[:10]}"
        entry = {
            "id": entry_id,
            "action": action,
            "user_id": user_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "details": sanitized,
        }
        try:
            self.audit_col.document(entry_id).set(entry)
        except Exception as e:
            logger.error(f"Failed to persist audit log to Firestore: {e}")
