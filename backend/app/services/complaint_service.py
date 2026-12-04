import uuid
from datetime import datetime
from typing import Dict, Any
from app.models.schemas import ComplaintGenerateRequest, ComplaintResponse

class ComplaintService:
    @staticmethod
    def generate_complaint(req: ComplaintGenerateRequest) -> ComplaintResponse:
        ref_id = f"CS-LK-{uuid.uuid4().hex[:6].upper()}"
        current_date = datetime.now().strftime("%Y-%m-%d")

        # Map authority name for Sinhala correspondence
        authority_si = req.authority_name
        if "Road Development Authority" in req.authority_name or "RDA" in req.authority_name:
            authority_si = "මාර්ග සංවර්ධන අධිකාරිය (RDA)"
        elif "Colombo Municipal Council" in req.authority_name or "CMC" in req.authority_name:
            authority_si = "කොළඹ මහා නගර සභාව (CMC)"
        elif "National Water Supply" in req.authority_name or "NWSDB" in req.authority_name:
            authority_si = "ජාතික ජල සම්පාදන හා ජලාපවහන මණ්ඩලය (NWSDB)"
        elif "Ceylon Electricity Board" in req.authority_name or "CEB" in req.authority_name:
            authority_si = "ලංකා විදුලිබල මණ්ඩලය (CEB)"

        complaint_en = f"""Date: {current_date}
Official Ref: {ref_id}

To:
The Executive Officer / Chief Engineer,
{req.authority_name}
Official Inquiries Email: {req.authority_email}

Subject: Urgent Public Safety Notice: Reported {req.incident_type} at {req.location}

Respected Sir/Madam,

I am writing to formally log a public infrastructure safety concern verified via the CivicSense Sri Lanka civic intelligence platform.

1. Incident Classification: {req.incident_type}
2. Assessed Hazard Severity: {req.severity}
3. Location / Landmark: {req.location}

Hazard Context & Description:
{req.description}

Statutory Context:
Under the statutory mandate of {req.authority_name}, timely remediation of public safety hazards is essential to mitigate danger to citizens, commuters, and property. We request an urgent site assessment and remediation plan.

Verification telemetry and incident logs have been recorded in the civic ledger under Reference: {ref_id}.

Respectfully submitted,
{req.citizen_name or "Concerned Citizen"}
Contact: {req.citizen_phone or "Unlisted"}
CivicSense Sri Lanka Public Incident Network
"""

        complaint_si = f"""දිනය: {current_date}
යොමු අංකය: {ref_id}

ගරු ප්‍රධාන ඉංජිනේරු / බලයලත් නිලධාරී තුමනි/තුමියනි,
{authority_si}
විද්‍යුත් තැපෑල: {req.authority_email}

විෂයය: හදිසි මහජන ආරක්ෂක දැනුම්දීම: {req.location} හි පවතින අනතුරුදායක {req.incident_type} පිළිබඳවයි.

ගරු නිලධාරී තුමනි/තුමියනි,

CivicSense ශ්‍රී ලංකා මහජන වේදිකාව ඔස්සේ සත්‍යාපනය කරන ලද පහත සඳහන් පොදු යටිතල පහසුකම් උපද්‍රවය පිළිබඳව ඔබගේ කඩිනම් අවධානය යොමු කරනු කැමැත්තෙමි.

1. උපද්‍රව වර්ගීකරණය: {req.incident_type}
2. අවදානම් මට්ටම: {req.severity}
3. ස්ථානය / ආසන්න සලකුණු: {req.location}

උපද්‍රවය පිළිබඳ විස්තරය:
{req.description}

{authority_si} හි ව්‍යවස්ථාපිත වගකීම යටතේ, මහජනතාවගේ සහ මගීන්ගේ ආරක්ෂාව තහවුරු කිරීම පිණිස කඩිනම් ක්ෂේත්‍ර පරීක්ෂාවක් සිදු කර අදාළ පිළිසකර කිරීම් කඩිනමින් සිදු කරන ලෙස ගෞරවයෙන් ඉල්ලා සිටිමි.

මෙම වාර්තාව සහ අදාළ සත්‍යාපන දත්ත යොමු අංක {ref_id} යටතේ ලේඛනගත කර ඇත.

ස්තූතියි,
මෙයට විශ්වාසී,
{req.citizen_name or "පුරවැසි නියෝජිත"}
දුරකථන: {req.citizen_phone or "සඳහන් කර නැත"}
CivicSense ශ්‍රී ලංකා මහජන තොරතුරු පද්ධතිය
"""

        return ComplaintResponse(
            reference_id=ref_id,
            complaint_en=complaint_en.strip(),
            complaint_si=complaint_si.strip(),
            generated_at=current_date
        )

complaint_service = ComplaintService()
