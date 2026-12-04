import sys
import os
import json
from unittest.mock import MagicMock, patch
import pytest
from fastapi.testclient import TestClient

# Ensure backend path is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from main import app
from app.ai.complaint_generator import complaint_generator
from app.database.store import store

client = TestClient(app)


def _mock_gemini_client(payload: dict):
    mock_response = MagicMock()
    mock_response.text = json.dumps(payload)
    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response
    return mock_client


def _base_request(**overrides):
    data = {
        "user_id": "citizen_alice",
        "incident_category": "road_damage",
        "case_type": "public",
        "ai_description": "Large pothole on the main carriageway.",
        "incident_details": "Located near the pedestrian crossing.",
        "visible_evidence": ["asphalt crater", "exposed aggregate"],
        "severity": "high",
        "latitude": 6.8912,
        "longitude": 79.8562,
        "road_name": "Galle Road (Route A2)",
        "landmark": "Bambalapitiya Junction",
        "department_id": "rda",
        "routing_reason": "Class A National Highway under RDA Act No. 73 of 1981.",
        "language": "en",
        "additional_comments": "Poses risk to two-wheelers at night.",
    }
    data.update(overrides)
    return data


def test_english_complaint_generation():
    """Test 1: English complaint generation returns structured JSON with verified recipient."""
    mock_payload = {
        "subject": "Formal Report: Road Damage on Galle Road (Route A2)",
        "recipient_department": "Road Development Authority (RDA)",
        "language": "en",
        "greeting": "Dear Sir/Madam,",
        "body": "I am writing to report a high-severity pothole observed on Galle Road (Route A2) near Bambalapitiya Junction.",
        "incident_summary": "High-severity asphalt pothole on Galle Road (Route A2).",
        "location_description": "Road: Galle Road (Route A2), Landmark: Bambalapitiya Junction, Coordinates: 6.89120° N, 79.85620° E",
        "requested_action": "Please arrange an on-site inspection and carriageway repair.",
        "closing": "Respectfully submitted,",
        "missing_information": [],
        "disclaimer": "This complaint was generated with AI. Please check all details and make corrections before submitting.",
    }

    with patch.object(complaint_generator, "get_client", return_value=_mock_gemini_client(mock_payload)):
        res = client.post("/api/v1/complaints/generate", json=_base_request(language="en"))

    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["approval_status"] == "draft"
    assert body["routing_verification_status"] == "verified"
    assert body["complaint"]["language"] == "en"
    assert body["complaint"]["recipient_department"] == "Road Development Authority (RDA)"
    assert body["complaint"]["subject"] == mock_payload["subject"]
    assert body["complaint"]["disclaimer"] == "This complaint was generated with AI. Please check all details and make corrections before submitting."


def test_sinhala_complaint_generation():
    """Test 2: Sinhala complaint generation uses verified Sinhala department title."""
    mock_payload = {
        "subject": "ගාලු පාරේ (A2 මාර්ගය) මාර්ග හානිය පිළිබඳ පැමිණිල්ල",
        "recipient_department": "මාර්ග සංවර්ධන අධිකාරිය (RDA)",
        "language": "si",
        "greeting": "ගරු නිලධාරී තුමනි/තුමියනි,",
        "body": "බම්බලපිටිය මංසන්ධිය අසල ගාලු පාරේ (A2 මාර්ගය) ඇති වී තිබෙන විශාල වළක් පිළිබඳව ඔබගේ අවධානය යොමු කරමි.",
        "incident_summary": "ගාලු පාරේ (A2 මාර්ගය) බරපතල මාර්ග හානියක්.",
        "location_description": "Road: Galle Road (Route A2), Landmark: Bambalapitiya Junction",
        "requested_action": "කරුණාකර ක්ෂේත්‍ර පරීක්ෂණයක් සිදු කර මාර්ගය පිළිසකර කරන ලෙස ඉල්ලා සිටිමි.",
        "closing": "මෙයට විශ්වාසී,",
        "missing_information": [],
    }

    with patch.object(complaint_generator, "get_client", return_value=_mock_gemini_client(mock_payload)):
        res = client.post("/api/v1/complaints/generate", json=_base_request(language="si"))

    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["complaint"]["language"] == "si"
    assert "මාර්ග සංවර්ධන අධිකාරිය" in body["complaint"]["recipient_department"]


