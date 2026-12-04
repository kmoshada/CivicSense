import os
import re
import json
import logging
from typing import Optional, List, Dict, Any
from google import genai
from google.genai import types
from google.genai.errors import APIError

from app.models.schemas import (
    GenerateComplaintRequestV2,
    ComplaintData,
    ComplaintLanguageEnum,
    Department,
)
from app.database.store import store

logger = logging.getLogger("civicsense.ai.complaint_generator")

SUPPORTED_LANGUAGES = {"en", "si", "ta"}


class ComplaintValidationError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class GeminiConfigError(Exception):
    def __init__(self, message: str = "GEMINI_API_KEY is not configured in backend environment."):
        super().__init__(message)
        self.message = message
        self.status_code = 503


class GeminiComplaintError(Exception):
    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class GeminiComplaintGenerator:
    """
    AI-Powered Multilingual Complaint Generator using official Google Gen AI SDK.
    Generates formal administrative complaints in English, Sinhala, and Tamil
    adhering to Sri Lankan statutory protocol and strict non-hallucination rules.
    """

    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY")
        self.model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

    def get_client(self) -> genai.Client:
        key = os.getenv("GEMINI_API_KEY") or self.api_key
        if not key or not key.strip():
            raise GeminiConfigError("GEMINI_API_KEY is not configured in backend environment.")
        return genai.Client(api_key=key.strip())

    @staticmethod
    def _sanitize_text(value: Optional[str], max_len: int = 2000) -> str:
        """Strip control characters and bound length for user-supplied text."""
        if not value:
            return ""
        cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", value)
        cleaned = cleaned.strip()
        if len(cleaned) > max_len:
            cleaned = cleaned[:max_len]
        return cleaned

    def _resolve_recipient(
        self,
        department_id: Optional[str],
        language: str,
    ) -> tuple[str, str, bool, List[str]]:
        """
        Resolves verified recipient department or produces a safe neutral title.
        Returns: (recipient_name, verification_status, is_verified, warnings)
        """
        warnings = []
        if not department_id:
            warnings.append("No department recommendation provided. Routed to neutral triage.")
            neutral_names = {
                "en": "Competent Local Authority / Triage Desk (Pending Verification)",
                "si": "අදාළ පළාත් පාලන හෝ ව්‍යවස්ථාපිත බලධාරියා වෙත (සත්‍යාපනය වෙමින් පවතී)",
                "ta": "தொடர்புடைய உள்ளூராட்சி / நியதிச்சட்ட அதிகாரசபைக்கு (சரிபார்ப்பு நிலுவையில்)",
            }
            return neutral_names.get(language, neutral_names["en"]), "unverified", False, warnings

        dept = store.get_department_by_id(department_id)
        if not dept:
            warnings.append(f"Department ID '{department_id}' not found in official directory.")
            neutral_names = {
                "en": "Competent Public Authority / Triage Officer",
                "si": "අදාළ පොදු ව්‍යවස්ථාපිත ආයතනය / ප්‍රධාන නිලධාරී වෙත",
                "ta": "தொடர்புடைய பொது அதிகாரசபை / முதன்மை அதிகாரிக்கு",
            }
            return neutral_names.get(language, neutral_names["en"]), "unverified", False, warnings

        if dept.verification_status != "verified":
            warnings.append("Selected department is unverified in directory. Neutral draft generated pending manual review.")
            neutral_names = {
                "en": "Competent Public Authority / Manual Review Desk (Unverified Department Withheld)",
                "si": "අදාළ පොදු බලධාරියා / පරිපාලන සමාලෝචන අංශය වෙත (තහවුරු නොකළ ආයතනය රඳවා ඇත)",
                "ta": "தொடர்புடைய பொது அதிகாரசபை / கைமுறை மதிப்பாய்வு பிரிவு (சரிபார்க்கப்படாத துறை தவிர்க்கப்பட்டது)",
            }
            return neutral_names.get(language, neutral_names["en"]), "unverified", False, warnings

        # Verified department: choose language-specific title
        if language == "si":
            recipient_name = dept.name_si if dept.name_si else dept.name
        elif language == "ta":
            recipient_name = dept.name_ta if dept.name_ta else dept.name
        else:
            recipient_name = dept.name

        return recipient_name, "verified", True, warnings

    def generate_complaint(self, req: GenerateComplaintRequestV2) -> ComplaintData:
        """
        Generates a formal, legally grounded complaint draft using Gemini.
        """
        # 1. Validate Language
        lang = req.language.lower().strip()
        if lang not in SUPPORTED_LANGUAGES:
            raise ComplaintValidationError(
                f"Unsupported language '{req.language}'. Supported languages are 'en' (English), 'si' (Sinhala), and 'ta' (Tamil).",
                status_code=400,
            )

        # 2. Sanitize user-supplied inputs & check for missing critical information
        safe_category = self._sanitize_text(req.incident_category, max_len=100)
        safe_case_type = self._sanitize_text(req.case_type, max_len=30)
        safe_severity = self._sanitize_text(req.severity, max_len=30)
        safe_road = self._sanitize_text(req.road_name, max_len=300)
        safe_landmark = self._sanitize_text(req.landmark, max_len=300)
        safe_routing_reason = self._sanitize_text(req.routing_reason, max_len=600)
        safe_ai_desc = self._sanitize_text(req.ai_description, max_len=2000)
        safe_details = self._sanitize_text(req.incident_details, max_len=2000)
        safe_comments = self._sanitize_text(req.additional_comments, max_len=1000)
        safe_evidence = [
            self._sanitize_text(item, max_len=200)
            for item in (req.visible_evidence or [])
            if self._sanitize_text(item, max_len=200)
        ]

        pre_warnings: List[str] = []
        if req.latitude is None or req.longitude is None:
            pre_warnings.append("GPS coordinates were not provided or confirmed.")
        if not safe_road:
            pre_warnings.append("Specific road name or street classification is missing.")
        if not safe_landmark:
            pre_warnings.append("Nearby landmark or intersection is missing.")

        # 3. Resolve Recipient Department
        recipient_name, verification_status, is_verified, dept_warnings = self._resolve_recipient(
            req.department_id, lang
        )
        pre_warnings.extend(dept_warnings)

        # 4. Construct Location Description
        loc_parts = []
        if safe_road:
            loc_parts.append(f"Road: {safe_road}")
        if safe_landmark:
            loc_parts.append(f"Landmark: {safe_landmark}")
        if req.latitude is not None and req.longitude is not None:
            loc_parts.append(f"Coordinates: {req.latitude:.5f}° N, {req.longitude:.5f}° E")
        location_str = ", ".join(loc_parts) if loc_parts else "Location not confirmed by citizen"

        # 5. Language instructions
        lang_instruction = {
            "en": """
LANGUAGE: English
TONE: Formal, objective, professional Sri Lankan government administrative correspondence.
REGISTER: Clear, concise public service communication.
SALUTATION: Formal (e.g., 'Dear Sir/Madam,' or 'To The Executive Officer / Head of Department,').
CLOSING: Formal valediction (e.g., 'Respectfully submitted,', 'Yours faithfully,').
""",
            "si": """
LANGUAGE: Sinhala (සිංහල)
TONE: Formal Sri Lankan government administrative style (රාජ්‍ය ලිපි ආකෘතිය).
REGISTER: Natural, respectful, grammatically correct administrative Sinhala.
NOTE: Do NOT translate English idioms word-for-word. Use standard Sri Lankan public service formulations (e.g., 'ගරු නිලධාරී තුමනි/තුමියනි,', 'විෂයය:', 'මෙයට විශ්වාසී,').
""",
            "ta": """
LANGUAGE: Tamil (தமிழ்)
TONE: Formal Sri Lankan government administrative style (அரச நிர்வாகக் கடிதம்).
REGISTER: Natural, respectful, grammatically correct administrative Tamil.
NOTE: Do NOT translate word-for-word from English. Use standard Sri Lankan public correspondence terms (e.g., 'மதிப்பிற்குரிய ஐயா/அம்மையீர்,', 'பொருள்:', 'இங்ஙனம்,').
""",
        }[lang]

        prompt = f"""You are the official civic complaint authoring agent for CivicSense Sri Lanka.
Your job is to draft an authoritative, respectful, and legally sound public incident complaint based EXCLUSIVELY on citizen-confirmed facts.

{lang_instruction}

STRICT COMPLAINT AUTHORING RULES:
1. ONLY utilize the facts provided below. NEVER invent dates, incident times, street addresses, property ownership, personal damages, or legal claims.
2. If recipient is marked unverified, address neutrally without claiming unverified legal mandate.
3. NEVER claim an authority is legally liable unless verified statutory jurisdiction is stated.
4. Do NOT exaggerate hazard severity. Describe strictly what the citizen observed and what visual evidence shows.
5. Clearly distinguish observed facts from unverified assumptions.
6. If critical location details are missing, include them explicitly in "missing_information".
7. Return valid JSON matching the exact schema provided.

INCIDENT INFORMATION:
- Incident Category: {safe_category}
- Case Type: {safe_case_type} (public / personal / uncertain)
- Assessed Severity: {safe_severity}
- Citizen-Confirmed Location: {location_str}
- Recipient Department: {recipient_name}
- Statutory Routing Basis: {safe_routing_reason or "General civic triage"}
- Visual Evidence / Observations: {", ".join(safe_evidence) if safe_evidence else "None documented"}
- AI Incident Description: {safe_ai_desc or "N/A"}
- Citizen Details / Notes: {safe_details or "None"}
- Additional Citizen Comments: {safe_comments or "None"}

JSON OUTPUT SCHEMA:
{{
  "subject": "Clear, concise formal subject line",
  "recipient_department": "{recipient_name}",
  "language": "{lang}",
  "greeting": "Formal opening salutation",
  "body": "Complete, structured complaint body text detailing the observed hazard, location, and factual context",
  "incident_summary": "1-2 sentence factual summary of the incident",
  "location_description": "{location_str}",
  "requested_action": "Reasonable request for on-site inspection, triage, or remediation",
  "closing": "Formal closing valediction",
  "missing_information": ["List any missing critical information such as unconfirmed coordinates or missing landmarks"],
  "disclaimer": "This complaint was generated with AI. Please check all details and make corrections before submitting."
}}
"""

        client = self.get_client()
        model = os.getenv("GEMINI_MODEL", self.model_name)

        try:
            response = client.models.generate_content(
                model=model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.2,
                ),
            )
        except APIError as e:
            logger.error(f"Gemini APIError during complaint generation: {e}")
            raise GeminiComplaintError(f"Gemini API request failed: {e.message or str(e)}")
        except Exception as e:
            logger.error(f"Unexpected error communicating with Gemini API: {e}")
            raise GeminiComplaintError(f"Complaint generation failed: {str(e)}")

        raw_text = (response.text or "").strip()
        if not raw_text:
            raise GeminiComplaintError("Gemini returned empty response for complaint generation.")

        if raw_text.startswith("```json"):
            raw_text = raw_text[7:]
        elif raw_text.startswith("```"):
            raw_text = raw_text[3:]
        if raw_text.endswith("```"):
            raw_text = raw_text[:-3]
        raw_text = raw_text.strip()

        try:
            parsed = json.loads(raw_text)
        except json.JSONDecodeError as e:
            logger.error(f"Failed to decode Gemini JSON response: {e}")
            raise GeminiComplaintError("Gemini produced malformed JSON response.")

        # Merge pre-warnings into missing_information if not already present
        missing_info = parsed.get("missing_information", [])
        if not isinstance(missing_info, list):
            missing_info = [str(missing_info)]
        for w in pre_warnings:
            if w not in missing_info:
                missing_info.append(w)

        try:
            complaint_data = ComplaintData(
                subject=parsed.get("subject", f"Public Incident Report: {req.incident_category}"),
                recipient_department=recipient_name,
                language=ComplaintLanguageEnum(lang),
                greeting=parsed.get("greeting", "Dear Sir/Madam,"),
                body=parsed.get("body", raw_text),
                incident_summary=parsed.get("incident_summary", req.ai_description or req.incident_category),
                location_description=parsed.get("location_description", location_str),
                requested_action=parsed.get("requested_action", "We request an urgent site assessment and necessary remedial action."),
                closing=parsed.get("closing", "Respectfully submitted,"),
                missing_information=missing_info,
                disclaimer="This complaint was generated with AI. Please check all details and make corrections before submitting.",
            )
        except Exception as e:
            logger.error(f"Pydantic validation failed for generated complaint: {e}")
            raise GeminiComplaintError(f"Generated complaint schema validation failed: {str(e)}")

        return complaint_data


complaint_generator = GeminiComplaintGenerator()
