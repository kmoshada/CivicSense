import uuid
from datetime import datetime
from app.models.schemas import ComplaintGenerateRequest, ComplaintResponse
from app.database.store import store

class ComplaintService:
    @staticmethod
    def generate_complaint(req: ComplaintGenerateRequest) -> ComplaintResponse:
        templates = store.get_site_content("complaint_templates")
        if not templates:
            raise RuntimeError("Required complaint_templates content is missing from the database.")

        ref_id = f"CS-LK-{uuid.uuid4().hex[:6].upper()}"
        current_date = datetime.now().strftime("%Y-%m-%d")
        department = next(
            (item for item in store.get_departments()
             if item.name.casefold() == req.authority_name.casefold()),
            None,
        )
        values = {
            "date": current_date,
            "reference": ref_id,
            "authority_name": req.authority_name,
            "authority_name_si": department.name_si if department and department.name_si else req.authority_name,
            "authority_email": req.authority_email,
            "incident_type": req.incident_type,
            "location": req.location,
            "severity": req.severity,
            "description": req.description,
            "citizen_name": req.citizen_name or templates["default_citizen_name"],
            "citizen_contact": req.citizen_phone or templates["default_contact"],
        }
        complaint_en = templates["english"].format_map(values)
        complaint_si = templates["sinhala"].format_map(values)

        return ComplaintResponse(
            reference_id=ref_id,
            complaint_en=complaint_en.strip(),
            complaint_si=complaint_si.strip(),
            generated_at=current_date
        )

complaint_service = ComplaintService()
