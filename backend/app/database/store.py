import os
import json
import uuid
import time
from datetime import datetime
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
    Jurisdiction,
    EmergencyService,
    AuditLog,
)

DATA_DIR = resolve_data_dir()


class IncidentStore:
    def __init__(self):
        self.departments: Dict[str, Department] = {}
        self.routing_rules: List[Dict[str, Any]] = []
        self.jurisdictions: Dict[str, Jurisdiction] = {}
        self.emergency_services: Dict[str, EmergencyService] = {}
        self.admin_profiles: Dict[str, Dict[str, Any]] = {}
        self.incidents: List[IncidentReport] = []
        self.complaints: Dict[str, ComplaintRecord] = {}
        self.submissions: Dict[str, List[ComplaintSubmissionRecord]] = {}
        self.user_tokens: Dict[str, str] = {}
        self.oauth_states: Dict[str, Dict[str, Any]] = {}
        self.rate_limits: Dict[str, List[float]] = {}
        self.audit_logs: List[Dict[str, Any]] = []
        self._load_seed_data()

    def _load_seed_data(self):
        dept_file = os.path.join(DATA_DIR, "departments.json")
        rules_file = os.path.join(DATA_DIR, "routing_rules.json")
        jur_file = os.path.join(DATA_DIR, "jurisdictions.json")
        emg_file = os.path.join(DATA_DIR, "emergency_services.json")

        if os.path.exists(dept_file):
            try:
                with open(dept_file, "r", encoding="utf-8") as f:
                    depts_data = json.load(f)
                    for d in depts_data:
                        self.departments[d["id"]] = Department(**d)
            except Exception as e:
                print(f"[Store] Error loading departments: {e}")

        if os.path.exists(rules_file):
            try:
                with open(rules_file, "r", encoding="utf-8") as f:
                    rules_data = json.load(f)
                    if isinstance(rules_data, list):
                        self.routing_rules = rules_data
                    elif isinstance(rules_data, dict):
                        self.routing_rules = rules_data.get("rules", [])
            except Exception as e:
                print(f"[Store] Error loading routing rules: {e}")

        if os.path.exists(jur_file):
            try:
                with open(jur_file, "r", encoding="utf-8") as f:
                    jur_data = json.load(f)
                    for j in jur_data:
                        self.jurisdictions[j["id"]] = Jurisdiction(**j)
            except Exception as e:
                print(f"[Store] Error loading jurisdictions: {e}")

        if os.path.exists(emg_file):
            try:
                with open(emg_file, "r", encoding="utf-8") as f:
                    emg_data = json.load(f)
                    for e in emg_data:
                        self.emergency_services[e["id"]] = EmergencyService(**e)
            except Exception as e:
                print(f"[Store] Error loading emergency services: {e}")

        # Default admin/officer accounts bootstrap
        self.admin_profiles = {
            "admin@civicsense.gov.lk": {
                "id": "admin_platform_01",
                "name": "CivicSense Platform Administrator",
                "email": "admin@civicsense.gov.lk",
                "role": "platform_admin",
                "department_id": None,
                "department_name": "Ministry of Public Administration & Provincial Councils",
                "password": "admin",
            },
            "rda.officer@rda.gov.lk": {
                "id": "officer_rda_01",
                "name": "Eng. Sunil Wickramasinghe",
                "email": "rda.officer@rda.gov.lk",
                "role": "officer",
                "department_id": "rda",
                "department_name": "Road Development Authority (RDA)",
                "password": "rda",
            },
            "cmc.officer@cmc.gov.lk": {
                "id": "officer_cmc_01",
                "name": "Anura Senanayake (Chief Engineer)",
                "email": "cmc.officer@cmc.gov.lk",
                "role": "officer",
                "department_id": "cmc",
                "department_name": "Colombo Municipal Council (CMC)",
                "password": "cmc",
            },
            "nwsdb.officer@waterboard.lk": {
                "id": "officer_nwsdb_01",
                "name": "Priyantha Jayasuriya (Drainage OIC)",
                "email": "nwsdb.officer@waterboard.lk",
                "role": "officer",
                "department_id": "nwsdb",
                "department_name": "National Water Supply & Drainage Board (NWSDB)",
                "password": "nwsdb",
            },
            "ceb.officer@ceb.lk": {
                "id": "officer_ceb_01",
                "name": "Kanchana Perera (Grid Control)",
                "email": "ceb.officer@ceb.lk",
                "role": "officer",
                "department_id": "ceb",
                "department_name": "Ceylon Electricity Board (CEB)",
                "password": "ceb",
            },
            "triage.lead@civicsense.gov.lk": {
                "id": "officer_triage_01",
                "name": "Dr. Nimal Fernando (National Triage Director)",
                "email": "triage.lead@civicsense.gov.lk",
                "role": "triage_lead",
                "department_id": None,
                "department_name": "National Public Incident Triage Centre",
                "password": "triage",
            },
        }

    def _persist_jurisdictions(self):
        jur_file = os.path.join(DATA_DIR, "jurisdictions.json")
        try:
            with open(jur_file, "w", encoding="utf-8") as f:
                json.dump([j.model_dump() for j in self.jurisdictions.values()], f, indent=2, ensure_ascii=False)
        except Exception as e:
            print(f"[Store] Error persisting jurisdictions: {e}")

    def _persist_emergency_services(self):
        emg_file = os.path.join(DATA_DIR, "emergency_services.json")
        try:
            with open(emg_file, "w", encoding="utf-8") as f:
                json.dump([e.model_dump() for e in self.emergency_services.values()], f, indent=2, ensure_ascii=False)
        except Exception as e:
            print(f"[Store] Error persisting emergency services: {e}")

    def _persist_departments(self):
        dept_file = os.path.join(DATA_DIR, "departments.json")
        try:
            with open(dept_file, "w", encoding="utf-8") as f:
                json.dump([d.model_dump() for d in self.departments.values()], f, indent=2, ensure_ascii=False)
        except Exception as e:
            print(f"[Store] Error persisting departments: {e}")

    def _persist_routing_rules(self):
        rules_file = os.path.join(DATA_DIR, "routing_rules.json")
        try:
            with open(rules_file, "w", encoding="utf-8") as f:
                json.dump(self.routing_rules, f, indent=2, ensure_ascii=False)
        except Exception as e:
            print(f"[Store] Error persisting routing rules: {e}")

    def get_routing_rules(self) -> List[Dict[str, Any]]:
        return self.routing_rules

    def get_routing_rule_by_id(self, rule_id: str) -> Optional[Dict[str, Any]]:
        for r in self.routing_rules:
            if r.get("id") == rule_id:
                return r
        return None

    def create_routing_rule(self, rule_data: Dict[str, Any]) -> Dict[str, Any]:
        if not rule_data.get("id"):
            rule_data["id"] = f"RULE_{uuid.uuid4().hex[:8].upper()}"
        # check duplicate
        for idx, r in enumerate(self.routing_rules):
            if r.get("id") == rule_data["id"]:
                self.routing_rules[idx] = rule_data
                self._persist_routing_rules()
                return rule_data
        self.routing_rules.insert(0, rule_data)
        self._persist_routing_rules()
        return rule_data

    def update_routing_rule(self, rule_id: str, rule_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        for idx, r in enumerate(self.routing_rules):
            if r.get("id") == rule_id:
                updated = {**r, **rule_data, "id": rule_id}
                self.routing_rules[idx] = updated
                self._persist_routing_rules()
                return updated
        return None

    def delete_routing_rule(self, rule_id: str) -> bool:
        initial_len = len(self.routing_rules)
        self.routing_rules = [r for r in self.routing_rules if r.get("id") != rule_id]
        if len(self.routing_rules) < initial_len:
            self._persist_routing_rules()
            return True
        return False

    def get_departments(self) -> List[Department]:
        return list(self.departments.values())

    def get_departments_count(self) -> int:
        return len(self.departments)

    def get_department_by_id(self, dept_id: str) -> Optional[Department]:
        return self.departments.get(dept_id)

    def create_department(self, dept: Department) -> Department:
        self.departments[dept.id] = dept
        self._persist_departments()
        return dept

    def update_department(self, dept_id: str, update_data: Dict[str, Any]) -> Optional[Department]:
        dept = self.departments.get(dept_id)
        if not dept:
            return None
        dept_dict = dept.model_dump()
        dept_dict.update({k: v for k, v in update_data.items() if v is not None and k != "id"})
        updated_dept = Department(**dept_dict)
        self.departments[dept_id] = updated_dept
        self._persist_departments()
        return updated_dept

    def delete_department(self, dept_id: str) -> bool:
        if dept_id in self.departments:
            del self.departments[dept_id]
            self._persist_departments()
            return True
        return False

    # ----------------------------------------------------
    # Jurisdictions Management
    # ----------------------------------------------------
    def get_jurisdictions(self, level: Optional[str] = None, search: Optional[str] = None) -> List[Jurisdiction]:
        results = list(self.jurisdictions.values())
        if level:
            lvl_lower = level.strip().lower()
            results = [j for j in results if j.level.lower() == lvl_lower]
        if search:
            s = search.strip().lower()
            results = [
                j for j in results
                if s in j.name.lower()
                or (j.name_si and s in j.name_si.lower())
                or (j.name_ta and s in j.name_ta.lower())
                or s in j.code.lower()
                or (j.boundary_type and s in j.boundary_type.lower())
            ]
        return results

    def get_jurisdiction_by_id(self, jur_id: str) -> Optional[Jurisdiction]:
        return self.jurisdictions.get(jur_id)

    def create_jurisdiction(self, jur_data: Dict[str, Any]) -> Jurisdiction:
        if not jur_data.get("id"):
            jur_data["id"] = f"jur_{uuid.uuid4().hex[:8]}"
        now_str = datetime.now().isoformat()
        if not jur_data.get("created_at"):
            jur_data["created_at"] = now_str
        jur_data["updated_at"] = now_str
        jur = Jurisdiction(**jur_data)
        self.jurisdictions[jur.id] = jur
        self._persist_jurisdictions()
        return jur

    def update_jurisdiction(self, jur_id: str, update_data: Dict[str, Any]) -> Optional[Jurisdiction]:
        jur = self.jurisdictions.get(jur_id)
        if not jur:
            return None
        jur_dict = jur.model_dump()
        jur_dict.update({k: v for k, v in update_data.items() if v is not None and k != "id"})
        jur_dict["updated_at"] = datetime.now().isoformat()
        updated_jur = Jurisdiction(**jur_dict)
        self.jurisdictions[jur_id] = updated_jur
        self._persist_jurisdictions()
        return updated_jur

    def delete_jurisdiction(self, jur_id: str) -> bool:
        if jur_id in self.jurisdictions:
            del self.jurisdictions[jur_id]
            self._persist_jurisdictions()
            return True
        return False

    # ----------------------------------------------------
    # Emergency Services Directory
    # ----------------------------------------------------
    def get_emergency_services(self, category: Optional[str] = None, search: Optional[str] = None) -> List[EmergencyService]:
        results = list(self.emergency_services.values())
        if category and category.lower() != "all":
            cat_lower = category.strip().lower()
            results = [e for e in results if e.category.lower() == cat_lower]
        if search:
            s = search.strip().lower()
            results = [
                e for e in results
                if s in e.name.lower()
                or s in e.short_code
                or any(s in alt for alt in e.alternative_numbers)
                or (e.description and s in e.description.lower())
            ]
        # Sort by priority order
        results.sort(key=lambda x: x.priority_order)
        return results

    def get_emergency_service_by_id(self, service_id: str) -> Optional[EmergencyService]:
        return self.emergency_services.get(service_id)

    def create_emergency_service(self, service_data: Dict[str, Any]) -> EmergencyService:
        if not service_data.get("id"):
            service_data["id"] = f"emg_{uuid.uuid4().hex[:8]}"
        now_str = datetime.now().isoformat()
        if not service_data.get("created_at"):
            service_data["created_at"] = now_str
        service_data["updated_at"] = now_str
        service = EmergencyService(**service_data)
        self.emergency_services[service.id] = service
        self._persist_emergency_services()
        return service

    def update_emergency_service(self, service_id: str, update_data: Dict[str, Any]) -> Optional[EmergencyService]:
        service = self.emergency_services.get(service_id)
        if not service:
            return None
        service_dict = service.model_dump()
        service_dict.update({k: v for k, v in update_data.items() if v is not None and k != "id"})
        service_dict["updated_at"] = datetime.now().isoformat()
        updated_service = EmergencyService(**service_dict)
        self.emergency_services[service_id] = updated_service
        self._persist_emergency_services()
        return updated_service

    def delete_emergency_service(self, service_id: str) -> bool:
        if service_id in self.emergency_services:
            del self.emergency_services[service_id]
            self._persist_emergency_services()
            return True
        return False

    # ----------------------------------------------------
    # Admin Profiles
    # ----------------------------------------------------
    def get_admin_profiles(self) -> List[Dict[str, Any]]:
        return list(self.admin_profiles.values())

    def get_admin_profile_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        return self.admin_profiles.get(email.strip().lower())

    def save_admin_profile(self, profile: Dict[str, Any]) -> Dict[str, Any]:
        email = profile.get("email", "").strip().lower()
        if email:
            self.admin_profiles[email] = profile
        return profile


    def get_incidents(
        self,
        limit: int = 100,
        department_id: Optional[str] = None,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[IncidentReport]:
        results = self.incidents
        if department_id:
            dept_lower = department_id.strip().lower()
            results = [
                i for i in results
                if i.target_authority_id and i.target_authority_id.lower() == dept_lower
            ]
        if status:
            stat_lower = status.strip().lower()
            results = [
                i for i in results
                if (i.status.value if hasattr(i.status, "value") else str(i.status)).lower() == stat_lower
            ]
        if severity:
            sev_lower = severity.strip().lower()
            results = [
                i for i in results
                if (i.severity.value if hasattr(i.severity, "value") else str(i.severity)).lower() == sev_lower
            ]
        if search:
            s = search.strip().lower()
            results = [
                i for i in results
                if s in i.title.lower()
                or s in i.reference_id.lower()
                or s in i.location.lower()
                or (i.target_authority_name and s in i.target_authority_name.lower())
                or (i.description and s in i.description.lower())
            ]
        return results[:limit] if limit > 0 else results


    def get_incidents_count(self) -> int:
        return len(self.incidents)

    def get_incident_by_id(self, incident_id: str) -> Optional[IncidentReport]:
        for inc in self.incidents:
            if inc.id == incident_id or inc.reference_id == incident_id:
                return inc
        return None

    def add_incident(self, incident: IncidentReport) -> IncidentReport:
        self.incidents.insert(0, incident)
        return incident

    def update_incident_status(self, incident_id: str, new_status: IncidentStatus) -> Optional[IncidentReport]:
        for inc in self.incidents:
            if inc.id == incident_id or inc.reference_id == incident_id:
                inc.status = new_status
                inc.updated_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                return inc
        return None

    # ==========================================
    # Complaint Management (Phase 4)
    # ==========================================
    def save_complaint(self, record: ComplaintRecord) -> ComplaintRecord:
        self.complaints[record.complaint_id] = record
        return record

    def get_complaint(self, complaint_id: str, user_id: Optional[str] = None) -> Optional[ComplaintRecord]:
        record = self.complaints.get(complaint_id)
        if not record:
            return None
        if user_id and record.user_id != user_id:
            raise PermissionError(f"User '{user_id}' is not authorized to access complaint '{complaint_id}'")
        return record

    def update_complaint(self, complaint_id: str, update_data: ComplaintUpdateRequest) -> Optional[ComplaintRecord]:
        record = self.complaints.get(complaint_id)
        if not record:
            return None
        if record.user_id != update_data.user_id:
            raise PermissionError(f"User '{update_data.user_id}' is not authorized to modify complaint '{complaint_id}'")
        if update_data.subject is not None:
            record.subject = update_data.subject
        if update_data.body is not None:
            record.body = update_data.body
        if update_data.approval_status is not None:
            record.approval_status = update_data.approval_status
        else:
            record.approval_status = ApprovalStatusEnum.EDITED
        record.last_modified_timestamp = datetime.now().isoformat()
        return record

    def approve_complaint(self, complaint_id: str, user_id: str) -> Optional[ComplaintRecord]:
        record = self.complaints.get(complaint_id)
        if not record:
            return None
        if record.user_id != user_id:
            raise PermissionError(f"User '{user_id}' is not authorized to approve complaint '{complaint_id}'")
        record.approval_status = ApprovalStatusEnum.APPROVED
        record.last_modified_timestamp = datetime.now().isoformat()
        return record

    def get_all_complaints(self, user_id: Optional[str] = None, limit: int = 100) -> List[ComplaintRecord]:
        complaints = list(self.complaints.values())
        if user_id:
            complaints = [c for c in complaints if c.user_id == user_id]
        return complaints[:limit] if limit > 0 else complaints

    def acquire_complaint_send_lock(
        self,
        complaint_id: str,
        user_id: str,
        submission_record: ComplaintSubmissionRecord,
    ) -> Tuple[str, Optional[ComplaintRecord]]:
        """Atomically verify approval state and transition complaint to 'sending'."""
        record = self.complaints.get(complaint_id)
        if not record:
            return ("not_found", None)
        if record.user_id != user_id:
            raise PermissionError(f"User '{user_id}' is not authorized to send complaint '{complaint_id}'")
        if record.approval_status == ApprovalStatusEnum.SENT:
            return ("already_sent", record)
        if record.approval_status == ApprovalStatusEnum.SENDING:
            return ("already_sending", record)
        if record.approval_status != ApprovalStatusEnum.APPROVED:
            return ("not_approved", record)

        self.save_submission(submission_record)
        return ("locked", record)

    # ==========================================
    # Complaint Submissions & Email Integration (Phase 5)
    # ==========================================
    def save_submission(self, record: ComplaintSubmissionRecord) -> ComplaintSubmissionRecord:
        if record.complaint_id not in self.submissions:
            self.submissions[record.complaint_id] = []

        # Check if record with same submission_id already exists (e.g. transition from 'sending' to 'sent'/'failed')
        existing_idx = None
        for i, s in enumerate(self.submissions[record.complaint_id]):
            if s.submission_id == record.submission_id:
                existing_idx = i
                break

        if existing_idx is not None:
            self.submissions[record.complaint_id][existing_idx] = record
        else:
            self.submissions[record.complaint_id].append(record)

        # Update parent complaint record if present
        complaint = self.complaints.get(record.complaint_id)
        if complaint:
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
        return record

    def get_submissions(self, complaint_id: str, user_id: Optional[str] = None) -> List[ComplaintSubmissionRecord]:
        complaint = self.complaints.get(complaint_id)
        if complaint and user_id and complaint.user_id != user_id:
            raise PermissionError(f"User '{user_id}' is not authorized to access submissions for complaint '{complaint_id}'")
        return self.submissions.get(complaint_id, [])

    def get_all_submissions(self, user_id: Optional[str] = None, limit: int = 100) -> List[ComplaintSubmissionRecord]:
        all_subs: List[ComplaintSubmissionRecord] = []
        for subs in self.submissions.values():
            all_subs.extend(subs)
        if user_id:
            all_subs = [s for s in all_subs if s.user_id == user_id]
        all_subs.sort(key=lambda x: x.submission_timestamp, reverse=True)
        return all_subs[:limit] if limit > 0 else all_subs

    def get_submission_by_idempotency_key(self, complaint_id: str, idempotency_key: str) -> Optional[ComplaintSubmissionRecord]:
        for sub in reversed(self.submissions.get(complaint_id, [])):
            if sub.idempotency_key == idempotency_key:
                return sub
        return None

    def save_user_token(self, user_id: str, encrypted_token: str) -> None:
        self.user_tokens[user_id] = encrypted_token

    def get_user_token(self, user_id: str) -> Optional[str]:
        return self.user_tokens.get(user_id)

    def delete_user_token(self, user_id: str) -> bool:
        if user_id in self.user_tokens:
            del self.user_tokens[user_id]
            return True
        return False

    def save_oauth_state(self, state: str, data: Dict[str, Any]) -> None:
        data["created_at_time"] = time.time()
        self.oauth_states[state] = data

    def validate_and_consume_oauth_state(self, state: str, max_age_seconds: int = 900) -> Optional[Dict[str, Any]]:
        record = self.oauth_states.pop(state, None)
        if not record:
            return None
        created_at = record.get("created_at_time", 0)
        if (time.time() - created_at) > max_age_seconds:
            return None  # expired
        return record

    def check_rate_limit(self, user_id: str, max_requests: int = 10, window_seconds: int = 60) -> bool:
        now = time.time()
        timestamps = self.rate_limits.setdefault(user_id, [])
        # prune old timestamps
        timestamps[:] = [t for t in timestamps if now - t < window_seconds]
        if len(timestamps) >= max_requests:
            return False
        timestamps.append(now)
        return True

    def log_audit(self, action: str, user_id: str, details: Dict[str, Any], actor_type: str = "admin", actor_name: Optional[str] = None, target_type: Optional[str] = None, target_id: Optional[str] = None) -> Dict[str, Any]:
        sanitized = {}
        for k, v in details.items():
            if any(term in k.lower() for term in ["token", "secret", "password", "key", "credential"]):
                sanitized[k] = "[REDACTED]"
            else:
                sanitized[k] = v

        entry = {
            "id": f"aud_{uuid.uuid4().hex[:10]}",
            "action": action,
            "actor_type": actor_type,
            "actor_id": user_id,
            "actor_name": actor_name,
            "target_type": target_type,
            "target_id": target_id,
            "timestamp": datetime.now().isoformat(),
            "details": sanitized
        }
        self.audit_logs.insert(0, entry)
        return entry

    def get_audit_logs(
        self,
        limit: int = 100,
        action: Optional[str] = None,
        actor_type: Optional[str] = None,
        target_type: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        results = self.audit_logs
        if action:
            act_lower = action.strip().lower()
            results = [a for a in results if a.get("action", "").lower() == act_lower]
        if actor_type:
            at_lower = actor_type.strip().lower()
            results = [a for a in results if a.get("actor_type", "").lower() == at_lower]
        if target_type:
            tt_lower = target_type.strip().lower()
            results = [a for a in results if a.get("target_type", "").lower() == tt_lower]
        if search:
            s = search.strip().lower()
            results = [
                a for a in results
                if s in a.get("action", "").lower()
                or s in a.get("actor_id", "").lower()
                or s in str(a.get("target_id", "")).lower()
                or s in str(a.get("details", "")).lower()
            ]
        return results[:limit] if limit > 0 else results



InMemoryIncidentStore = IncidentStore


def get_store_instance():
    """
    Factory creating the appropriate store instance.
    In production (ENVIRONMENT=production), Cloud Firestore is mandatory and
    initialization errors fail fast instead of falling back to in-memory storage.
    In development/test, falls back gracefully to InMemoryIncidentStore unless
    Firestore is configured and available.
    """
    prod = is_production_env()
    use_firestore_raw = os.getenv("USE_FIRESTORE", "").strip().lower()
    use_firestore = use_firestore_raw in ("true", "1", "yes")
    has_firestore_config = bool(
        os.getenv("FIRESTORE_PROJECT_ID") or os.getenv("FIRESTORE_EMULATOR_HOST")
    )
    should_use_firestore = use_firestore or (has_firestore_config and use_firestore_raw != "false")

    if prod:
        if use_firestore_raw == "false" or not should_use_firestore:
            raise RuntimeError(
                "Serverless production requires Cloud Firestore (set USE_FIRESTORE=true). "
                "InMemoryIncidentStore is disabled when ENVIRONMENT=production."
            )
        from app.database.firestore_store import FirestoreIncidentStore
        print("[Store] Initializing Cloud Firestore persistent storage (production)...")
        return FirestoreIncidentStore()

    if should_use_firestore:
        try:
            from app.database.firestore_store import FirestoreIncidentStore
            print("[Store] Initializing Cloud Firestore persistent storage...")
            return FirestoreIncidentStore()
        except Exception as e:
            print(f"[Store] Warning: Could not initialize Firestore ({e}). Falling back to InMemoryIncidentStore.")
            return InMemoryIncidentStore()

    return InMemoryIncidentStore()


# Global Singleton
store = get_store_instance()
