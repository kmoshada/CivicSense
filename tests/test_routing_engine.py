import pytest
from fastapi.testclient import TestClient
from main import app
from app.routing.engine import routing_engine
from app.models.schemas import RouteIncidentRequest, IncidentLocation

client = TestClient(app)


def test_verified_rda_road_routing():
    """Class A / B National Arterial Highways must route deterministically to RDA."""
    request = RouteIncidentRequest(
        incident_category="road_damage",
        case_type="public",
        location=IncidentLocation(
            latitude=6.8912,
            longitude=79.8562,
            road_name="Galle Road (Route A2)",
            landmark="Near Bambalapitiya Junction, Colombo 04",
            citizen_confirmed=True,
        )
    )
    result = routing_engine.route_incident(request)

    assert result.success is True
    assert result.routing_status == "routed"
    assert result.recommended_department is not None
    assert result.recommended_department.id == "rda"
    assert result.recommended_department.verification_status == "verified"
    assert result.confidence >= 0.90
    assert result.requires_manual_review is False
    assert "Road Development Authority Act No. 73 of 1981" in result.routing_reason


def test_provincial_road_routing():
    """Class C / D connector roads must route deterministically to Provincial RDA (WPRDA)."""
    request = RouteIncidentRequest(
        incident_category="road_damage",
        case_type="public",
        location=IncidentLocation(
            latitude=6.8725,
            longitude=79.8980,
            road_name="Pagoda Road (Route C105)",
            landmark="Near Nugegoda Supermarket Junction",
            citizen_confirmed=True,
        )
    )
    result = routing_engine.route_incident(request)

    assert result.success is True
    assert result.routing_status == "routed"
    assert result.recommended_department is not None
    assert result.recommended_department.id == "wprda"
    assert result.recommended_department.verification_status == "verified"
    assert result.confidence >= 0.85
    assert result.requires_manual_review is False
    assert "Provincial Councils Act No. 42 of 1987" in result.routing_reason


def test_local_authority_road_routing():
    """Minor municipal by-roads and avenues within Colombo ward boundaries must route to CMC."""
    request = RouteIncidentRequest(
        incident_category="road_damage",
        case_type="public",
        location=IncidentLocation(
            latitude=6.9080,
            longitude=79.8640,
            road_name="Flower Road",
            landmark="Opposite Public Library, Colombo 07",
            citizen_confirmed=True,
        )
    )
    result = routing_engine.route_incident(request)

    assert result.success is True
    assert result.routing_status == "routed"
    assert result.recommended_department is not None
    assert result.recommended_department.id == "cmc"
    assert result.recommended_department.verification_status == "verified"
    assert "Municipal Councils Ordinance" in result.routing_reason


def test_public_water_supply_routing():
    """Public mainline water bursts on public road reserves must route to NWSDB."""
    request = RouteIncidentRequest(
        incident_category="water_leak",
        case_type="public",
        location=IncidentLocation(
            latitude=6.9271,
            longitude=79.8612,
            road_name="Main road distribution pavement",
            landmark="Before water meter assembly",
            citizen_confirmed=True,
        )
    )
    result = routing_engine.route_incident(request)

    assert result.success is True
    assert result.routing_status == "routed"
    assert result.recommended_department is not None
    assert result.recommended_department.id == "nwsdb"
    assert result.recommended_department.verification_status == "verified"
    assert "National Water Supply and Drainage Board Act No. 2 of 1974" in result.routing_reason


def test_private_water_leak_demarcation():
    """Domestic plumbing downstream of water meter must be designated as personal case."""
    request = RouteIncidentRequest(
        incident_category="water_leak",
        case_type="personal",
        location=IncidentLocation(
            latitude=6.8344,
            longitude=79.8655,
            road_name="No. 42/3, Temple Road",
            landmark="Domestic garden pipe post_meter",
            citizen_confirmed=True,
        )
    )
    result = routing_engine.route_incident(request)

    assert result.success is True
    assert result.routing_status == "personal_case"
    assert result.recommended_department is None
    assert result.requires_manual_review is False
    assert result.verification_status == "personal"
    assert "stopcock" in result.routing_reason.lower() or "plumber" in result.routing_reason.lower()


