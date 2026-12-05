from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


class SeverityLevel(str, Enum):
    LOW = "Low"
    MODERATE = "Moderate"
    HIGH = "High"
    CRITICAL = "Critical"


class IncidentStatus(str, Enum):
    SUBMITTED = "Submitted"
    ROUTED = "Routed"
    IN_REVIEW = "In Review"
    INVESTIGATING = "Investigating"
    RESOLVED = "Resolved"
    PRIVATE_CASE = "Private Case (Closed)"


class Department(BaseModel):
    id: str
    name: str
    name_si: Optional[str] = ""
    name_ta: Optional[str] = ""
    description: Optional[str] = ""
    official_email: Optional[str] = ""
    official_phone: Optional[str] = ""
    official_website: Optional[str] = None
    category: Optional[str] = ""
    ministry: Optional[str] = ""
    contact_email: Optional[str] = ""
    escalation_email: Optional[str] = None
    hotline: Optional[str] = ""
    phone: Optional[str] = ""
    website: Optional[str] = None
    jurisdiction: str
    supported_incident_categories: List[str] = Field(default_factory=list)
    verification_status: str = "verified"
    source_url: Optional[str] = None
    response_sla_hours: int = 48
    active_cases: int = 0


class AuthorityRoutingResult(BaseModel):
    authority_id: str
    authority_name: str
    department_name: str
    authority_email: str
    authority_phone: str
    jurisdiction_type: str
    is_private_property: bool
    statutory_basis: str
    jurisdiction_reasoning: str
    recommended_action: str


class GeminiAnalysisResult(BaseModel):
    issue_type: str
    category: str
    is_private_property: bool
    detected_elements: List[str]
    severity: SeverityLevel
    confidence_score: float
    context_analysis: str
    recommended_action: str
    recommended_authority_name: str
    routing_reasoning: str


class AnalyzeIncidentRequest(BaseModel):
    location: str
    citizen_notes: Optional[str] = ""
    is_private_compound: Optional[bool] = False
    image_base64: Optional[str] = None


class IncidentReportCreate(BaseModel):
    title: str
    category: str
    description: str
    location: str
    coordinates: Optional[str] = None
    severity: SeverityLevel = SeverityLevel.MODERATE
    is_private_property: bool = False
    target_authority_id: Optional[str] = None
    target_authority_name: Optional[str] = None
    target_authority_email: Optional[str] = None
    citizen_name: str = "Anonymous Citizen"
    citizen_phone: Optional[str] = None
    citizen_email: Optional[str] = None
    image_url: Optional[str] = None


class IncidentReport(BaseModel):
    id: str
    reference_id: str
    title: str
    category: str
    description: str
    location: str
    coordinates: Optional[str] = None
    severity: SeverityLevel
    status: IncidentStatus
    is_private_property: bool
    target_authority_id: Optional[str] = None
    target_authority_name: Optional[str] = None
    target_authority_email: Optional[str] = None
    citizen_name: str
    citizen_phone: Optional[str] = None
    citizen_email: Optional[str] = None
    statutory_justification: Optional[str] = None
    created_at: str
    updated_at: str


class ComplaintGenerateRequest(BaseModel):
    incident_type: str
    location: str
    authority_name: str
    authority_email: str
    description: str
    severity: str
    citizen_name: Optional[str] = "Concerned Citizen"
    citizen_phone: Optional[str] = "+94 77 123 4567"
    language: Optional[str] = "both"


class ComplaintResponse(BaseModel):
    reference_id: str
    complaint_en: str
    complaint_si: str
    generated_at: str


class HealthStatus(BaseModel):
    status: str
    timestamp: str
    version: str
    environment: str
    gemini_configured: bool
    departments_count: int
    incidents_count: int


# ==========================================
# Phase 2: Gemini Image Analysis Models
# ==========================================

class IncidentCategoryEnum(str, Enum):
    ROAD_DAMAGE = "road_damage"
    WATER_LEAK = "water_leak"
    GARBAGE = "garbage"
    STREETLIGHT = "streetlight"
    DRAINAGE = "drainage"
    POLLUTION = "pollution"
    INFRASTRUCTURE_DAMAGE = "infrastructure_damage"
    OTHER = "other"
    UNKNOWN = "unknown"


