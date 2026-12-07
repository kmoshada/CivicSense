import json
import os
import sys

import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from app.google_credentials import get_service_account_credentials
from app.api.auth import _firebase_audience


def _write_service_account_file(path):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    private_key_pem = private_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    ).decode("ascii")
    path.write_text(
        json.dumps(
            {
                "type": "service_account",
                "project_id": "civicsense-test",
                "private_key_id": "test-key-id",
                "private_key": private_key_pem,
                "client_email": "civicsense-test@civicsense-test.iam.gserviceaccount.com",
                "client_id": "123456789",
                "token_uri": "https://oauth2.googleapis.com/token",
            }
        ),
        encoding="utf-8",
    )


def test_loads_credentials_from_service_account_json(tmp_path, monkeypatch):
    key_path = tmp_path / "service-account.json"
    _write_service_account_file(key_path)
    monkeypatch.setenv("GOOGLE_APPLICATION_CREDENTIALS", str(key_path))

    credentials = get_service_account_credentials()

    assert credentials.project_id == "civicsense-test"
    assert credentials.service_account_email == (
        "civicsense-test@civicsense-test.iam.gserviceaccount.com"
    )


def test_requires_service_account_json_instead_of_adc(monkeypatch):
    monkeypatch.delenv("GOOGLE_APPLICATION_CREDENTIALS", raising=False)

    with pytest.raises(RuntimeError, match="GOOGLE_APPLICATION_CREDENTIALS"):
        get_service_account_credentials()


def test_firebase_auth_uses_service_account_project_id(tmp_path, monkeypatch):
    key_path = tmp_path / "service-account.json"
    _write_service_account_file(key_path)
    monkeypatch.setenv("GOOGLE_APPLICATION_CREDENTIALS", str(key_path))
    monkeypatch.delenv("FIREBASE_PROJECT_ID", raising=False)
    monkeypatch.delenv("FIRESTORE_PROJECT_ID", raising=False)

    assert _firebase_audience() == "civicsense-test"
