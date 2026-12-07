import io
import os
import sys

from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from main import app


client = TestClient(app)


def test_unsupported_file_type_is_rejected():
    response = client.post(
        "/api/v1/incidents/analyze-image",
        files={"image": ("document.txt", io.BytesIO(b"Plain text"), "text/plain")},
    )

    assert response.status_code == 415
    assert "Unsupported file type" in response.json()["detail"]


def test_image_exceeding_limit_is_rejected():
    oversized_data = b"0" * (10 * 1024 * 1024 + 1024)
    response = client.post(
        "/api/v1/incidents/analyze-image",
        files={"image": ("oversized.jpg", io.BytesIO(oversized_data), "image/jpeg")},
    )

    assert response.status_code == 413
    assert "exceeds maximum allowed limit of 10 MB" in response.json()["detail"]


def test_empty_image_is_rejected():
    response = client.post(
        "/api/v1/incidents/analyze-image",
        files={"image": ("empty.jpg", io.BytesIO(b""), "image/jpeg")},
    )

    assert response.status_code == 400
    assert "empty" in response.json()["detail"]
