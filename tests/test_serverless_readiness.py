import os
from pathlib import Path

import pytest

from fastapi.testclient import TestClient

import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from main import app, validate_production_config
from app.database.paths import resolve_data_dir
from app.database.store import get_store_instance
from app.services.email_service import EmailService, GmailConfigError


client = TestClient(app)


def test_resolve_data_dir_honors_env_override(monkeypatch):
    monkeypatch.setenv("DATA_DIR", "/app/data")

    assert resolve_data_dir() == os.path.abspath("/app/data")


def test_production_requires_firestore_without_inmemory_fallback(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("USE_FIRESTORE", "false")

    with pytest.raises(RuntimeError):
        get_store_instance()


def test_production_requires_encryption_key(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY", "")

    with pytest.raises(RuntimeError):
        EmailService()


def test_production_requires_https_redirect_uri(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY", "test-encryption-key")
    monkeypatch.setenv("GOOGLE_REDIRECT_URI", "")

    with pytest.raises(GmailConfigError):
        _ = EmailService().redirect_uri


def test_production_config_fails_fast_without_required_secrets(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("GEMINI_API_KEY", "")
    monkeypatch.setenv("GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY", "")
    monkeypatch.setenv("USE_FIRESTORE", "false")
    monkeypatch.setenv("FIRESTORE_PROJECT_ID", "")

    with pytest.raises(RuntimeError) as exc_info:
        validate_production_config()

    assert "GEMINI_API_KEY" in str(exc_info.value)
    assert "GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY" in str(exc_info.value)


def test_cloud_run_container_files_and_configuration_exist():
    repo_root = Path(__file__).resolve().parents[1]
    required_files = (
        "backend/Dockerfile",
        "backend/.dockerignore",
        "frontend/Dockerfile",
        "frontend/.dockerignore",
        "frontend/nginx.conf.template",
    )

    assert all((repo_root / path).is_file() for path in required_files)

    backend_dockerfile = (repo_root / "backend/Dockerfile").read_text(encoding="utf-8")
    assert "PORT=8080" in backend_dockerfile
    assert "EXPOSE 8080" in backend_dockerfile
    assert "DATA_DIR=/app/data" in backend_dockerfile

    frontend_dockerfile = (repo_root / "frontend/Dockerfile").read_text(encoding="utf-8")
    assert "node:20-alpine" in frontend_dockerfile
    assert "nginx:1.27-alpine" in frontend_dockerfile
    assert "VITE_API_BASE_URL" in frontend_dockerfile
