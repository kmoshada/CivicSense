import os
import sys

from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from main import app


client = TestClient(app)


def test_unsupported_language_is_rejected_before_generation():
    response = client.post(
        "/api/v1/complaints/generate",
        json={
            "user_id": "test_user",
            "incident_category": "road_damage",
            "case_type": "public",
            "language": "fr",
        },
    )

    assert response.status_code == 400
    assert "Unsupported language" in response.json()["detail"]
