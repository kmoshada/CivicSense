import re
import logging
from typing import Dict, Any, Optional, List
from app.models.schemas import (
    AuthorityRoutingResult,
    Department,
    IncidentLocation,
    RouteIncidentRequest,
    RouteIncidentResponse,
)
from app.database.store import store

logger = logging.getLogger("civicsense.routing")


class RoutingEngine:
    """
    Sri Lanka Public Infrastructure Jurisdictional Routing Engine.
    Deterministic statutory routing engine enforcing legislative acts,
    asset boundary demarcation, and verified public authority directories.
    """

    def __init__(self):
        logger.info("Initializing CivicSense Deterministic Routing Engine.")

    def _get_alternatives(self, exclude_dept_id: Optional[str] = None) -> List[Department]:
        """Return alternative verified departments, excluding the primary recommendation."""
        alternatives = []
        for d in store.get_departments():
            if d.id != exclude_dept_id and d.verification_status == "verified":
                alternatives.append(d)
        return alternatives[:3]

    @staticmethod
    def _rules_for_category(category: str) -> List[Dict[str, Any]]:
        return sorted(
            (rule for rule in store.get_routing_rules()
             if str(rule.get("incident_category", "")).lower() == category.lower()),
            key=lambda rule: rule.get("priority", 0),
            reverse=True,
        )

    @staticmethod
    def _matches_patterns(search_text: str, patterns: List[str]) -> bool:
        for pattern in patterns:
            if pattern.startswith("\\b") or "\\" in pattern:
                if re.search(pattern, search_text, re.IGNORECASE):
                    return True
            elif pattern.lower() in search_text:
                return True
        return False

    @staticmethod
    def _personal_case_response(rule: Optional[Dict[str, Any]]) -> RouteIncidentResponse:
        if not rule:
            reason = "This incident is classified as personal property and is not eligible for public-authority dispatch."
        else:
            reason = f"{rule.get('description', '')} Governed by {rule.get('statutory_act', '')}."
            recommended_action = rule.get("recommended_action")
            if recommended_action:
                reason = f"{reason} {recommended_action}"
        return RouteIncidentResponse(
            success=True,
            routing_status="personal_case",
            recommended_department=None,
            alternative_departments=[],
            routing_reason=reason.strip(),
            confidence=0.95,
            verification_status="personal",
            requires_manual_review=False,
            missing_information=[],
        )

    def _manual_review_response(self, reason: str, missing_information: Optional[List[str]] = None) -> RouteIncidentResponse:
        return RouteIncidentResponse(
            success=True,
            routing_status="manual_review_required",
            recommended_department=None,
            alternative_departments=self._get_alternatives(),
            routing_reason=reason,
            confidence=0.3,
            verification_status="manual_review",
            requires_manual_review=True,
            missing_information=missing_information or [],
        )

    def route_incident(self, request: RouteIncidentRequest) -> RouteIncidentResponse:
        """
        Deterministically evaluates incident statutory jurisdiction.
        Strictly executes Python business logic with zero reliance on LLMs.
        """
        logger.info(
            f"Routing evaluation initiated: category={request.incident_category}, "
            f"case_type={request.case_type}"
        )

        effective_location = request.get_effective_location()

        # 1. Location Availability Check
        if effective_location is None:
            logger.warning("Routing failed: missing location coordinates.")
            return RouteIncidentResponse(
                success=True,
                routing_status="insufficient_location",
                recommended_department=None,
                alternative_departments=[],
                routing_reason="Incident location coordinates are missing. Citizen must select an incident location on the map.",
                confidence=0.0,
                verification_status="manual_review",
                requires_manual_review=True,
                missing_information=["latitude", "longitude", "citizen_confirmed"]
            )

        # 2. Coordinate Range Validation
        lat = effective_location.latitude
        lon = effective_location.longitude
        if not (-90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0):
            logger.warning(f"Routing failed: invalid coordinates ({lat}, {lon}).")
            return RouteIncidentResponse(
                success=False,
                routing_status="insufficient_location",
                recommended_department=None,
                alternative_departments=[],
                routing_reason=f"Coordinates ({lat}, {lon}) are out of geographic range (-90 to +90 lat, -180 to +180 lon).",
                confidence=0.0,
                verification_status="manual_review",
                requires_manual_review=True,
                missing_information=["valid_coordinates"]
            )

        # 3. Validate against the configured operating territory.
        routing_config = store.get_site_content("routing_config")
        territory_bounds = routing_config.get("territory_bounds") if routing_config else None
        if not territory_bounds:
            raise RuntimeError("Required routing_config territory_bounds are missing from the database.")
        if not (
            territory_bounds["min_latitude"] <= lat <= territory_bounds["max_latitude"]
            and territory_bounds["min_longitude"] <= lon <= territory_bounds["max_longitude"]
        ):
            logger.warning("Routing check: coordinates (%s, %s) are outside the configured territory.", lat, lon)
            return self._manual_review_response(
                f"Selected coordinates ({lat:.4f}, {lon:.4f}) are outside the configured service territory ({routing_config['territory_name']}).",
                [routing_config["outside_territory_missing_information"]],
            )

        # 4. Citizen Confirmation Check
        if not effective_location.citizen_confirmed:
            logger.info("Routing halted: citizen has not confirmed the location pin.")
            return RouteIncidentResponse(
                success=True,
                routing_status="insufficient_location",
                recommended_department=None,
                alternative_departments=[],
                routing_reason="Incident location has not been confirmed by the citizen. Citizens must verify the map marker before statutory authority routing.",
                confidence=0.2,
                verification_status="manual_review",
                requires_manual_review=True,
                missing_information=["citizen_confirmed"]
            )

        # 5. Category Validity Check
        cat_lower = str(request.incident_category).lower().strip()
        rules = self._rules_for_category(cat_lower)
        if not rules:
            logger.warning("Routing failed: no database rules for category '%s'.", cat_lower)
            return self._manual_review_response(
                f"Incident category '{cat_lower}' has no configured routing rules.",
                ["incident_category"],
            )

        # 6. Case Type: Personal / Private Property Demarcation Check
        case_type_lower = (request.case_type or "public").lower().strip()
        if case_type_lower == "personal":
            private_rule = next(
                (rule for rule in rules if rule.get("jurisdiction_type") == "private_property"),
                None,
            )
            return self._personal_case_response(private_rule)

        # 7. Uncertain Boundary Case Type
        if case_type_lower == "uncertain":
            logger.info("Routing decision: Uncertain case type requires manual review.")
            return self._manual_review_response(
                "The incident boundary is uncertain and requires manual review.",
                ["boundary_demarcation"],
            )

        # 8. Deterministic Pattern & Jurisdiction Matching
        search_text = f"{effective_location.road_name or ''} {effective_location.landmark or ''}".lower()
        for rule in rules:
            patterns = rule.get("match_patterns", [])
            private_keywords = rule.get("private_boundary_keywords", [])
            matched = self._matches_patterns(search_text, patterns)
            matched = matched or any(keyword.lower() in search_text for keyword in private_keywords)
            matched = matched or bool(rule.get("match_without_pattern"))
            if not matched:
                continue

            if rule.get("jurisdiction_type") == "private_property":
                return self._personal_case_response(rule)

            department_id = rule.get("department_id")
            department = store.get_department_by_id(department_id) if department_id else None
            rule_status = rule.get("verification_status", "unverified")
            department_status = department.verification_status if department else "unverified"
            is_unverified = rule_status != "verified" or department_status != "verified"

            if not department:
                return self._manual_review_response(
                    f"Matched routing rule '{rule.get('id')}' has no configured department record.",
                    ["department_record"],
                )

            reason = f"{rule.get('description', '')} Statutorily governed by {rule.get('statutory_act', '')}."
            if is_unverified:
                logger.warning("Unverified department matched: %s.", department_id)
                reason = f"{reason} The configured department record is unverified and requires manual review."

            return RouteIncidentResponse(
                success=True,
                routing_status="manual_review_required" if is_unverified else "routed",
                recommended_department=department,
                alternative_departments=self._get_alternatives(department_id),
                routing_reason=reason.strip(),
                confidence=0.5 if is_unverified else 0.95,
                verification_status="unverified" if is_unverified else "verified",
                requires_manual_review=is_unverified,
                missing_information=["official_authority_verification"] if is_unverified else [],
            )

        logger.warning("No routing rule matched category '%s' and location '%s'.", cat_lower, search_text)
        return self._manual_review_response(
            "No configured routing rule matched the supplied incident category and location.",
            ["jurisdiction_rule"],
        )

    @staticmethod
    def evaluate_jurisdiction(
        category: str,
        location: str,
        is_private_property: bool = False,
        boundary_position: str = "unknown"
    ) -> AuthorityRoutingResult:
        """
        Phase 1 backward-compatible jurisdiction evaluation.
        """
        loc_lower = location.lower()
        category_id = category.strip().lower()
        category_content = store.get_site_content("incident_categories") or {}
        categories = category_content.get("items", [])
        for item in categories:
            if (
                category_id == str(item.get("id", "")).lower()
                or category_id == str(item.get("label", "")).lower()
                or any(str(keyword).lower() in category_id for keyword in item.get("keywords", []))
            ):
                category_id = str(item.get("id", "")).lower()
                break

        rules = RoutingEngine._rules_for_category(category_id)
        search_text = f"{location} {boundary_position}".lower()
        private_requested = is_private_property or boundary_position.strip().lower() == "post_meter"
        private_rule = next(
            (rule for rule in rules if rule.get("jurisdiction_type") == "private_property"),
            None,
        )

        matched_rule = None
        if private_requested and private_rule:
            matched_rule = private_rule
        else:
            for rule in rules:
                patterns = rule.get("match_patterns", [])
                private_keywords = rule.get("private_boundary_keywords", [])
                if (
                    RoutingEngine._matches_patterns(search_text, patterns)
                    or any(str(keyword).lower() in search_text for keyword in private_keywords)
                    or bool(rule.get("match_without_pattern"))
                ):
                    matched_rule = rule
                    break

        if matched_rule:
            department_id = matched_rule.get("department_id")
            department = store.get_department_by_id(department_id) if department_id else None
            is_private = matched_rule.get("jurisdiction_type") == "private_property"
            if is_private:
                recommended_action = matched_rule.get("recommended_action", "")
                if not recommended_action:
                    recommended_action = ""
                return AuthorityRoutingResult(
                    authority_id=department_id or "",
                    authority_name=matched_rule.get("jurisdiction_type", "").replace("_", " "),
                    department_name=matched_rule.get("jurisdiction_type", "").replace("_", " "),
                    authority_email="",
                    authority_phone="",
                    jurisdiction_type=matched_rule.get("jurisdiction_type", ""),
                    is_private_property=True,
                    statutory_basis=matched_rule.get("statutory_act", ""),
                    jurisdiction_reasoning=matched_rule.get("description", ""),
                    recommended_action=recommended_action,
                )
            if department:
                return AuthorityRoutingResult(
                    authority_id=department.id,
                    authority_name=department.name,
                    department_name=department.name,
                    authority_email=department.official_email or department.contact_email or "",
                    authority_phone=department.hotline or department.official_phone or department.phone or "",
                    jurisdiction_type=matched_rule.get("jurisdiction_type", ""),
                    is_private_property=False,
                    statutory_basis=matched_rule.get("statutory_act", ""),
                    jurisdiction_reasoning=matched_rule.get("description", ""),
                    recommended_action=matched_rule.get("recommended_action", ""),
                )

        return AuthorityRoutingResult(
            authority_id="manual_review",
            authority_name="Manual review required",
            department_name="Unassigned",
            authority_email="",
            authority_phone="",
            jurisdiction_type="",
            is_private_property=False,
            statutory_basis="",
            jurisdiction_reasoning="No configured routing rule matched the supplied category and location.",
            recommended_action="Submit the incident for manual review.",
        )


routing_engine = RoutingEngine()