def test_tamil_complaint_generation():
    """Test 3: Tamil complaint generation uses verified Tamil department title."""
    mock_payload = {
        "subject": "காலி வீதியில் (A2 பாதை) ஏற்பட்ட வீதி சேதம் குறித்த முறைப்பாடு",
        "recipient_department": "வீதி அபிவிருத்தி அதிகார சபை (RDA)",
        "language": "ta",
        "greeting": "மதிப்பிற்குரிய ஐயா/அம்மையீர்,",
        "body": "பம்பலப்பிட்டி சந்திக்கு அருகில் காலி வீதியில் (A2 பாதை) காணப்படும் ஆபத்தான குழி குறித்து தங்களின் கவனத்திற்கு கொண்டு வருகிறேன்.",
        "incident_summary": "காலி வீதியில் (A2 பாதை) பாரிய வீதி சேதம்.",
        "location_description": "Road: Galle Road (Route A2), Landmark: Bambalapitiya Junction",
        "requested_action": "தயவுசெய்து கள ஆய்வு மேற்கொண்டு வீதியை சீர்செய்யுமாறு கேட்டுக்கொள்கிறேன்.",
        "closing": "இங்ஙனம்,",
        "missing_information": [],
    }

    with patch.object(complaint_generator, "get_client", return_value=_mock_gemini_client(mock_payload)):
        res = client.post("/api/v1/complaints/generate", json=_base_request(language="ta"))

    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["complaint"]["language"] == "ta"
    assert "வீதி அபிவிருத்தி அதிகாரசபை" in body["complaint"]["recipient_department"]


def test_missing_location_information():
    """Test 4: Missing GPS/road/landmark populates missing_information warnings."""
    mock_payload = {
        "subject": "Public Incident Report: Road Damage (Location Incomplete)",
        "recipient_department": "Road Development Authority (RDA)",
        "language": "en",
        "greeting": "Dear Sir/Madam,",
        "body": "A road damage incident was observed, though exact location details were not confirmed.",
        "incident_summary": "Road damage reported without confirmed location.",
        "location_description": "Location not confirmed by citizen",
        "requested_action": "Request citizen follow-up to confirm exact coordinates before dispatch.",
        "closing": "Respectfully submitted,",
        "missing_information": [],
    }

    req = _base_request(latitude=None, longitude=None, road_name=None, landmark=None)
    with patch.object(complaint_generator, "get_client", return_value=_mock_gemini_client(mock_payload)):
        res = client.post("/api/v1/complaints/generate", json=req)

    assert res.status_code == 200
    missing = res.json()["complaint"]["missing_information"]
    assert any("GPS coordinates" in item for item in missing)
    assert any("road name" in item.lower() for item in missing)
    assert any("landmark" in item.lower() for item in missing)


def test_missing_department_recommendation():
    """Test 5: Missing department_id produces neutral triage recipient and manual_review status."""
    mock_payload = {
        "subject": "Public Incident Triage Report: Road Damage",
        "recipient_department": "Competent Local Authority / Triage Desk (Pending Verification)",
        "language": "en",
        "greeting": "To the Triage Officer,",
        "body": "Neutral complaint draft pending statutory department verification.",
        "incident_summary": "Road damage awaiting department assignment.",
        "location_description": "Road: Galle Road (Route A2)",
        "requested_action": "Assign to the appropriate statutory authority after manual review.",
        "closing": "Respectfully submitted,",
        "missing_information": [],
    }

    req = _base_request(department_id=None)
    with patch.object(complaint_generator, "get_client", return_value=_mock_gemini_client(mock_payload)):
        res = client.post("/api/v1/complaints/generate", json=req)

    assert res.status_code == 200
    body = res.json()
    assert body["routing_verification_status"] == "manual_review"
    assert "Triage Desk" in body["complaint"]["recipient_department"]
    assert any("No department recommendation" in w for w in body["complaint"]["missing_information"])


def test_unverified_department_withheld():
    """Test 6: Unverified department (dmlmc_demo) is not addressed directly as an official recipient."""
    mock_payload = {
        "subject": "Public Incident Report Pending Administrative Review",
        "recipient_department": "Competent Public Authority / Manual Review Desk (Unverified Department Withheld)",
        "language": "en",
        "greeting": "To the Administrative Review Desk,",
        "body": "Neutral complaint draft submitted for manual verification.",
        "incident_summary": "Incident routed to an unverified directory entry.",
        "location_description": "Road: Galle Road (Route A2)",
        "requested_action": "Verify the responsible authority before dispatching.",
        "closing": "Respectfully submitted,",
        "missing_information": [],
    }

    req = _base_request(department_id="dmlmc_demo")
    with patch.object(complaint_generator, "get_client", return_value=_mock_gemini_client(mock_payload)):
        res = client.post("/api/v1/complaints/generate", json=req)

    assert res.status_code == 200
    body = res.json()
    assert body["routing_verification_status"] == "unverified"
    assert "Demo Municipal" not in body["complaint"]["recipient_department"]
    assert "Unverified Department Withheld" in body["complaint"]["recipient_department"]


def test_invalid_language_rejected():
    """Test 7: Unsupported language code returns 400 Bad Request."""
    res = client.post("/api/v1/complaints/generate", json=_base_request(language="fr"))
    assert res.status_code == 400
    assert "Unsupported language" in res.json()["detail"]


