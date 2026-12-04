import os
import json
from typing import Optional, Dict, Any, List
from app.models.schemas import SeverityLevel

try:
    from google import genai
    from google.genai import types
    GENAI_AVAILABLE = True
except ImportError:
    GENAI_AVAILABLE = False


class GeminiAIService:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY")

    def is_configured(self) -> bool:
        return bool(self.api_key and GENAI_AVAILABLE)

    def analyze_incident_image(
        self,
        image_bytes: bytes,
        mime_type: str,
        location: str,
        notes: str = ""
    ) -> Dict[str, Any]:
        """
        Executes genuine multimodal reasoning via Gemini API.
        Raises an informative error if API key is not configured.
        """
        if not self.is_configured():
            raise ValueError(
                "Gemini API key is not configured. Please set GEMINI_API_KEY in backend/.env "
                "or pass it via settings to enable live multimodal visual analysis."
            )

        client = genai.Client(api_key=self.api_key)
        prompt = f"""
You are the AI visual analyst for CivicSense Sri Lanka.
Citizen reported location: "{location}"
Citizen notes: "{notes}"

Analyze this image and determine:
1. Issue classification (e.g., Pothole, Water Leak, Street Light, Waste)
2. Category
3. Public vs Private Property boundary: Is this inside a private compound/house/garden (post-meter), or public road/space?
4. Visual cues observed
5. Severity: Low, Moderate, High, Critical
6. Confidence score (0.0 - 1.0)
7. Detailed context analysis explaining why this belongs to public infrastructure or private ownership

Return ONLY a valid JSON object matching this schema:
{{
  "issue_type": "string",
  "category": "string",
  "is_private_property": boolean,
  "detected_elements": ["element1", "element2"],
  "severity": "Low" | "Moderate" | "High" | "Critical",
  "confidence_score": 0.95,
  "context_analysis": "string",
  "recommended_action": "string",
  "suggested_authority": "string",
  "statutory_rationale": "string"
}}
"""
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                prompt
            ]
        )

        raw_text = response.text.strip()
        if raw_text.startswith("```json"):
            raw_text = raw_text[7:]
        if raw_text.endswith("```"):
            raw_text = raw_text[:-3]

        return json.loads(raw_text.strip())

gemini_service = GeminiAIService()
