import sys
import os
from fastapi.testclient import TestClient

# Ensure backend path is importable
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from main import app
from app.database.store import store

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "version" in data
    assert data["departments_count"] >= 6

def test_departments_list():
    response = client.get("/api/departments")
    assert response.status_code == 200
    depts = response.json()
    dept_ids = [d["id"] for d in depts]
    assert "rda" in dept_ids
    assert "cmc" in dept_ids
    assert "nwsdb" in dept_ids

def test_incident_categories_come_from_configured_store():
    response = client.get("/api/v1/site-content/incident_categories")
    assert response.status_code == 200
    content = response.json()
    assert content["key"] == "incident_categories"
    assert any(item["id"] == "road_damage" for item in content["items"])

def test_missing_site_content_is_not_silently_substituted():
    response = client.get("/api/v1/site-content/not-configured")
    assert response.status_code == 404

def test_case_1_rda_road_routing():
    response = client.post("/api/evaluate-routing", data={
        "category": "Road Infrastructure",
        "location": "Galle Road (Route A2), Bambalapitiya, Colombo 04",
        "is_private_property": False
    })
    assert response.status_code == 200
    data = response.json()
    assert data["authority_id"] == "rda"
    assert "Road Development Authority" in data["authority_name"]
    assert "Act No. 73" in data["statutory_basis"]

def test_case_2_private_water_leak_routing():
    response = client.post("/api/evaluate-routing", data={
        "category": "Water & Sanitation",
        "location": "No. 42/3, Temple Road, Mount Lavinia",
        "is_private_property": True,
        "boundary_position": "post_meter"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["authority_id"] == "private_case"
    assert data["is_private_property"] is True
    assert "NWSDB" in data["jurisdiction_reasoning"]

def test_complaint_generation():
    response = client.post("/api/generate-complaint", json={
        "incident_type": "Road Infrastructure",
        "location": "Galle Road (Route A2), Colombo 04",
        "authority_name": "Road Development Authority (RDA)",
        "authority_email": "dge@rda.gov.lk",
        "description": "Severe asphalt pothole in lane 2",
        "severity": "High"
    })
    assert response.status_code == 200
    data = response.json()
    assert "CS-LK-" in data["reference_id"]
    assert "Road Development Authority" in data["complaint_en"]
    assert "මාර්ග සංවර්ධන අධිකාරිය" in data["complaint_si"]

def test_incident_creation_and_retrieval(monkeypatch):
    monkeypatch.setenv("REQUIRE_AUTH", "false")
    create_res = client.post("/api/incidents", json={
        "title": "Broken Streetlight on Marine Drive",
        "category": "Energy & Power",
        "description": "Overhead street lamp blinking rapidly near railway crossing",
        "location": "Marine Drive, Kollupitiya",
        "severity": "Moderate",
        "citizen_name": "Test Citizen"
    })
    assert create_res.status_code == 201
    created = create_res.json()
    assert "CS-LK-" in created["reference_id"]

    get_res = client.get(f"/api/incidents/{created['reference_id']}")
    assert get_res.status_code == 200
    assert get_res.json()["title"] == "Broken Streetlight on Marine Drive"


def test_admin_login_and_verify():
    store.save_admin_profile({
        "id": "test_admin",
        "name": "Test Administrator",
        "email": "admin@civicsense.gov.lk",
        "role": "platform_admin",
        "department_id": None,
        "department_name": "Test Department",
        "password": "test-admin-password",
    })
    store.save_admin_profile({
        "id": "test_rda_officer",
        "name": "Test Officer",
        "email": "rda.officer@rda.gov.lk",
        "role": "officer",
        "department_id": "rda",
        "department_name": "Road Development Authority",
        "password": "test-officer-password",
    })

    # Valid platform admin login
    login_res = client.post("/api/v1/admin/login", json={
        "email": "admin@civicsense.gov.lk",
        "password": "test-admin-password"
    })
    assert login_res.status_code == 200
    login_data = login_res.json()
    assert login_data["success"] is True
    assert "token" in login_data
    assert login_data["officer"]["role"] in ("platform_admin", "super_admin")
    assert "platform:manage" in login_data["officer"]["permissions"]

    # Verify session token
    token = login_data["token"]
    verify_res = client.get("/api/v1/admin/verify", headers={"Authorization": f"Bearer {token}"})
    assert verify_res.status_code == 200
    verify_data = verify_res.json()
    assert verify_data["email"] == "admin@civicsense.gov.lk"
    assert verify_data["role"] in ("platform_admin", "super_admin")

    # Valid officer login via /api/v1/officer/login
    officer_res = client.post("/api/v1/officer/login", json={
        "email": "rda.officer@rda.gov.lk",
        "password": "test-officer-password"
    })
    assert officer_res.status_code == 200
    off_data = officer_res.json()
    assert off_data["success"] is True
    assert off_data["officer"]["department_id"] == "rda"
    assert "incidents:view_assigned" in off_data["officer"]["permissions"]

    # Verify officer token
    off_token = off_data["token"]
    off_verify = client.get("/api/v1/officer/verify", headers={"Authorization": f"Bearer {off_token}"})
    assert off_verify.status_code == 200
    assert off_verify.json()["department_id"] == "rda"

    # Invalid login
    bad_login = client.post("/api/v1/admin/login", json={
        "email": "admin@civicsense.gov.lk",
        "password": "wrongpassword"
    })
    assert bad_login.status_code == 401


def test_routing_rules_endpoint():
    response = client.get("/api/v1/routing-rules")
    assert response.status_code == 200
    rules = response.json()
    assert len(rules) >= 5
    rule_ids = [r["id"] for r in rules]
    assert "RULE_RDA_NATIONAL_HIGHWAY" in rule_ids
    assert "RULE_CMC_MUNICIPAL_ROADS" in rule_ids

def test_incident_filtering(monkeypatch):
    monkeypatch.setenv("REQUIRE_AUTH", "false")
    # Create incident for filtering test
    client.post("/api/incidents", json={
        "title": "Severe Asphalt Failure on Baseline Road",
        "category": "Roads & Highways",
        "description": "Deep asphalt trench causing risk",
        "location": "Baseline Road, Colombo 09",
        "severity": "High",
        "citizen_name": "Perera",
        "target_authority_id": "rda",
        "target_authority_name": "Road Development Authority (RDA)"
    })

    # Query all
    all_res = client.get("/api/incidents")
    assert all_res.status_code == 200
    all_incidents = all_res.json()
    assert len(all_incidents) >= 1

    # Filter by department
    rda_res = client.get("/api/incidents?department_id=rda")
    assert rda_res.status_code == 200
    for inc in rda_res.json():
        assert inc["target_authority_id"].lower() == "rda"

    # Filter by search
    search_res = client.get("/api/incidents?search=Asphalt")
    assert search_res.status_code == 200
    for inc in search_res.json():
        assert "asphalt" in (inc["title"] + inc["description"]).lower()

