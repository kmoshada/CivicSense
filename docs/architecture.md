# CivicSense Architecture & Implementation Guide

## Overview

CivicSense is an intelligent civic triage and department routing platform designed for Sri Lanka. Unlike generic object-detection tools, CivicSense operates on **statutory jurisdiction verification, asset boundaries, and public authority accountability**.

```
                           +---------------------------+
                           |  Citizen / Mobile Web UI  |
                           |  (React + TypeScript +    |
                           |   Tailwind + Leaflet)     |
                           +-------------+-------------+
                                         |
                                         | REST API
                                         v
                           +---------------------------+
                           |      FastAPI Backend      |
                           | (Port 8000 / uv runtime)  |
                           +-------------+-------------+
                                         |
         +-------------------------------+-------------------------------+
         |                               |                               |
         v                               v                               v
+------------------+           +--------------------+           +------------------+
| Deterministic    |           |   Google Gemini    |           |  Department      |
| Routing Engine   |           |   Vision Client    |           |  Ledger & Store  |
| - RDA Act 73     |           | - Multimodal check |           | - Verified /     |
| - WPRDA 1987     |           | - Boundary context |           |   Unverified     |
| - NWSDB Act 2    |           | - Strictly visual  |           | - Ref CS-LK-XXXX |
| - CMC Ordinance  |           |                    |           |                  |
+------------------+           +--------------------+           +------------------+
```

---

## Statutory Routing Rules & Legal Framework

### 1. Road Hierarchy & Administrative Jurisdiction

Sri Lanka's road infrastructure is legally demarcated across three distinct administrative levels:

| Road Classification | Responsible Authority | Statutory Act / Legal Mandate | Handling in CivicSense |
|---|---|---|---|
| **Class A & Class B** (National Arterial Highways, e.g. A1, A2, Galle Road, Kandy Road, Baseline Road, Marine Drive, Expressways) | **Road Development Authority (RDA)** | Road Development Authority Act No. 73 of 1981 | Deterministically routed to RDA. Municipal councils (e.g. CMC) lack legal mandate to resurface national highways. |
| **Class C & Class D** (Provincial connectors, agricultural access, rural-urban links) | **Provincial Road Development Authorities** (e.g., WPRDA for Western Province) | Provincial Councils Act No. 42 of 1987 / Provincial Statutes | Deterministically routed to Provincial RDA. |
| **Municipal By-Roads, Lanes, Avenues, Cross Streets** (Within municipal limits) | **Municipal Councils / Urban Councils / Pradeshiya Sabhas** (e.g. CMC) | Municipal Councils Ordinance No. 29 of 1947 | Deterministically routed to Local Authority Engineering Works. |

### 2. Water Utility Demarcation (NWSDB vs. Private Property)

- **Public Main Distribution Lines**: Mainline bursts, distribution feeder leaks, and ruptured pipes situated on public road reserves before consumer meters belong strictly to the **National Water Supply and Drainage Board (NWSDB)** under the National Water Supply and Drainage Board Act No. 2 of 1974 (Emergency Hotline: 1939).
- **Post-Meter Domestic Plumbing**: Leaks occurring on private property or downstream of customer water meters are private homeowner responsibilities. Under NWSDB Customer By-Laws, utility crews cannot be dispatched to private premises. CivicSense blocks improper municipal dispatch, flags the issue as a `personal_case`, and advises the citizen to shut their domestic stopcock and contact a licensed plumber.

### 3. Electrical Infrastructure (CEB)

- Sparking transformers, damaged overhead utility poles, and sagged grid cables fall under the **Ceylon Electricity Board (CEB)** per the Sri Lanka Electricity Act No. 20 of 2009.

### 4. Unverified Contact Safeguarding Principle

- Any department marked with `verification_status: "unverified"` (such as demonstration local authority records like `dmlmc_demo`) is prohibited from receiving automated dispatches.
- Contact emails and phone numbers are withheld from public dispatch until verified by a civic triage officer.
- Responses for unverified authorities always set `requires_manual_review: true` and `verification_status: "unverified"`.

---

## Phase 3 Location Confirmation System

The Location Confirmation workflow ensures that AI visual evidence is calibrated against physical geographic reality:

1. **Browser Geolocation**:
   - Uses the HTML5 Geolocation API with graceful fallback when permissions are denied or timed out.
   - Calculates GPS accuracy radius (`±{accuracy}m`).
   - Browser coordinates are treated as advisory and **never auto-confirmed**.
2. **Interactive Map Picker**:
   - Powered by Leaflet with OpenStreetMap tiles (zero API key dependency for out-of-the-box reliability; Google Maps optional via `VITE_GOOGLE_MAPS_API_KEY`).
   - Draggable pin and click-to-place functionality.
   - Moving the pin immediately invalidates the confirmation flag, prompting the citizen to verify.
