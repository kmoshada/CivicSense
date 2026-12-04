import uuid
from datetime import datetime
from typing import List, Optional, Dict, Any
from app.models.schemas import (
    IncidentReport, IncidentReportCreate, IncidentStatus, AuthorityRoutingResult
)
from app.database.store import store
from app.routing.engine import routing_engine

class IncidentService:
    @staticmethod
    def get_all_incidents(
        limit: int = 100,
        department_id: Optional[str] = None,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[IncidentReport]:
        return store.get_incidents(
            limit=limit,
            department_id=department_id,
            status=status,
            severity=severity,
            search=search,
        )

    @staticmethod
    def get_incident(incident_id: str) -> Optional[IncidentReport]:
        return store.get_incident_by_id(incident_id)

    @staticmethod
    def create_incident(data: IncidentReportCreate) -> IncidentReport:
        # Evaluate routing automatically
        routing: AuthorityRoutingResult = routing_engine.evaluate_jurisdiction(
            category=data.category,
            location=data.location,
            is_private_property=data.is_private_property
        )

        status = IncidentStatus.PRIVATE_CASE if routing.is_private_property else IncidentStatus.ROUTED

        incident = IncidentReport(
            id=str(uuid.uuid4()),
            reference_id=f"CS-LK-{uuid.uuid4().hex[:5].upper()}",
            title=data.title,
            category=data.category,
            description=data.description,
            location=data.location,
            coordinates=data.coordinates or "6.9271° N, 79.8612° E",
            severity=data.severity,
            status=status,
            is_private_property=routing.is_private_property,
            target_authority_id=routing.authority_id,
            target_authority_name=routing.authority_name,
            target_authority_email=routing.authority_email,
            citizen_name=data.citizen_name,
            citizen_phone=data.citizen_phone,
            citizen_email=data.citizen_email,
            statutory_justification=routing.statutory_basis,
            created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            updated_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        )

        return store.add_incident(incident)

    @staticmethod
    def update_status(incident_id: str, new_status: IncidentStatus) -> Optional[IncidentReport]:
        return store.update_incident_status(incident_id, new_status)

incident_service = IncidentService()
