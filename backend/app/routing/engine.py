import re
import logging
from typing import Dict, Any, Optional, List
from app.models.schemas import (
    AuthorityRoutingResult,
    Department,
    IncidentLocation,
    RouteIncidentRequest,
    RouteIncidentResponse,
    IncidentCategoryEnum,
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

        # 3. Sri Lankan Territorial Boundary Check (Lat: 5.8 - 10.0, Lon: 79.5 - 82.1)
        if not (5.8 <= lat <= 10.0 and 79.5 <= lon <= 82.1):
            logger.warning(f"Routing check: coordinates ({lat}, {lon}) outside Sri Lanka.")
            return RouteIncidentResponse(
                success=True,
                routing_status="manual_review_required",
                recommended_department=None,
                alternative_departments=[],
                routing_reason=(
                    f"Selected coordinates ({lat:.4f}, {lon:.4f}) lie outside the territorial jurisdiction "
                    "of Sri Lanka (5.8°N - 10.0°N, 79.5°E - 82.1°E). CivicSense exclusively routes within "
                    "Sri Lankan statutory authorities."
                ),
                confidence=0.0,
                verification_status="manual_review",
                requires_manual_review=True,
                missing_information=["location_outside_sri_lanka"]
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
        valid_categories = [e.value for e in IncidentCategoryEnum]
        cat_lower = request.incident_category.lower().strip()
        if cat_lower not in valid_categories or cat_lower == "unknown":
            logger.warning(f"Routing failed: unclassified category '{request.incident_category}'.")
            return RouteIncidentResponse(
                success=True,
                routing_status="manual_review_required",
                recommended_department=None,
                alternative_departments=self._get_alternatives(),
                routing_reason=f"Incident category '{request.incident_category}' is unclassified. Deterministic statutory routing requires a verified incident category.",
                confidence=0.0,
                verification_status="manual_review",
                requires_manual_review=True,
                missing_information=["incident_category"]
            )

        # 6. Case Type: Personal / Private Property Demarcation Check
        case_type_lower = (request.case_type or "public").lower().strip()
        if case_type_lower == "personal":
            logger.info("Routing decision: Personal property case. Bypassing public dispatch.")
            reason = (
                "Classified as a private property / personal incident. Public municipal and statutory utility "
                "authorities (RDA, CMC, NWSDB) do not service domestic private assets downstream of demarcation boundaries."
            )
            if "water" in cat_lower:
                reason = (
                    "Private domestic plumbing leak detected (downstream of consumer water meter). Under NWSDB "
                    "Customer By-Laws (Act No. 2 of 1974), public utility repair crews cannot be dispatched to "
                    "private premises. Recommended next step: Immediately close the main domestic stopcock / isolation "
                    "valve and engage a certified private plumber."
                )
            return RouteIncidentResponse(
                success=True,
                routing_status="personal_case",
                recommended_department=None,
                alternative_departments=[],
                routing_reason=reason,
                confidence=0.95,
                verification_status="personal",
                requires_manual_review=False,
                missing_information=[]
            )

        # 7. Uncertain Boundary Case Type
        if case_type_lower == "uncertain":
            logger.info("Routing decision: Uncertain case type requires manual review.")
            return RouteIncidentResponse(
                success=True,
                routing_status="manual_review_required",
                recommended_department=None,
                alternative_departments=self._get_alternatives(),
                routing_reason=(
                    "Boundary demarcation is uncertain (whether public infrastructure or private property). "
                    "Statutory authorities require boundary verification before dispatching maintenance crews. "
                    "Transferred to civic triage officer for manual determination."
                ),
                confidence=0.4,
                verification_status="manual_review",
                requires_manual_review=True,
                missing_information=["boundary_demarcation (public vs private)"]
            )

        # 8. Deterministic Pattern & Jurisdiction Matching
        search_text = f"{effective_location.road_name or ''} {effective_location.landmark or ''}".lower()
        rules = store.routing_rules

        # Sort rules by priority descending
        sorted_rules = sorted(rules, key=lambda r: r.get("priority", 0), reverse=True)

        for rule in sorted_rules:
            rule_cat = rule.get("incident_category", "").lower()
            if rule_cat != cat_lower:
                continue

            patterns = rule.get("match_patterns", [])
            pattern_matched = False

            # For water leaks, if case_type is confirmed public and patterns include "pre_meter" or "main road"
            if cat_lower == "water_leak" and case_type_lower == "public":
                # If explicit private keyword appears in search text, match private
                if any(kw in search_text for kw in ["garden", "kitchen", "inside", "compound", "residence", "post_meter"]):
                    if rule.get("id") == "RULE_PERSONAL_DOMESTIC_WATER":
                        pattern_matched = True
                elif rule.get("id") == "RULE_NWSDB_PUBLIC_MAINS":
                    pattern_matched = True

            if not pattern_matched:
                for pat in patterns:
                    # Check regex or simple substring
                    if pat.startswith("\\b") or "\\" in pat:
                        if re.search(pat, search_text, re.IGNORECASE):
                            pattern_matched = True
                            break
                    else:
                        if pat.lower() in search_text:
                            pattern_matched = True
                            break

            if pattern_matched:
                dept_id = rule.get("department_id")
                if dept_id == "private_case":
                    return RouteIncidentResponse(
                        success=True,
                        routing_status="personal_case",
                        recommended_department=None,
                        alternative_departments=[],
                        routing_reason=f"{rule.get('description')}. Governed by {rule.get('statutory_act')}.",
                        confidence=0.95,
                        verification_status="personal",
                        requires_manual_review=False,
                        missing_information=[]
                    )

                dept = store.get_department_by_id(dept_id)
                rule_status = rule.get("verification_status", "verified")
                dept_status = dept.verification_status if dept else "unverified"

                # Check for UNVERIFIED department safeguard
                if rule_status == "unverified" or dept_status == "unverified":
                    logger.warning(
                        f"Unverified department matched: {dept_id}. Flagging for manual review."
                    )
                    return RouteIncidentResponse(
                        success=True,
                        routing_status="manual_review_required",
                        recommended_department=dept,
                        alternative_departments=self._get_alternatives(dept_id),
                        routing_reason=(
                            f"Matched demonstration local authority rule ({rule.get('statutory_act')}). "
                            f"Department '{dept.name if dept else dept_id}' is an UNVERIFIED record. "
                            "In accordance with statutory safety guidelines, complaints cannot be automatically dispatched "
                            "to unverified contact details. Manual triage officer verification is required."
                        ),
                        confidence=0.5,
                        verification_status="unverified",
                        requires_manual_review=True,
                        missing_information=["official_authority_verification"]
                    )

                # Verified Department Recommendation
                logger.info(f"Verified department matched: {dept_id} via rule {rule.get('id')}.")
                return RouteIncidentResponse(
                    success=True,
                    routing_status="routed",
                    recommended_department=dept,
                    alternative_departments=self._get_alternatives(dept_id),
                    routing_reason=(
                        f"{rule.get('description')} "
                        f"Statutorily governed by {rule.get('statutory_act')}."
                    ),
                    confidence=0.95,
                    verification_status="verified",
                    requires_manual_review=False,
                    missing_information=[]
                )

        # 9. Fallback: If no rule matched the search text
        logger.info(f"No specific rule pattern matched search text '{search_text}'. Evaluating fallback.")

        # Default fallback for public water leaks without specific road pattern -> NWSDB
        if cat_lower == "water_leak" and case_type_lower == "public":
            nwsdb = store.get_department_by_id("nwsdb")
            if nwsdb:
                return RouteIncidentResponse(
                    success=True,
                    routing_status="routed",
                    recommended_department=nwsdb,
                    alternative_departments=self._get_alternatives("nwsdb"),
                    routing_reason="Public water supply issue identified on public road reserve. Statutorily governed by National Water Supply and Drainage Board Act No. 2 of 1974.",
                    confidence=0.90,
                    verification_status="verified",
                    requires_manual_review=False,
                    missing_information=[]
                )

        # For unmatched roads or categories
        logger.warning(f"Jurisdiction unknown for category '{cat_lower}' with location '{search_text}'.")
        return RouteIncidentResponse(
            success=True,
            routing_status="manual_review_required",
            recommended_department=None,
            alternative_departments=self._get_alternatives(),
            routing_reason=(
                f"Location '{search_text or 'unnamed'}' could not be deterministically matched to a verified "
                "statutory jurisdiction (e.g. RDA Class A/B, Provincial Class C/D, or Municipal by-road). "
                "Transferred to civic triage officer for manual jurisdictional determination."
            ),
            confidence=0.3,
            verification_status="manual_review",
            requires_manual_review=True,
            missing_information=["road_hierarchy", "jurisdiction_boundary"]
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
        cat_lower = category.lower()

        # Rule 1: Private Water vs Public Mains
        if ("water" in cat_lower or "pipe" in loc_lower or "leak" in loc_lower) and (
            is_private_property or boundary_position == "post_meter" or "garden" in loc_lower or "house" in loc_lower or "residential" in loc_lower
        ):
            return AuthorityRoutingResult(
                authority_id="private_case",
                authority_name="Private Domestic Repair (Exempt from NWSDB)",
                department_name="Household Maintenance & Licensed Plumber",
                authority_email="N/A - Private Household",
                authority_phone="Emergency Main Valve Shutoff Required",
                jurisdiction_type="Private Domestic Property",
                is_private_property=True,
                statutory_basis="NWSDB Customer Service By-Laws (Act No. 2 of 1974) - NWSDB responsibility terminates at the boundary consumer water meter.",
                jurisdiction_reasoning="This pipe leak is situated on private property downstream of the utility water meter. Submitting this to NWSDB (1939) will cause delay or rejection. The citizen should shut their isolation stopcock and hire a private licensed plumber.",
                recommended_action="Shut off internal stopcock valve. Contact local domestic plumbing service."
            )

        # Rule 2: Public Mains Water Leak
        if "water" in cat_lower or "water leak" in loc_lower or "mains" in loc_lower:
            nwsdb = store.get_department_by_id("nwsdb")
            return AuthorityRoutingResult(
                authority_id="nwsdb",
                authority_name="National Water Supply and Drainage Board (NWSDB)",
                department_name="Emergency Water Distribution Division",
                authority_email=nwsdb.contact_email if nwsdb else "complaints@waterboard.lk",
                authority_phone=nwsdb.hotline if nwsdb else "1939",
                jurisdiction_type="Public Distribution Utility",
                is_private_property=False,
                statutory_basis="National Water Supply and Drainage Board Act No. 2 of 1974.",
                jurisdiction_reasoning="Public water distribution main rupture located on public road reserve before customer meters. Mandated for urgent NWSDB repair gang dispatch.",
                recommended_action="Dispatch emergency repair ticket to NWSDB Call Center (1939)."
            )

        # Rule 3: National Highway (Class A / Class B) vs Municipal Roads
        national_highway_keywords = [
            "a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9",
            "galle road", "kandy road", "negombo road", "high level road",
            "low level road", "baseline road", "marine drive", "kotte road",
            "route a", "route b", "highway"
        ]

        is_national_highway = any(kw in loc_lower for kw in national_highway_keywords)

        if is_national_highway or "rda" in cat_lower:
            rda = store.get_department_by_id("rda")
            return AuthorityRoutingResult(
                authority_id="rda",
                authority_name="Road Development Authority (RDA)",
                department_name="Highway Maintenance Division (Western Province)",
                authority_email=rda.contact_email if rda else "info@rda.gov.lk",
                authority_phone=rda.hotline if rda else "1997",
                jurisdiction_type="Class A/B National Highway",
                is_private_property=False,
                statutory_basis="Road Development Authority Act No. 73 of 1981 - National arterial road infrastructure is the exclusive mandate of the RDA.",
                jurisdiction_reasoning="Verified as a Class A / Class B National Arterial Highway. Municipal Councils (e.g., CMC) lack statutory jurisdiction over carriageway resurfacing on national arterial corridors. Direct escalation to RDA is legally required.",
                recommended_action="Transmit high-priority road remediation notice to RDA Executive Engineer."
            )

        # Rule 4: Local Municipal Road / Municipal Council (CMC / UC)
        cmc = store.get_department_by_id("cmc")
        return AuthorityRoutingResult(
            authority_id="cmc",
            authority_name="Colombo Municipal Council (CMC)",
            department_name="Municipal Engineering Works Division",
            authority_email=cmc.contact_email if cmc else "municipalcommissioner@colombo.mc.gov.lk",
            authority_phone=cmc.hotline if cmc else "1910",
            jurisdiction_type="Municipal By-Road / Local Council Road",
            is_private_property=False,
            statutory_basis="Municipal Councils Ordinance No. 29 of 1947 - Local by-roads, lanes, and municipal drainage belong to local government.",
            jurisdiction_reasoning="Identified as a municipal by-road or local residential avenue falling within municipal council ward boundaries.",
            recommended_action="Submit service request to Municipal Works Engineer."
        )


routing_engine = RoutingEngine()