3. **Manual Entry & Coordinates**:
   - Explicit inputs for Road Name / Highway Classification and Nearby Landmark / Junction.
   - Direct numerical coordinate inputs for areas without GPS coverage.
4. **Territorial Boundary Enforcement**:
   - The routing engine checks coordinates against the Sri Lankan territorial bounding box (5.8°N - 10.0°N, 79.5°E - 82.1°E). Foreign coordinates are flagged for manual review.
5. **Explicit Confirmation Button**:
   - Requires the citizen to click "Confirm Incident Location" before statutory authority routing can be executed.

---

## API Specifications

### Public Site Content
```http
GET /api/v1/site-content/{content_key}
```
Returns a public content document from the Firestore `site_content` collection. Files under `data/` seed missing documents and fill missing fields at startup; existing Firestore values are preserved and remain the runtime source of truth.

### 1. Deterministic Department Routing
```http
POST /api/v1/incidents/route
```
*(Also accessible via `/api/incidents/route`)*

**Request Payload (`RouteIncidentRequest`):**
```json
{
  "incident_category": "road_damage",
  "case_type": "public",
  "location": {
    "latitude": 6.8912,
    "longitude": 79.8562,
    "road_name": "Galle Road (Route A2)",
    "landmark": "Near Bambalapitiya Junction, Colombo 04",
    "citizen_confirmed": true
  }
}
```

**Response Payload (`RouteIncidentResponse`):**
```json
{
  "success": true,
  "routing_status": "routed",
  "recommended_department": {
    "id": "rda",
    "name": "Road Development Authority (RDA)",
    "official_email": "info@rda.gov.lk",
    "official_phone": "1997",
    "official_website": "https://www.rda.gov.lk",
    "jurisdiction": "Class A (National Arterial Highways) and Class B (Major Roads)...",
    "verification_status": "verified"
  },
  "alternative_departments": [
    { "id": "wprda", "name": "Western Provincial Road Development Authority (WPRDA)" },
    { "id": "cmc", "name": "Colombo Municipal Council (CMC)" }
  ],
  "routing_reason": "National arterial roads classified as Class A (e.g. A1, A2, A3) and Class B across Sri Lanka. Exclusive mandate of the RDA. Statutorily governed by Road Development Authority Act No. 73 of 1981.",
  "confidence": 0.95,
  "verification_status": "verified",
  "requires_manual_review": false,
  "missing_information": []
}
```

### 2. Gemini Multimodal Vision Analysis
```http
POST /api/v1/incidents/analyze-image
```
- Multipart form data containing `image` (JPG, PNG, WEBP, max 10MB).
- Strictly visual description without invented locations or authority assignments.

---

## Phase 4: Multilingual Complaint Generation & Citizen Review

CivicSense integrates the official Google Gen AI Python SDK (`google-genai`) to generate structured formal administrative letters:
- **Languages**: English (`en`), Sinhala (`si`), and Tamil (`ta`).
- **Administrative Tone**: Employs formal Sri Lankan bureaucratic correspondence registers (`රාජ්‍ය ලිපි ආකෘතිය` / `அரச நிர்வாகக் கடிதம்`).
- **Citizen-in-the-Loop Drafting**: Generates drafts without hallucinating missing details; preserves `original_ai_subject` and `original_ai_body` alongside citizen edits.
- **Ownership Security**: Requires matching `user_id` / `X-User-Id` for complaint inspection, editing, and approval.

---

## Phase 5: Gmail Integration & Statutory Complaint Dispatch

CivicSense provides direct, verified complaint transmission to public authorities using the official Google Gmail API with OAuth 2.0 authorization.

```
+----------------------------------------------------------------------------------------------------+
|                                    CITIZEN-IN-THE-LOOP WORKFLOW                                    |
+----------------------------------------------------------------------------------------------------+
  [Citizen Edits Complaint] 
             │
             ▼
  [Clicks "Approve Complaint"] ──> Status: 'approved'
             │
             ▼
  [Opens Email Review Card] ───> Live Recipient Verification & Connection Status Check
             │
             ├──> (Not Connected) ──> [Connect Gmail Popup (OAuth 2.0)] ──> Backend Token Encryption
             │
             ▼
  [Clicks "Send Complaint"]
             │
             ▼
  [Confirmation Modal Dialog] ── "You are about to send this complaint to [Dept] at [Email]. Continue?"
             │
             ▼ (Explicit Confirmation)
  POST /api/v1/complaints/{id}/send
             │
             ├── 1. Rate Limit Check (5 requests / 60 seconds)
             ├── 2. Idempotency Check (Duplicate request prevention)
             ├── 3. Ownership Verification (user_id matches complaint)
             ├── 4. Approval Check (Status must be 'approved')
             ├── 5. Statutory Directory Revalidation (Must be 'verified' & have valid email)
             ├── 6. Token Retrieval & Refresh (Decrypted with Fernet key)
             ├── 7. UTF-8 RFC 2822 MIME Assembly (English / Sinhala / Tamil)
             ├── 8. Gmail API Dispatch (users.messages.send)
             ├── 9. Audit Logging (Zero secrets/credentials logged)
             └── 10. Status Update -> 'sent' with Gmail Message ID
```

