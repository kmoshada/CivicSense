import os
import json
import logging
from typing import Tuple, Dict, Any, Optional
from google import genai
from google.genai import types
from google.genai.errors import APIError

from app.models.schemas import (
    ImageAnalysisData,
    ImageAnalysisResponse,
    IncidentCategoryEnum,
    CaseTypeEnum,
    ImageSeverityEnum,
)

logger = logging.getLogger("civicsense.ai.image_analyzer")

ALLOWED_MIME_TYPES = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB


class ImageValidationError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class GeminiConfigError(Exception):
    def __init__(self, message: str = "GEMINI_API_KEY is not configured in backend environment."):
        super().__init__(message)
        self.message = message
        self.status_code = 503


class GeminiAnalysisError(Exception):
    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class GeminiImageAnalyzer:
    """
    Official Google GenAI SDK Service for incident visual triage.
    Enforces strict factual ground-truth analysis without hallucinating
    jurisdictions, locations, or responsible authorities.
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
    def validate_image_upload(content_type: Optional[str], size: int, filename: Optional[str] = None):
        """
        Validates content type, extension, and file size (max 10MB).
        """
        if size == 0:
            raise ImageValidationError("Uploaded image file is empty.", status_code=400)

        if size > MAX_FILE_SIZE_BYTES:
            raise ImageValidationError(
                f"File size of {size / (1024 * 1024):.2f} MB exceeds maximum allowed limit of 10 MB.",
                status_code=413,
            )

        # Normalize content type
        normalized_mime = (content_type or "").lower().split(";")[0].strip()
        ext = os.path.splitext(filename or "")[1].lower() if filename else ""

        is_valid_mime = normalized_mime in ALLOWED_MIME_TYPES
        is_valid_ext = ext in [".jpg", ".jpeg", ".png", ".webp"]

        if not is_valid_mime and not is_valid_ext:
            raise ImageValidationError(
                f"Unsupported file type '{content_type or ext}'. Only JPG, JPEG, PNG, and WEBP images are supported.",
                status_code=415,
            )

        # Standardize mime for Gemini Part
        if is_valid_mime:
            resolved_mime = "image/jpeg" if normalized_mime in ["image/jpg", "image/jpeg"] else normalized_mime
        elif ext in [".jpg", ".jpeg"]:
            resolved_mime = "image/jpeg"
        elif ext == ".png":
            resolved_mime = "image/png"
        elif ext == ".webp":
            resolved_mime = "image/webp"
        else:
            resolved_mime = "image/jpeg"

        return resolved_mime

    def analyze_image(self, image_bytes: bytes, mime_type: str) -> ImageAnalysisResponse:
        """
        Performs structured multimodal vision inference on an incident image.
        """
        if not image_bytes or len(image_bytes) == 0:
            raise ImageValidationError("Uploaded image file is empty.", status_code=400)

        client = self.get_client()
        model = os.getenv("GEMINI_MODEL", self.model_name)

        prompt = """
You are the visual evidence analyzer for CivicSense Sri Lanka.
Analyze the provided image with high precision, objectivity, and caution.

STRICT OPERATIONAL GUIDELINES:
1. Describe ONLY what is concretely visible in the image.
2. NEVER invent, guess, or assume an address, street name, GPS coordinates, road ownership, responsible department, or contact details.
3. Distinguish public infrastructure from personal property ONLY when there is clear visual proof:
   - "public": The hazard is clearly in a public space (e.g. active vehicular carriageway, public utility pole along a public street, municipal storm drain).
   - "personal": The hazard is clearly inside a private residence, personal garden, household interior, or downstream of a private domestic meter.
   - "uncertain": There is insufficient visual context to definitively separate public boundary from private property. If in doubt, return "uncertain".
4. Avoid claiming that a specific individual or organization is liable or responsible.
5. Treat the image strictly as evidence, not conclusive legal proof.
6. Return valid JSON matching the exact schema below.

JSON Schema:
{
  "description": "Precise factual description of visible objects and condition",
  "incident_category": "road_damage" | "water_leak" | "garbage" | "streetlight" | "drainage" | "pollution" | "infrastructure_damage" | "other" | "unknown",
  "case_type": "public" | "personal" | "uncertain",
  "severity": "low" | "medium" | "high" | "uncertain",
  "visible_evidence": ["concrete visual feature 1", "concrete visual feature 2"],
  "recommended_next_step": "A short, actionable recommendation for the citizen",
  "confidence": 0.90,
  "requires_location_confirmation": true,
  "warnings": ["Warning note if boundary or visibility is ambiguous"]
}
"""

        try:
            response = client.models.generate_content(
                model=model,
                contents=[
                    types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                    prompt,
                ],
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.1,
                ),
            )
        except APIError as e:
            logger.error(f"Gemini APIError during image analysis: {e}")
            raise GeminiAnalysisError(f"Gemini API request failed: {e.message or str(e)}")
        except Exception as e:
            logger.error(f"Unexpected error during Gemini analysis: {e}")
            raise GeminiAnalysisError(f"Failed to analyze image with Gemini: {str(e)}")

        raw_text = (response.text or "").strip()
        if not raw_text:
            raise GeminiAnalysisError("Gemini returned an empty response.")

        # Clean possible markdown block wrappers if present
        if raw_text.startswith("```json"):
            raw_text = raw_text[7:]
        if raw_text.startswith("```"):
            raw_text = raw_text[3:]
        if raw_text.endswith("```"):
            raw_text = raw_text[:-3]
        raw_text = raw_text.strip()

        try:
            parsed = json.loads(raw_text)
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse Gemini output as JSON: {raw_text}")
            raise GeminiAnalysisError(f"Gemini response could not be parsed as JSON: {e}")

        try:
            # Validate through Pydantic
            analysis_data = ImageAnalysisData(
                description=parsed.get("description", "Image uploaded for analysis"),
                incident_category=parsed.get("incident_category", IncidentCategoryEnum.OTHER),
                case_type=parsed.get("case_type", CaseTypeEnum.UNCERTAIN),
                severity=parsed.get("severity", ImageSeverityEnum.UNCERTAIN),
                visible_evidence=parsed.get("visible_evidence", []),
                recommended_next_step=parsed.get("recommended_next_step", "Confirm location and review authority routing."),
                confidence=float(parsed.get("confidence", 0.5)),
                requires_location_confirmation=True,
                warnings=parsed.get("warnings", []),
            )
            return ImageAnalysisResponse(success=True, analysis=analysis_data)
        except Exception as e:
            logger.error(f"Schema validation error on parsed Gemini response: {e}")
            raise GeminiAnalysisError(f"Gemini output did not match required schema: {e}")


image_analyzer = GeminiImageAnalyzer()
