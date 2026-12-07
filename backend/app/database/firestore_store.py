import os
import json
import logging
import uuid
import time
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Dict, Any, Tuple

from app.database.paths import is_production_env, is_truthy_env, resolve_data_dir
from app.google_credentials import get_service_account_credentials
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
        credentials = get_service_account_credentials()
        self.project_id = (
            project_id
            or os.getenv("FIRESTORE_PROJECT_ID")
            or credentials.project_id
        )
        if not self.project_id:
            raise RuntimeError(
                "The service-account JSON must include project_id or FIRESTORE_PROJECT_ID must be set."
            )
        self.database_id = database_id or os.getenv("FIRESTORE_DATABASE_ID", "(default)")

        # Catalog snapshots populated from Firestore at startup.
        self.cached_departments: Dict[str, Department] = {}
        self.cached_routing_rules: List[Dict[str, Any]] = []
        self.cached_jurisdictions: Dict[str, Jurisdiction] = {}
        self.cached_emergency_services: Dict[str, EmergencyService] = {}
        self.cached_admin_profiles: Dict[str, Dict[str, Any]] = {}

        logger.info(f"Initializing Firestore client for project: {self.project_id}")
        self.db = firestore.Client(
            project=self.project_id,
            database=self.database_id,
            credentials=credentials,
        )

        # Load the configured static catalogs and Firestore-backed records.
        self._ensure_seed_data()
        self._remove_legacy_mock_records()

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

    @property
    def jurisdictions_col(self):
        return self.db.collection("jurisdictions")

    @property
    def emergency_services_col(self):
        return self.db.collection("emergency_services")

    @property
    def admin_profiles_col(self):
        return self.db.collection("admin_profiles")

    @property
    def site_content_col(self):
        return self.db.collection("site_content")

    # ----------------------------------------------------
    # Seeding & Cache Loading
    # ----------------------------------------------------
    def _load_local_catalog_files(self) -> Tuple[
        List[Dict[str, Any]],
        List[Dict[str, Any]],
        List[Dict[str, Any]],
        List[Dict[str, Any]],
        List[Dict[str, Any]],
    ]:
        data_dir = resolve_data_dir()
        dept_file = os.path.join(data_dir, "departments.json")
        rules_file = os.path.join(data_dir, "routing_rules.json")
        jur_file = os.path.join(data_dir, "jurisdictions.json")
        emg_file = os.path.join(data_dir, "emergency_services.json")
        content_file = os.path.join(data_dir, "site_content.json")

        depts_data: List[Dict[str, Any]] = []
        rules_list: List[Dict[str, Any]] = []
        jur_data: List[Dict[str, Any]] = []
        emg_data: List[Dict[str, Any]] = []
        content_data: List[Dict[str, Any]] = []

        if os.path.exists(dept_file):
            try:
                with open(dept_file, "r", encoding="utf-8") as f:
                    depts_data = json.load(f)
            except Exception as e:
                logger.warning(f"Failed to read local departments.json: {e}")

        if os.path.exists(rules_file):
            try:
                with open(rules_file, "r", encoding="utf-8") as f:
                    r_data = json.load(f)
                    rules_list = r_data if isinstance(r_data, list) else r_data.get("rules", [])
            except Exception as e:
                logger.warning(f"Failed to read local routing_rules.json: {e}")

        if os.path.exists(jur_file):
            try:
                with open(jur_file, "r", encoding="utf-8") as f:
                    jur_data = json.load(f)
            except Exception as e:
                logger.warning(f"Failed to read local jurisdictions.json: {e}")

        if os.path.exists(emg_file):
            try:
                with open(emg_file, "r", encoding="utf-8") as f:
                    emg_data = json.load(f)
            except Exception as e:
                logger.warning(f"Failed to read local emergency_services.json: {e}")

        if os.path.exists(content_file):
            try:
                with open(content_file, "r", encoding="utf-8") as f:
                    content_data = json.load(f)
            except Exception as e:
                logger.warning(f"Failed to read local site_content.json: {e}")

        return depts_data, rules_list, jur_data, emg_data, content_data

    @classmethod
    def _merge_missing_seed_fields(cls, existing: Any, seed: Any) -> Tuple[Any, bool]:
        if isinstance(existing, dict) and isinstance(seed, dict):
            merged = dict(existing)
            changed = False
            for key, seed_value in seed.items():
                if key not in merged:
                    merged[key] = seed_value
                    changed = True
                else:
                    merged_value, value_changed = cls._merge_missing_seed_fields(
                        merged[key], seed_value
                    )
                    if value_changed:
                        merged[key] = merged_value
                        changed = True
            return merged, changed

        if isinstance(existing, list) and isinstance(seed, list):
            merged = list(existing)
            changed = False
            for index, seed_value in enumerate(seed):
                if index >= len(merged):
                    merged.append(seed_value)
                    changed = True
                    continue
                merged_value, value_changed = cls._merge_missing_seed_fields(
                    merged[index], seed_value
                )
                if value_changed:
                    merged[index] = merged_value
                    changed = True
            return merged, changed

        return existing, False

    def _ensure_seed_data(self):
        """Seeds missing catalog documents without overwriting existing Firestore data."""
        try:
            local_depts, local_rules, local_jurs, local_emgs, local_content = self._load_local_catalog_files()
        except Exception as e:
            logger.error(f"Failed to read local seed files: {e}")
            raise

        # 1. Departments - DB is single source of truth
        try:
            dept_sample = list(self.depts_col.limit(1).stream())
            if not dept_sample and local_depts:
                logger.info("Firestore 'departments' empty; seeding from departments.json...")
                batch = self.db.batch()
                for d in local_depts:
                    doc_ref = self.depts_col.document(d["id"])
                    batch.set(doc_ref, d)
                    self.cached_departments[d["id"]] = Department(**d)
                batch.commit()
            else:
                for doc in self.depts_col.limit(200).stream():
                    d_data = doc.to_dict()
                    self.cached_departments[d_data["id"]] = Department(**d_data)
        except Exception as e:
            logger.error(f"Failed to load Firestore departments: {e}")
            raise

        # 2. Routing Rules - DB is single source of truth
        try:
            rule_sample = list(self.rules_col.limit(1).stream())
            if not rule_sample and local_rules:
                logger.info("Firestore 'routing_rules' empty; seeding from routing_rules.json...")
                batch = self.db.batch()
                for r in local_rules:
                    rule_id = r.get("id") or f"rule_{uuid.uuid4().hex[:8]}"
                    r["id"] = rule_id
                    doc_ref = self.rules_col.document(rule_id)
                    batch.set(doc_ref, r)
                batch.commit()
                self.cached_routing_rules = local_rules
            else:
                self.cached_routing_rules = [doc.to_dict() for doc in self.rules_col.limit(500).stream()]
        except Exception as e:
            logger.error(f"Failed to load Firestore routing rules: {e}")
            raise

        # 3. Jurisdictions - DB is single source of truth
        try:
            jur_sample = list(self.jurisdictions_col.limit(1).stream())
            if not jur_sample and local_jurs:
                logger.info("Firestore 'jurisdictions' empty; seeding from jurisdictions.json...")
                batch = self.db.batch()
                for j in local_jurs:
                    doc_ref = self.jurisdictions_col.document(j["id"])
                    batch.set(doc_ref, j)
                    self.cached_jurisdictions[j["id"]] = Jurisdiction(**j)
                batch.commit()
            else:
                for doc in self.jurisdictions_col.limit(200).stream():
                    j_data = doc.to_dict()
                    self.cached_jurisdictions[j_data["id"]] = Jurisdiction(**j_data)
        except Exception as e:
            logger.error(f"Failed to load Firestore jurisdictions: {e}")
            raise

        # 4. Emergency Services - DB is single source of truth
        try:
            emg_sample = list(self.emergency_services_col.limit(1).stream())
            if not emg_sample and local_emgs:
                logger.info("Firestore 'emergency_services' empty; seeding from emergency_services.json...")
                batch = self.db.batch()
                for em in local_emgs:
                    doc_ref = self.emergency_services_col.document(em["id"])
                    batch.set(doc_ref, em)
                    self.cached_emergency_services[em["id"]] = EmergencyService(**em)
                batch.commit()
            else:
                for doc in self.emergency_services_col.limit(200).stream():
                    em_data = doc.to_dict()
                    self.cached_emergency_services[em_data["id"]] = EmergencyService(**em_data)
        except Exception as e:
            logger.error(f"Failed to load Firestore emergency services: {e}")
            raise

        # 5. Admin Profiles - profile records must be provisioned in Firestore.
        try:
            for doc in self.admin_profiles_col.limit(50).stream():
                p_data = doc.to_dict()
                self.cached_admin_profiles[p_data["email"]] = p_data
        except Exception as e:
            logger.error(f"Failed to load Firestore admin profiles: {e}")
            raise

        # 6. Public site content - seed missing documents without overwriting edits.
        try:
            seed_content = []
            for item in local_content:
                key = item.get("key")
                if key:
                    doc_ref = self.site_content_col.document(key)
                    snapshot = doc_ref.get()
                    seed = {field: value for field, value in item.items() if field != "key"}
                    if not snapshot.exists:
                        seed_content.append((doc_ref, seed, False))
                    else:
                        merged, changed = self._merge_missing_seed_fields(
                            snapshot.to_dict() or {}, seed
                        )
                        if changed:
                            seed_content.append((doc_ref, merged, True))
            if seed_content:
                batch = self.db.batch()
                for doc_ref, content, merge in seed_content:
                    batch.set(doc_ref, content, merge=merge)
                batch.commit()
        except Exception as e:
            logger.error(f"Failed to load Firestore site content: {e}")
            raise

    def _remove_legacy_mock_records(self) -> None:
        """Remove retired demonstration records once from existing Firestore databases."""
        migration_ref = self.db.collection("_migrations").document(
            "remove_frontend_mock_records_v1"
        )
        if migration_ref.get().exists:
            return

        batch = self.db.batch()
        for collection, document_id in (
            ("departments", "dmlmc_demo"),
            ("routing_rules", "RULE_DEMO_UNVERIFIED_COUNCIL"),
            ("site_content", "report_presets"),
            ("site_content", "location_presets"),
            ("site_content", "statutory_case_studies"),
        ):
            batch.delete(self.db.collection(collection).document(document_id))

        for department_id in ("rda", "wprda", "cmc", "nwsdb", "ceb", "dmc", "slp"):
            department_ref = self.depts_col.document(department_id)
            department = department_ref.get()
            if department.exists and "active_cases" in (department.to_dict() or {}):
                batch.update(
                    department_ref,
                    {"active_cases": self._firestore.DELETE_FIELD},
                )

        batch.set(migration_ref, {"applied_at": datetime.now(timezone.utc)})
        batch.commit()

        self.cached_departments.pop("dmlmc_demo", None)
        self.cached_routing_rules = [
            rule
            for rule in self.cached_routing_rules
            if rule.get("id") != "RULE_DEMO_UNVERIFIED_COUNCIL"
        ]
        logger.info("Removed retired demonstration catalog records from Firestore.")

    # ----------------------------------------------------
    # Department & Rules Access
    # ----------------------------------------------------
    @property
    def departments(self) -> Dict[str, Department]:
        return self.cached_departments

    @property
    def routing_rules(self) -> List[Dict[str, Any]]:
        return self.get_routing_rules()

    def get_routing_rules(self) -> List[Dict[str, Any]]:
        self.cached_routing_rules = [doc.to_dict() for doc in self.rules_col.limit(500).stream()]
        return self.cached_routing_rules

    def get_routing_rule_by_id(self, rule_id: str) -> Optional[Dict[str, Any]]:
        for r in self.cached_routing_rules:
            if r.get("id") == rule_id:
                return r
        doc = self.rules_col.document(rule_id).get()
        if doc.exists:
            data = doc.to_dict()
            return data
        return None

    def create_routing_rule(self, rule_data: Dict[str, Any]) -> Dict[str, Any]:
        if not rule_data.get("id"):
            rule_data["id"] = f"RULE_{uuid.uuid4().hex[:8].upper()}"
        rule_id = rule_data["id"]
        try:
            self.rules_col.document(rule_id).set(rule_data)
        except Exception as e:
            logger.error(f"Failed to save routing rule to Firestore: {e}")
        
        # Update cache
        existing_idx = next((i for i, r in enumerate(self.cached_routing_rules) if r.get("id") == rule_id), None)
        if existing_idx is not None:
            self.cached_routing_rules[existing_idx] = rule_data
        else:
            self.cached_routing_rules.insert(0, rule_data)
        return rule_data

    def update_routing_rule(self, rule_id: str, rule_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        existing = self.get_routing_rule_by_id(rule_id)
        if not existing:
            return None
        updated = {**existing, **rule_data, "id": rule_id}
        try:
            self.rules_col.document(rule_id).set(updated)
        except Exception as e:
            logger.error(f"Failed to update routing rule in Firestore: {e}")
            
        for idx, r in enumerate(self.cached_routing_rules):
            if r.get("id") == rule_id:
                self.cached_routing_rules[idx] = updated
                break
        return updated

    def delete_routing_rule(self, rule_id: str) -> bool:
        try:
            self.rules_col.document(rule_id).delete()
        except Exception as e:
            logger.warning(f"Failed to delete routing rule from Firestore: {e}")
        initial_len = len(self.cached_routing_rules)
        self.cached_routing_rules = [r for r in self.cached_routing_rules if r.get("id") != rule_id]
        return len(self.cached_routing_rules) < initial_len or True

    def get_departments(self) -> List[Department]:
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
        doc = self.depts_col.document(dept_id).get()
        if doc.exists:
            d = Department(**doc.to_dict())
            self.cached_departments[dept_id] = d
            return d
        return None

    def create_department(self, dept: Department) -> Department:
        try:
            self.depts_col.document(dept.id).set(dept.model_dump())
        except Exception as e:
            logger.error(f"Failed to save department to Firestore: {e}")
        self.cached_departments[dept.id] = dept
        return dept

    def update_department(self, dept_id: str, update_data: Dict[str, Any]) -> Optional[Department]:
        dept = self.get_department_by_id(dept_id)
        if not dept:
            return None
        dept_dict = dept.model_dump()
        dept_dict.update({k: v for k, v in update_data.items() if v is not None and k != "id"})
        updated_dept = Department(**dept_dict)
        try:
            self.depts_col.document(dept_id).set(updated_dept.model_dump())
        except Exception as e:
            logger.error(f"Failed to update department in Firestore: {e}")
        self.cached_departments[dept_id] = updated_dept
        return updated_dept

    def delete_department(self, dept_id: str) -> bool:
        try:
            self.depts_col.document(dept_id).delete()
        except Exception as e:
            logger.warning(f"Failed to delete department from Firestore: {e}")
        if dept_id in self.cached_departments:
            del self.cached_departments[dept_id]
            return True
        return True

    # ----------------------------------------------------
    # Jurisdictions Management
    # ----------------------------------------------------
    def get_jurisdictions(self, level: Optional[str] = None, search: Optional[str] = None) -> List[Jurisdiction]:
        results = []
        for doc in self.jurisdictions_col.limit(200).stream():
            jurisdiction = Jurisdiction(**doc.to_dict())
            self.cached_jurisdictions[jurisdiction.id] = jurisdiction
            results.append(jurisdiction)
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
        if jur_id in self.cached_jurisdictions:
            return self.cached_jurisdictions[jur_id]
        doc = self.jurisdictions_col.document(jur_id).get()
        if doc.exists:
            j = Jurisdiction(**doc.to_dict())
            self.cached_jurisdictions[jur_id] = j
            return j
        return None

    def create_jurisdiction(self, jur_data: Dict[str, Any]) -> Jurisdiction:
        if not jur_data.get("id"):
            jur_data["id"] = f"jur_{uuid.uuid4().hex[:8]}"
        now_str = datetime.now(timezone.utc).isoformat()
        if not jur_data.get("created_at"):
            jur_data["created_at"] = now_str
        jur_data["updated_at"] = now_str
        jur = Jurisdiction(**jur_data)
        try:
            self.jurisdictions_col.document(jur.id).set(jur.model_dump())
        except Exception as e:
            logger.error(f"Failed to save jurisdiction to Firestore: {e}")
        self.cached_jurisdictions[jur.id] = jur
        return jur

    def update_jurisdiction(self, jur_id: str, update_data: Dict[str, Any]) -> Optional[Jurisdiction]:
        jur = self.get_jurisdiction_by_id(jur_id)
        if not jur:
            return None
        jur_dict = jur.model_dump()
        jur_dict.update({k: v for k, v in update_data.items() if v is not None and k != "id"})
        jur_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        updated_jur = Jurisdiction(**jur_dict)
        try:
            self.jurisdictions_col.document(jur_id).set(updated_jur.model_dump())
        except Exception as e:
            logger.error(f"Failed to update jurisdiction in Firestore: {e}")
        self.cached_jurisdictions[jur_id] = updated_jur
        return updated_jur

    def delete_jurisdiction(self, jur_id: str) -> bool:
        try:
            self.jurisdictions_col.document(jur_id).delete()
        except Exception as e:
            logger.warning(f"Failed to delete jurisdiction from Firestore: {e}")
        if jur_id in self.cached_jurisdictions:
            del self.cached_jurisdictions[jur_id]
        return True

    # ----------------------------------------------------
    # Emergency Services Directory
    # ----------------------------------------------------
    def get_emergency_services(self, category: Optional[str] = None, search: Optional[str] = None) -> List[EmergencyService]:
        results = []
        for doc in self.emergency_services_col.limit(200).stream():
            service = EmergencyService(**doc.to_dict())
            self.cached_emergency_services[service.id] = service
            results.append(service)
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
        results.sort(key=lambda x: x.priority_order)
        return results

    def get_emergency_service_by_id(self, service_id: str) -> Optional[EmergencyService]:
        if service_id in self.cached_emergency_services:
            return self.cached_emergency_services[service_id]
        doc = self.emergency_services_col.document(service_id).get()
        if doc.exists:
            em = EmergencyService(**doc.to_dict())
            self.cached_emergency_services[service_id] = em
            return em
        return None

    def create_emergency_service(self, service_data: Dict[str, Any]) -> EmergencyService:
        if not service_data.get("id"):
            service_data["id"] = f"emg_{uuid.uuid4().hex[:8]}"
        now_str = datetime.now(timezone.utc).isoformat()
        if not service_data.get("created_at"):
            service_data["created_at"] = now_str
        service_data["updated_at"] = now_str
        service = EmergencyService(**service_data)
        try:
            self.emergency_services_col.document(service.id).set(service.model_dump())
        except Exception as e:
            logger.error(f"Failed to save emergency service to Firestore: {e}")
        self.cached_emergency_services[service.id] = service
        return service

    def update_emergency_service(self, service_id: str, update_data: Dict[str, Any]) -> Optional[EmergencyService]:
        service = self.get_emergency_service_by_id(service_id)
        if not service:
            return None
        service_dict = service.model_dump()
        service_dict.update({k: v for k, v in update_data.items() if v is not None and k != "id"})
        service_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
        updated_service = EmergencyService(**service_dict)
        try:
            self.emergency_services_col.document(service_id).set(updated_service.model_dump())
        except Exception as e:
            logger.error(f"Failed to update emergency service in Firestore: {e}")
        self.cached_emergency_services[service_id] = updated_service
        return updated_service

    def delete_emergency_service(self, service_id: str) -> bool:
        try:
            self.emergency_services_col.document(service_id).delete()
        except Exception as e:
            logger.warning(f"Failed to delete emergency service from Firestore: {e}")
        if service_id in self.cached_emergency_services:
            del self.cached_emergency_services[service_id]
        return True

    # ----------------------------------------------------
    # Admin Profiles
    # ----------------------------------------------------
    def get_admin_profiles(self) -> List[Dict[str, Any]]:
        if not self.cached_admin_profiles:
            for doc in self.admin_profiles_col.limit(50).stream():
                p = doc.to_dict()
                self.cached_admin_profiles[p["email"]] = p
        return list(self.cached_admin_profiles.values())

    def get_admin_profile_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        norm_email = email.strip().lower()
        if norm_email in self.cached_admin_profiles:
            return self.cached_admin_profiles[norm_email]
        doc = self.admin_profiles_col.document(norm_email).get()
        if doc.exists:
            p = doc.to_dict()
            self.cached_admin_profiles[norm_email] = p
            return p
        return None

    def get_site_content(self, key: str) -> Optional[Dict[str, Any]]:
        doc = self.site_content_col.document(key).get()
        return doc.to_dict() if doc.exists else None

    def save_admin_profile(self, profile: Dict[str, Any]) -> Dict[str, Any]:
        email = profile.get("email", "").strip().lower()
        if email:
            try:
                self.admin_profiles_col.document(email).set(profile)
            except Exception as e:
                logger.error(f"Failed to save admin profile in Firestore: {e}")
            self.cached_admin_profiles[email] = profile
        return profile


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

    def log_audit(self, action: str, user_id: str, details: Dict[str, Any], actor_type: str = "admin", actor_name: Optional[str] = None, target_type: Optional[str] = None, target_id: Optional[str] = None) -> Dict[str, Any]:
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
            "actor_type": actor_type,
            "actor_id": user_id,
            "actor_name": actor_name,
            "target_type": target_type,
            "target_id": target_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "details": sanitized,
        }
        try:
            self.audit_col.document(entry_id).set(entry)
        except Exception as e:
            logger.error(f"Failed to persist audit log to Firestore: {e}")
        return entry

    def get_audit_logs(
        self,
        limit: int = 100,
        action: Optional[str] = None,
        actor_type: Optional[str] = None,
        target_type: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        query = self.audit_col
        if action:
            query = query.where("action", "==", action.strip())
        if actor_type:
            query = query.where("actor_type", "==", actor_type.strip())
        if target_type:
            query = query.where("target_type", "==", target_type.strip())
        try:
            query = query.order_by("timestamp", direction=self._firestore.Query.DESCENDING)
        except Exception:
            pass
        if limit > 0 and not search:
            query = query.limit(limit)

        results = [doc.to_dict() for doc in query.stream()]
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