### 1. Security & Token Encryption at Rest
- **Fernet Symmetric Encryption**: OAuth refresh and access tokens are encrypted at rest on the backend using 128-bit AES in CBC mode with HMAC SHA256 (`cryptography.fernet.Fernet`), initialized with `GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY`.
- **Zero Token Leakage**: Access tokens, refresh tokens, and client secrets are never sent to the frontend or included in application audit logs.
- **Minimal OAuth Scope**: Requests only `https://www.googleapis.com/auth/gmail.send`, `openid`, and `https://www.googleapis.com/auth/userinfo.email`. CivicSense cannot read citizen inboxes or modify drafts.
- **State Token Validation**: OAuth 2.0 state tokens are stored server-side with a 15-minute TTL to defend against CSRF attacks.

### 2. Statutory Verified Recipient Enforcement
- Recipient email addresses are resolved strictly from the Firestore `departments` collection on the backend.
- The target department must have `verification_status: "verified"`.
- Requests targeting unverified entities (e.g. `dmlmc_demo`), unrouted incidents, or incidents flagged with `requires_manual_review: true` are rejected with HTTP 422 Unprocessable Entity.
- Citizens cannot supply arbitrary target email addresses via API parameters.

### 3. Submission State Machine & Accurate Status Tracking
- **`draft`**: Complaint generated and being edited.
- **`approved`**: Citizen has approved complaint content; ready for preview.
- **`sending`**: Lock acquired; Gmail API call in progress.
- **`sent`**: Successfully dispatched; Gmail Message ID returned and permanently logged.
- **`failed`**: Gmail API or network error encountered; detailed error recorded in audit log.
- **Civic Accountability Disclaimer**: The platform confirms "Email sent successfully" only after Gmail returns a valid message ID. CivicSense explicitly does not claim that the department has opened, acknowledged, or resolved the issue.

### 4. Development Mode Fallback
When `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_SECRET` are omitted:
- Backend reports `configured: false` with clear configuration guidance.
- Frontend shows Gmail as disconnected, allows full email preview with sample metadata, and disables the Send button with an informational dialog.
- No simulated success or fake email transmissions are permitted in production or dev mode.

---

## Persistent Storage Architecture: Cloud Firestore

```
                            +---------------------------------------+
                            |         FastAPI Application           |
                            +-------------------+-------------------+
                                                |
                                                v
                            +---------------------------------------+
                            |     get_store_instance() Factory      |
                            +---------+-----------------------------+
                                      |                             |
                                      v                             v
                    +--------------------+             +--------------------+
                    |    FirestoreStore  |             |    Test Store      |
                    | (all app runtime)  |             | (ENVIRONMENT=test)|
                    +---------+----------+             +--------------------+
                              |
                              v
                    +--------------------+
                    |  Google Cloud      |
                    |  Firestore         |
                    |  (or Local         |
                    |   Emulator)        |
                    +--------------------+
```

### 1. Collections & Data Schemas

| Collection | Document ID | Description | Access & Security Rules |
|---|---|---|---|
| `departments` | `{departmentId}` (e.g. `rda`, `nwsdb`, `cmc`) | Authoritative department ledger | Publicly readable for civic transparency. Disallow all client writes. Auto-seeded from `data/departments.json`. |
| `routing_rules` | `{ruleId}` | Statutory criteria & legislative reference acts | Publicly readable. Disallow all client writes. Auto-seeded from `data/routing_rules.json`. |
| `site_content` | `{contentKey}` | Public UI copy, FAQs, report presets, guidance, and complaint templates | Served through the backend site-content API; JSON seed documents add missing records/fields without overwriting existing Firestore values. |
| `incidents` | `{incidentId}` | Public civic incident reports | Publicly readable. Authenticated creation (`request.auth != null`), creator-only updates (`isOwner`). Client delete disabled. |
| `complaints` | `{complaintId}` | Multilingual complaint drafts & correspondence | Owner-only read, create, and update (`isOwner`). Enforces schema validation and immutability of `user_id` and `generation_timestamp`. |
| `complaint_submissions` | `{submissionId}` | Official dispatch and Gmail tracking records | Submitter-only read (`isOwner`). Disallow all client writes (managed strictly by backend service). |
| `user_tokens` | `{userId}` | Fernet-encrypted OAuth tokens at rest | Disallow all client access (`read, write: false`). Backend service account only. |
| `oauth_states` | `{stateId}` | Ephemeral CSRF validation states | Disallow all client access (`read, write: false`). Backend service account only. |
| `audit_logs` | `{logId}` | Statutory audit logs (redacted of secrets) | Disallow all client access (`read, write: false`). Backend service account only. |