def test_gemini_api_failure_and_malformed_json():
    """Test 8: Gemini API errors and malformed JSON responses return 502 safely."""
    failing_client = MagicMock()
    failing_client.models.generate_content.side_effect = RuntimeError("Upstream Gemini timeout")

    with patch.object(complaint_generator, "get_client", return_value=failing_client):
        res_err = client.post("/api/v1/complaints/generate", json=_base_request())
    assert res_err.status_code == 502

    malformed_response = MagicMock()
    malformed_response.text = "not valid json {"
    malformed_client = MagicMock()
    malformed_client.models.generate_content.return_value = malformed_response

    with patch.object(complaint_generator, "get_client", return_value=malformed_client):
        res_bad_json = client.post("/api/v1/complaints/generate", json=_base_request())
    assert res_bad_json.status_code == 502
    assert "malformed JSON" in res_bad_json.json()["detail"]


def test_citizen_edited_complaint_persistence():
    """Test 9: Citizen edits persist while preserving original AI draft, then transition to approved."""
    mock_payload = {
        "subject": "Original AI Subject",
        "recipient_department": "Road Development Authority (RDA)",
        "language": "en",
        "greeting": "Dear Sir/Madam,",
        "body": "Original AI body text.",
        "incident_summary": "Pothole on Route A2.",
        "location_description": "Galle Road (Route A2)",
        "requested_action": "Inspect and repair.",
        "closing": "Respectfully submitted,",
        "missing_information": [],
    }

    with patch.object(complaint_generator, "get_client", return_value=_mock_gemini_client(mock_payload)):
        gen_res = client.post("/api/v1/complaints/generate", json=_base_request(user_id="citizen_bob"))
    assert gen_res.status_code == 200
    complaint_id = gen_res.json()["complaint_id"]

    # Edit draft
    patch_res = client.patch(
        f"/api/v1/complaints/{complaint_id}",
        json={
            "user_id": "citizen_bob",
            "subject": "Citizen Edited Subject",
            "body": "Citizen edited body with extra sidewalk details.",
        },
    )
    assert patch_res.status_code == 200
    patched = patch_res.json()
    assert patched["approval_status"] == "edited"
    assert patched["subject"] == "Citizen Edited Subject"
    assert patched["body"] == "Citizen edited body with extra sidewalk details."
    assert patched["original_ai_subject"] == "Original AI Subject"
    assert patched["original_ai_body"] == "Original AI body text."

    # Approve draft
    approve_res = client.post(
        f"/api/v1/complaints/{complaint_id}/approve",
        json={"user_id": "citizen_bob"},
    )
    assert approve_res.status_code == 200
    assert approve_res.json()["approval_status"] == "approved"

    # Fetch persisted record
    get_res = client.get(f"/api/v1/complaints/{complaint_id}", params={"user_id": "citizen_bob"})
    assert get_res.status_code == 200
    assert get_res.json()["approval_status"] == "approved"


def test_unauthorized_complaint_access():
    """Test 10: Users cannot read, edit, approve, or generate complaints for other users."""
    mock_payload = {
        "subject": "Private Draft Subject",
        "recipient_department": "Road Development Authority (RDA)",
        "language": "en",
        "greeting": "Dear Sir/Madam,",
        "body": "Private draft body.",
        "incident_summary": "Pothole.",
        "location_description": "Galle Road",
        "requested_action": "Inspect.",
        "closing": "Respectfully submitted,",
        "missing_information": [],
    }

    with patch.object(complaint_generator, "get_client", return_value=_mock_gemini_client(mock_payload)):
        gen_res = client.post("/api/v1/complaints/generate", json=_base_request(user_id="owner_user"))
    assert gen_res.status_code == 200
    complaint_id = gen_res.json()["complaint_id"]

    # GET without user_id -> 403
    assert client.get(f"/api/v1/complaints/{complaint_id}").status_code == 403

    # GET by another user -> 403
    assert client.get(f"/api/v1/complaints/{complaint_id}", params={"user_id": "attacker_user"}).status_code == 403

    # PATCH by another user -> 403
    assert client.patch(
        f"/api/v1/complaints/{complaint_id}",
        json={"user_id": "attacker_user", "subject": "Hijacked"},
    ).status_code == 403

    # POST approve by another user -> 403
    assert client.post(
        f"/api/v1/complaints/{complaint_id}/approve",
        json={"user_id": "attacker_user"},
    ).status_code == 403

    # POST generate with mismatched X-User-Id header -> 403
    assert client.post(
        "/api/v1/complaints/generate",
        json=_base_request(user_id="owner_user"),
        headers={"X-User-Id": "attacker_user"},
    ).status_code == 403