def test_unknown_jurisdiction_requires_manual_review():
    """Locations that cannot be mapped to any statutory road class must trigger manual triage."""
    request = RouteIncidentRequest(
        incident_category="road_damage",
        case_type="public",
        location=IncidentLocation(
            latitude=6.9271,
            longitude=79.8612,
            road_name="Unregistered Private Farm Path X99",
            landmark="Unknown jungle boundary",
            citizen_confirmed=True,
        )
    )
    result = routing_engine.route_incident(request)

    assert result.success is True
    assert result.routing_status == "manual_review_required"
    assert result.recommended_department is None
    assert result.requires_manual_review is True
    assert len(result.missing_information) > 0


def test_missing_citizen_confirmation():
    """Unconfirmed locations must halt routing and request explicit citizen confirmation."""
    request = RouteIncidentRequest(
        incident_category="road_damage",
        case_type="public",
        location=IncidentLocation(
            latitude=6.8912,
            longitude=79.8562,
            road_name="Galle Road (Route A2)",
            landmark="Bambalapitiya",
            citizen_confirmed=False,  # Citizen hasn't clicked confirm yet
        )
    )
    result = routing_engine.route_incident(request)

    assert result.success is True
    assert result.routing_status == "insufficient_location"
    assert result.requires_manual_review is True
    assert "citizen_confirmed" in result.missing_information


def test_missing_coordinates():
    """Requests without location coordinates must report insufficient location."""
    request = RouteIncidentRequest(
        incident_category="road_damage",
        case_type="public",
        location=None
    )
    result = routing_engine.route_incident(request)

    assert result.success is True
    assert result.routing_status == "insufficient_location"
    assert result.requires_manual_review is True
    assert "latitude" in result.missing_information


def test_unverified_department_safeguard():
    """Demonstration unverified councils must NOT be dispatched automatically and must require manual review."""
    request = RouteIncidentRequest(
        incident_category="road_damage",
        case_type="public",
        location=IncidentLocation(
            latitude=6.8520,
            longitude=79.8670,
            road_name="Station Road Dehiwala",
            landmark="Near Dehiwala Railway Station",
            citizen_confirmed=True,
        )
    )
    result = routing_engine.route_incident(request)

    assert result.success is True
    assert result.recommended_department is not None
    assert result.recommended_department.id == "dmlmc_demo"
    assert result.recommended_department.verification_status == "unverified"
    assert result.verification_status == "unverified"
    assert result.requires_manual_review is True
    assert "unverified" in result.routing_reason.lower()


def test_coordinates_outside_sri_lanka():
    """Coordinates outside the territorial bounds of Sri Lanka must be flagged for manual review."""
    request = RouteIncidentRequest(
        incident_category="road_damage",
        case_type="public",
        location=IncidentLocation(
            latitude=51.5074,  # London
            longitude=-0.1278,
            road_name="Trafalgar Square",
            landmark="Nelson Column",
            citizen_confirmed=True,
        )
    )
    result = routing_engine.route_incident(request)

    assert result.success is True
    assert result.routing_status == "manual_review_required"
    assert result.requires_manual_review is True
    assert "location_outside_sri_lanka" in result.missing_information


def test_api_route_incident_endpoint():
    """Test the POST /api/v1/incidents/route HTTP API endpoint."""
    payload = {
        "incident_category": "road_damage",
        "case_type": "public",
        "location": {
            "latitude": 6.8912,
            "longitude": 79.8562,
            "road_name": "Galle Road (Route A2)",
            "landmark": "Near Bambalapitiya Junction",
            "citizen_confirmed": True
        }
    }
    response = client.post("/api/v1/incidents/route", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["routing_status"] == "routed"
    assert data["recommended_department"]["id"] == "rda"
    assert data["verification_status"] == "verified"
    assert data["requires_manual_review"] is False
    assert len(data["alternative_departments"]) > 0


def test_api_invalid_coordinates_validation():
    """Test validation failure on out-of-range latitude/longitude (>90 / >180)."""
    payload = {
        "incident_category": "road_damage",
        "case_type": "public",
        "location": {
            "latitude": 150.0,  # Invalid latitude
            "longitude": 79.8562,
            "road_name": "Galle Road",
            "citizen_confirmed": True
        }
    }
    response = client.post("/api/v1/incidents/route", json=payload)
    assert response.status_code == 422  # Pydantic validation error