### 2. Cloud Firestore Security Rules (`firestore.rules`)

Production-grade security rules are defined in `firestore.rules`:
- **Default Deny Root**: Any unmapped collection is strictly rejected (`allow read, write: if false;`).
- **Domain Validators**: Strict validators (`isValidIncident`, `isValidComplaint`) enforce schema constraints, field length limits, and enum values on both `create` and `update` actions to eliminate update bypasses and resource exhaustion attacks.
- **Immutable Fields**: `areImmutableFieldsUnchanged(['id', 'reference_id', 'created_at', 'user_id'])` guarantees audit integrity.
- **Zero Client Trust for Sensitive Store**: Client applications can never directly access OAuth tokens, CSRF states, or dispatch queues.

### 3. Local Development with Firebase Emulator

For local testing with live Firestore APIs without cloud billing:
```bash
# Start Firebase Local Emulator
firebase emulators:start --only firestore

# In backend/.env:
USE_FIRESTORE=true
FIRESTORE_PROJECT_ID=demo-civicsense-lk
FIRESTORE_EMULATOR_HOST=localhost:8080
```

---

## Complete API Specifications (Phases 1–5)

### Email & Submission Endpoints (Phase 5)

| Endpoint | Method | Description |
|---|---|---|
| `/api/v1/email/connection-status` | `GET` | Returns whether citizen's Gmail account is connected, user email, and backend config status |
| `/api/v1/email/connect` | `GET` | Generates secure Google OAuth 2.0 authorization URL with CSRF state token |
| `/api/v1/email/oauth/callback` | `GET` | Handles OAuth redirect, validates state, securely stores encrypted tokens, closes popup |
| `/api/v1/email/disconnect` | `POST` | Revokes stored user tokens and resets connection state |
| `/api/v1/complaints/{id}/email-preview` | `GET` | Previews RFC 2822 email payload, recipient, and blocking reasons |
| `/api/v1/complaints/{id}/send` | `POST` | Dispatches complaint via Gmail API with explicit confirmation and idempotency |
| `/api/v1/complaints/{id}/submissions` | `GET` | Retrieves full submission history and audit log for a complaint |
| `/api/v1/submissions` | `GET` | Lists all submission records for the authenticated citizen |

---

## Phase 6 Authority Admin Portal (`admin/`)

To separate public citizen reporting from official statutory triage, CivicSense operates two independent frontends communicating with the single unified FastAPI backend:

```
+-----------------------------------+     +-----------------------------------+
|      Citizen Web Portal           |     |     Authority Admin Portal        |
|    frontend/ (Port 5173)          |     |        admin/ (Port 5174)         |
|  - Public incident reporting      |     |  - Official Authority triage      |
|  - Gemini multimodal evidence     |     |  - Role-based officer auth        |
|  - Location calibration           |     |  - Incident workflow transitions  |
|  - Multilingual complaint review  |     |  - Evidence & statutory drawer    |
|  - Citizen Gmail dispatch         |     |  - Department SLA & rules audit   |
+-----------------+-----------------+     +-----------------+-----------------+
                  |                                         |
                  +--------------------+--------------------+
                                       | REST API (CORS enabled for 5173 & 5174)
                                       v
                        +------------------------------+
                        |       FastAPI Backend        |
                        |      backend/ (Port 8000)    |
                        +------------------------------+
```

### Admin Endpoints & Authentication

Provisioned department officers and platform administrators log in using backend-verified credentials. Demo login profiles are not available in the application. The backend issues stateless, Cloud Run-safe tokens with payload validation:

| Endpoint | Method | Description |
|---|---|---|
| `/api/v1/admin/login` | `POST` | Authenticates officer credentials and returns bearer token + profile |
| `/api/v1/admin/verify` | `GET` | Validates admin session token and returns active officer profile |
| `/api/v1/admin/incidents` | `GET` | Lists civic incidents with multi-filters (`department_id`, `status`, `severity`, `search`) |
| `/api/v1/incidents/{id}/status` | `PATCH` | Updates incident workflow state (`Submitted` → `In Review` → `Investigating` → `Resolved` / `Private Case (Closed)`) |