class CaseTypeEnum(str, Enum):
    PUBLIC = "public"
    PERSONAL = "personal"
    UNCERTAIN = "uncertain"


class ImageSeverityEnum(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    UNCERTAIN = "uncertain"


class ImageAnalysisData(BaseModel):
    description: str = Field(..., description="What is visibly shown in the image")
    incident_category: IncidentCategoryEnum = Field(..., description="Categorization of the incident")
    case_type: CaseTypeEnum = Field(..., description="Public infrastructure vs personal property or uncertain")
    severity: ImageSeverityEnum = Field(..., description="Estimated severity based strictly on visual evidence")
    visible_evidence: List[str] = Field(default_factory=list, description="List of concrete visible artifacts")
    recommended_next_step: str = Field(..., description="Short pragmatic guidance for citizen")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Confidence score between 0.0 and 1.0")
    requires_location_confirmation: bool = Field(True, description="Always true to prevent hallucinations")
    warnings: List[str] = Field(default_factory=list, description="Observations, uncertainties, or cautions")


class ImageAnalysisResponse(BaseModel):
    success: bool = True
    analysis: ImageAnalysisData


# ==========================================
# Phase 3: Location & Deterministic Routing Models
# ==========================================

class IncidentLocation(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0, description="Latitude in decimal degrees")
    longitude: float = Field(..., ge=-180.0, le=180.0, description="Longitude in decimal degrees")
    road_name: Optional[str] = Field(None, description="Name or classification of the road/street")
    landmark: Optional[str] = Field(None, description="Nearby identifiable landmark or junction")
    citizen_confirmed: bool = Field(False, description="Whether location has been explicitly confirmed by citizen")
    confirmation_timestamp: Optional[str] = Field(None, description="ISO timestamp of citizen confirmation")


class RoutingRule(BaseModel):
    id: str
    incident_category: str
    jurisdiction_type: str
    jurisdiction_identifier: str
    department_id: str
    priority: int = 50
    verification_status: str = "verified"
    source_url: Optional[str] = None
    statutory_act: Optional[str] = None
    description: Optional[str] = None
    match_patterns: List[str] = Field(default_factory=list)


class RouteIncidentRequest(BaseModel):
    incident_category: str = Field(..., description="Incident category (e.g., road_damage, water_leak)")
    case_type: Optional[str] = Field("public", description="public | personal | uncertain")
    location: Optional[IncidentLocation] = Field(None, description="Nested location object")
    # Also support top-level fields for convenience
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    road_name: Optional[str] = None
    landmark: Optional[str] = None
    citizen_confirmed: Optional[bool] = None

    def get_effective_location(self) -> Optional[IncidentLocation]:
        if self.location is not None:
            return self.location
        if self.latitude is not None and self.longitude is not None:
            return IncidentLocation(
                latitude=self.latitude,
                longitude=self.longitude,
                road_name=self.road_name,
                landmark=self.landmark,
                citizen_confirmed=self.citizen_confirmed if self.citizen_confirmed is not None else False,
            )
        return None


class RouteIncidentResponse(BaseModel):
    success: bool = True
    routing_status: str = Field(..., description="routed | personal_case | manual_review_required | insufficient_location")
    recommended_department: Optional[Department] = Field(None, description="Primary recommended authority")
    alternative_departments: List[Department] = Field(default_factory=list, description="Alternative or secondary authorities")
    routing_reason: str = Field(..., description="Statutory justification and rule explanation")
    confidence: float = Field(0.0, ge=0.0, le=1.0, description="Routing certainty confidence score")
    verification_status: str = Field("verified", description="verified | unverified | personal | manual_review")
    requires_manual_review: bool = Field(False, description="Flag indicating human triage needed")
    missing_information: List[str] = Field(default_factory=list, description="List of missing parameters if routing was insufficient")


# ==========================================
# Phase 4: Multilingual AI Complaint Models
# ==========================================

class ComplaintLanguageEnum(str, Enum):
    EN = "en"
    SI = "si"
    TA = "ta"


class ApprovalStatusEnum(str, Enum):
    DRAFT = "draft"
    EDITED = "edited"
    APPROVED = "approved"
    SENDING = "sending"
    SENT = "sent"
    FAILED = "failed"


class SubmissionStatusEnum(str, Enum):
    DRAFT = "draft"
    APPROVED = "approved"
    SENDING = "sending"
    SENT = "sent"
    FAILED = "failed"


class ComplaintSubmissionRecord(BaseModel):
    submission_id: str
    complaint_id: str
    user_id: str
    department_id: str
    recipient_email: str
    gmail_message_id: Optional[str] = None
    submission_timestamp: str
    submission_status: str  # draft | approved | sending | sent | failed
    error_details: Optional[str] = None
    idempotency_key: Optional[str] = None



class ComplaintData(BaseModel):
    subject: str = Field(..., description="Formal subject line of the complaint")
    recipient_department: str = Field(..., description="Designated recipient department name or neutral triage title")
    language: ComplaintLanguageEnum = Field(..., description="Selected ISO language code: en, si, or ta")
    greeting: str = Field(..., description="Culturally and administratively appropriate salutation")
    body: str = Field(..., description="Complete formal complaint body")
    incident_summary: str = Field(..., description="Concise synopsis of the reported issue")
    location_description: str = Field(..., description="Citizen-confirmed location, road, and landmark")
    requested_action: str = Field(..., description="Reasonable statutory or operational action requested")
    closing: str = Field(..., description="Formal sign-off and closing valediction")
    missing_information: List[str] = Field(default_factory=list, description="Critical missing parameters identified")
    disclaimer: str = Field(
        default="This complaint was generated with AI. Please check all details and make corrections before submitting.",
        description="Mandatory citizen review notice"
    )


class GenerateComplaintRequestV2(BaseModel):
    incident_id: Optional[str] = None
    user_id: str = Field("citizen_default", description="Authorizing citizen user ID")
    incident_category: str = Field(..., description="Incident category (e.g. road_damage, water_leak)")
    case_type: str = Field("public", description="public | personal | uncertain")
    ai_description: Optional[str] = None
    incident_details: Optional[str] = None
    visible_evidence: List[str] = Field(default_factory=list)
    severity: str = Field("medium", description="Severity: low | medium | high | uncertain")
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    road_name: Optional[str] = None
    landmark: Optional[str] = None
    department_id: Optional[str] = None
    routing_reason: Optional[str] = None
    language: str = Field("en", description="Target language: en, si, or ta")
    additional_comments: Optional[str] = None


class GenerateComplaintResponseV2(BaseModel):
    success: bool = True
    complaint_id: str
    complaint: ComplaintData
    approval_status: ApprovalStatusEnum = ApprovalStatusEnum.DRAFT
    routing_verification_status: str = Field("verified", description="verified | unverified | manual_review | personal")


class ComplaintRecord(BaseModel):
    complaint_id: str
    user_id: str
    incident_id: Optional[str] = None
    department_id: Optional[str] = None
    language: str
    subject: str
    body: str
    original_ai_subject: str
    original_ai_body: str
    recipient_department: str
    greeting: str
    closing: str
    incident_summary: str
    location_description: str
    requested_action: str
    missing_information: List[str] = Field(default_factory=list)
    disclaimer: str = "This complaint was generated with AI. Please check all details and make corrections before submitting."
    generation_timestamp: str
    last_modified_timestamp: str
    approval_status: ApprovalStatusEnum = ApprovalStatusEnum.DRAFT
    routing_verification_status: str = "verified"
    gmail_message_id: Optional[str] = None
    recipient_email: Optional[str] = None
    submission_history: List[ComplaintSubmissionRecord] = Field(default_factory=list)


class ComplaintUpdateRequest(BaseModel):
    user_id: str = Field("citizen_default", description="Authorizing citizen user ID")
    subject: Optional[str] = None
    body: Optional[str] = None
    approval_status: Optional[ApprovalStatusEnum] = None


class ComplaintApproveRequest(BaseModel):
    user_id: str = Field("citizen_default", description="Authorizing citizen user ID")


# ==========================================
# Phase 5: Gmail Integration & Submission Models
# ==========================================

class GmailConnectionStatusResponse(BaseModel):
    connected: bool
    email: Optional[str] = None
    scopes: List[str] = Field(default_factory=list)
    expiry: Optional[str] = None
    configured: bool = True
    message: Optional[str] = None


class GmailConnectResponse(BaseModel):
    authorization_url: str
    state: str


class SendComplaintRequest(BaseModel):
    user_id: str = Field("citizen_default", description="Authorizing citizen user ID")
    confirm_send: bool = Field(..., description="Explicit confirmation by citizen to send email")
    idempotency_key: Optional[str] = Field(None, description="Client idempotency key to prevent double-submitting")


class SendComplaintResponse(BaseModel):
    success: bool
    complaint_id: str
    submission_id: str
    status: str  # sent | failed
    gmail_message_id: Optional[str] = None
    recipient_email: str
    department_name: str
    sent_at: str
    message: str


class EmailPreviewResponse(BaseModel):
    complaint_id: str
    from_email: Optional[str] = None
    recipient_department: str
    recipient_email: Optional[str] = None
    subject: str
    body: str
    language: str
    approval_status: str
    routing_verification_status: str
    is_connected: bool
    can_send: bool
    blocking_reasons: List[str] = Field(default_factory=list)
    statutory_justification: Optional[str] = None


class AdminLoginRequest(BaseModel):
    email: str
    password: str


class AdminOfficerProfile(BaseModel):
    id: str
    name: str
    email: str
    role: str  # platform_admin | officer | citizen
    department_id: Optional[str] = None
    department_name: Optional[str] = None
    permissions: List[str] = Field(default_factory=list)


class AdminLoginResponse(BaseModel):
    success: bool
    token: str
    officer: AdminOfficerProfile


class OfficerLoginRequest(BaseModel):
    email: str
    password: str


class OfficerProfile(BaseModel):
    id: str
    name: str
    email: str
    role: str  # officer | triage_lead | super_admin
    department_id: Optional[str] = None
    department_name: Optional[str] = None
    permissions: List[str] = Field(default_factory=list)


class OfficerLoginResponse(BaseModel):
    success: bool
    token: str
    officer: OfficerProfile


# ==========================================
# Phase 6: Jurisdictions, Emergency & Audit Models
# ==========================================

class Jurisdiction(BaseModel):
    id: str
    name: str
    name_si: Optional[str] = ""
    name_ta: Optional[str] = ""
    level: str = "local_council"  # national | province | district | local_council | divisional_secretariat
    parent_id: Optional[str] = None
    code: str
    boundary_type: Optional[str] = ""  # national | province | district | municipal_council | urban_council | pradeshiya_sabha
    assigned_departments: List[str] = Field(default_factory=list)
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    is_active: bool = True
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class JurisdictionCreate(BaseModel):
    id: Optional[str] = None
    name: str
    name_si: Optional[str] = ""
    name_ta: Optional[str] = ""
    level: str = "local_council"
    parent_id: Optional[str] = None
    code: str
    boundary_type: Optional[str] = ""
    assigned_departments: List[str] = Field(default_factory=list)
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    is_active: bool = True


class JurisdictionUpdate(BaseModel):
    name: Optional[str] = None
    name_si: Optional[str] = None
    name_ta: Optional[str] = None
    level: Optional[str] = None
    parent_id: Optional[str] = None
    code: Optional[str] = None
    boundary_type: Optional[str] = None
    assigned_departments: Optional[List[str]] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    is_active: Optional[bool] = None


class EmergencyCategoryEnum(str, Enum):
    POLICE = "police"
    MEDICAL = "medical"
    DISASTER = "disaster"
    FIRE = "fire"
    UTILITIES = "utilities"
    CHILD_PROTECTION = "child_protection"
    ROADS = "roads"
    TRAFFIC = "traffic"
    OTHER = "other"


class EmergencyService(BaseModel):
    id: str
    name: str
    name_si: Optional[str] = ""
    name_ta: Optional[str] = ""
    short_code: str
    alternative_numbers: List[str] = Field(default_factory=list)
    category: str = "utilities"
    managing_department_id: Optional[str] = None
    description: Optional[str] = ""
    operating_hours: str = "24/7"
    toll_free: bool = True
    is_active: bool = True
    priority_order: int = 100
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class EmergencyServiceCreate(BaseModel):
    id: Optional[str] = None
    name: str
    name_si: Optional[str] = ""
    name_ta: Optional[str] = ""
    short_code: str
    alternative_numbers: List[str] = Field(default_factory=list)
    category: str = "utilities"
    managing_department_id: Optional[str] = None
    description: Optional[str] = ""
    operating_hours: str = "24/7"
    toll_free: bool = True
    is_active: bool = True
    priority_order: int = 100


class EmergencyServiceUpdate(BaseModel):
    name: Optional[str] = None
    name_si: Optional[str] = None
    name_ta: Optional[str] = None
    short_code: Optional[str] = None
    alternative_numbers: Optional[List[str]] = None
    category: Optional[str] = None
    managing_department_id: Optional[str] = None
    description: Optional[str] = None
    operating_hours: Optional[str] = None
    toll_free: Optional[bool] = None
    is_active: Optional[bool] = None
    priority_order: Optional[int] = None


class AuditLog(BaseModel):
    id: str
    action: str
    actor_type: str = "admin"  # citizen | officer | admin | system
    actor_id: str
    actor_name: Optional[str] = None
    target_type: Optional[str] = None  # incident | complaint | department | routing_rule | jurisdiction | emergency_service
    target_id: Optional[str] = None
    details: Dict[str, Any] = Field(default_factory=dict)
    timestamp: str


class AuditLogCreate(BaseModel):
    action: str
    actor_type: str = "admin"
    actor_id: str
    actor_name: Optional[str] = None
    target_type: Optional[str] = None
    target_id: Optional[str] = None
    details: Dict[str, Any] = Field(default_factory=dict)


class DepartmentCreate(BaseModel):
    id: str
    name: str
    name_si: Optional[str] = ""
    name_ta: Optional[str] = ""
    description: Optional[str] = ""
    official_email: Optional[str] = ""
    official_phone: Optional[str] = ""
    official_website: Optional[str] = None
    category: Optional[str] = ""
    ministry: Optional[str] = ""
    contact_email: Optional[str] = ""
    escalation_email: Optional[str] = None
    hotline: Optional[str] = ""
    phone: Optional[str] = ""
    website: Optional[str] = None
    jurisdiction: str
    supported_incident_categories: List[str] = Field(default_factory=list)
    verification_status: str = "verified"
    source_url: Optional[str] = None
    response_sla_hours: int = 48
    active_cases: int = 0


class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    name_si: Optional[str] = None
    name_ta: Optional[str] = None
    description: Optional[str] = None
    official_email: Optional[str] = None
    official_phone: Optional[str] = None
    official_website: Optional[str] = None
    category: Optional[str] = None
    ministry: Optional[str] = None
    contact_email: Optional[str] = None
    escalation_email: Optional[str] = None
    hotline: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    jurisdiction: Optional[str] = None
    supported_incident_categories: Optional[List[str]] = None
    verification_status: Optional[str] = None
    source_url: Optional[str] = None
    response_sla_hours: Optional[int] = None
    active_cases: Optional[int] = None


class RoutingRuleCreate(BaseModel):
    id: Optional[str] = None
    incident_category: str
    jurisdiction_type: str
    jurisdiction_identifier: str
    department_id: str
    priority: int = 50
    verification_status: str = "verified"
    source_url: Optional[str] = None
    statutory_act: Optional[str] = None
    description: Optional[str] = None
    match_patterns: List[str] = Field(default_factory=list)


class RoutingRuleUpdate(BaseModel):
    incident_category: Optional[str] = None
    jurisdiction_type: Optional[str] = None
    jurisdiction_identifier: Optional[str] = None
    department_id: Optional[str] = None
    priority: Optional[int] = None
    verification_status: Optional[str] = None
    source_url: Optional[str] = None
    statutory_act: Optional[str] = None
    description: Optional[str] = None
    match_patterns: Optional[List[str]] = None





