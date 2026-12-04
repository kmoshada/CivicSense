import sys
import os
import io
import json
from unittest.mock import MagicMock, patch
import pytest
from fastapi.testclient import TestClient

# Ensure backend path is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from main import app
from app.ai.image_analyzer import (
    image_analyzer,
    GeminiConfigError,
    GeminiAnalysisError,
    ImageValidationError
)

client = TestClient(app)

# Minimal 1x1 JPEG bytes for testing
DUMMY_JPEG_BYTES = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x01\x00`\x00`\x00\x00\xff\xdb\x00C\x00\x08\x06\x06\x07\x06\x05\x08\x07\x07\x07\t\t\x08\n\x0c\x14\r\x0c\x0b\x0b\x0c\x19\x12\x13\x0f\x14\x1d\x1a\x1f\x1e\x1d\x1a\x1c\x1c $.' \",#\x1c\x1c(7),01444\x1f'9=82<.342\xff\xc0\x00\x0b\x08\x00\x01\x00\x01\x01\x01\x11\x00\xff\xc4\x00\x1f\x00\x00\x01\x05\x01\x01\x01\x01\x01\x01\x00\x00\x00\x00\x00\x00\x00\x00\x01\x02\x03\x04\x05\x06\x07\x08\t\n\x0b\xff\xda\x00\x08\x01\x01\x00\x00?\x00\xbf\x00\xff\xd9"


def test_valid_image_upload():
    """Test 1: Valid image upload returns structured AI analysis."""
    mock_gemini_payload = {
        "description": "Deep asphalt pothole located in the middle of a dual-carriageway road with visible substrate exposure.",
        "incident_category": "road_damage",
        "case_type": "public",
        "severity": "high",
        "visible_evidence": ["asphalt crater", "road lane markings", "vehicular traffic"],
        "recommended_next_step": "Confirm location coordinates to determine RDA or Municipal council jurisdiction.",
        "confidence": 0.94,
        "requires_location_confirmation": True,
        "warnings": ["Hazardous to two-wheeled vehicles"]
    }

    mock_response = MagicMock()
    mock_response.text = json.dumps(mock_gemini_payload)

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    with patch.object(image_analyzer, "get_client", return_value=mock_client):
        files = {"image": ("pothole.jpg", io.BytesIO(DUMMY_JPEG_BYTES), "image/jpeg")}
        response = client.post("/api/v1/incidents/analyze-image", files=files)

        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["analysis"]["incident_category"] == "road_damage"
        assert data["analysis"]["case_type"] == "public"
        assert data["analysis"]["severity"] == "high"
        assert data["analysis"]["confidence"] == 0.94
        assert data["analysis"]["requires_location_confirmation"] is True
        assert len(data["analysis"]["visible_evidence"]) == 3
        assert "asphalt crater" in data["analysis"]["visible_evidence"]


def test_unsupported_file_type():
    """Test 2: Unsupported file type returns HTTP 415."""
    files = {"image": ("document.txt", io.BytesIO(b"Hello world plain text"), "text/plain")}
    response = client.post("/api/v1/incidents/analyze-image", files=files)

    assert response.status_code == 415
    assert "Unsupported file type" in response.json()["detail"]


def test_image_exceeding_10mb():
    """Test 3: Image exceeding 10 MB returns HTTP 413."""
    oversized_data = b"0" * (10 * 1024 * 1024 + 1024)
    files = {"image": ("huge.jpg", io.BytesIO(oversized_data), "image/jpeg")}
    response = client.post("/api/v1/incidents/analyze-image", files=files)

    assert response.status_code == 413
    assert "exceeds maximum allowed limit of 10 MB" in response.json()["detail"]


def test_missing_api_key():
    """Test 4: Missing GEMINI_API_KEY returns HTTP 503."""
    with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
        with patch.object(image_analyzer, "api_key", None):
            files = {"image": ("test.jpg", io.BytesIO(DUMMY_JPEG_BYTES), "image/jpeg")}
            response = client.post("/api/v1/incidents/analyze-image", files=files)

            assert response.status_code == 503
            assert "GEMINI_API_KEY is not configured" in response.json()["detail"]


def test_gemini_api_failure():
    """Test 5: Gemini API failure/exception returns HTTP 502."""
    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = Exception("Google GenAI Connection Timeout or Quota Exceeded")

    with patch.object(image_analyzer, "get_client", return_value=mock_client):
        files = {"image": ("test.jpg", io.BytesIO(DUMMY_JPEG_BYTES), "image/jpeg")}
        response = client.post("/api/v1/incidents/analyze-image", files=files)

        assert response.status_code == 502
        assert "Gemini" in response.json()["detail"]


def test_uncertain_public_private_classification():
    """Test 6: Uncertain boundary evidence correctly returns case_type='uncertain'."""
    mock_gemini_payload = {
        "description": "Water leaking from an exposed pipe section near a perimeter boundary wall.",
        "incident_category": "water_leak",
        "case_type": "uncertain",
        "severity": "medium",
        "visible_evidence": ["puddle of clear water", "exposed plastic pipe", "perimeter wall footing"],
        "recommended_next_step": "Citizen must confirm whether the pipe is before or after the domestic water meter.",
        "confidence": 0.72,
        "requires_location_confirmation": True,
        "warnings": ["Unclear whether pipe is municipal main or domestic connection"]
    }

    mock_response = MagicMock()
    mock_response.text = json.dumps(mock_gemini_payload)

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    with patch.object(image_analyzer, "get_client", return_value=mock_client):
        files = {"image": ("water_leak.png", io.BytesIO(DUMMY_JPEG_BYTES), "image/png")}
        response = client.post("/api/v1/incidents/analyze-image", files=files)

        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["analysis"]["incident_category"] == "water_leak"
        assert data["analysis"]["case_type"] == "uncertain"
        assert data["analysis"]["severity"] == "medium"
        assert "domestic water meter" in data["analysis"]["recommended_next_step"]


def test_empty_image_upload():
    """Test 7: Empty image bytes returns HTTP 400."""
    files = {"image": ("empty.jpg", io.BytesIO(b""), "image/jpeg")}
    response = client.post("/api/v1/incidents/analyze-image", files=files)

    assert response.status_code == 400
    assert "empty" in response.json()["detail"]


def test_alias_route():
    """Test 8: Verify both /api/v1/incidents/analyze-image and /api/incidents/analyze-image work."""
    mock_gemini_payload = {
        "description": "Overflowing waste receptacle on sidewalk",
        "incident_category": "garbage",
        "case_type": "public",
        "severity": "medium",
        "visible_evidence": ["sidewalk", "overflowing garbage bin"],
        "recommended_next_step": "Report to local municipal council solid waste department.",
        "confidence": 0.91,
        "requires_location_confirmation": True,
        "warnings": []
    }
    mock_response = MagicMock()
    mock_response.text = json.dumps(mock_gemini_payload)
    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response

    with patch.object(image_analyzer, "get_client", return_value=mock_client):
        files = {"image": ("garbage.jpg", io.BytesIO(DUMMY_JPEG_BYTES), "image/jpeg")}
        response = client.post("/api/incidents/analyze-image", files=files)
        assert response.status_code == 200
        assert response.json()["analysis"]["incident_category"] == "garbage"
