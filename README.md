# CivicSense DEV Head 🇱🇰

> **AI-Powered Sri Lankan Public Incident Reporting & Statutory Routing Platform**

CivicSense is an intelligent public incident triage system that verifies **statutory jurisdiction, road classifications (Class A/B vs Local Authority), and utility boundary demarcation** before submitting civic reports.

---

## Phase 6: Separate Authority Admin Portal (`admin/` on Port 5174)

CivicSense separates public citizen interactions (`frontend/` on port 5173) from official authority triage and statutory review (`admin/` on port 5174).

### Key Features of Authority Admin Portal
- **Independent Vite + React + Tailwind App**: Dedicated build and dev runtime (`http://localhost:5174`) with authority-scoped command palette and triage layout.
- **Authority Officer Authentication**: Role-based access control for provisioned department officers and platform administrators, with backend-verified credentials and stateless session tokens.
- **Live Incident Triage Queue**: Real-time filtering by authority jurisdiction, lifecycle status, severity, and text query.
- **Status Lifecycle Workflow**: In-drawer transitions (`Submitted` → `Routed` → `In Review` → `Investigating` → `Resolved` / `Private Case (Closed)`).
- **Statutory Inspector & Evidence Viewer**: Side-drawer inspection of citizen images, AI classification rationales, statutory citations, and contact details.
- **Department & Legislative Directories**: Interactive views for statutory rules (RDA Act No. 73 of 1981, NWSDB Law No. 2 of 1974, etc.) and departmental SLA directories.

---

## Phase 5: Email Integration & Complaint Submission (Gmail API)

In Phase 5, CivicSense enables citizens to securely dispatch their approved civic complaints directly to verified government department email addresses using the official Google Gmail API with OAuth 2.0 authorization.

### Core Capabilities & Safety Guarantees
- **Official Gmail API Client**: Direct integration via `google-api-python-client` and `google-auth-oauthlib`. No SMTP or third-party mailing proxies.
- **Backend Token Encryption at Rest**: Sensitive OAuth refresh tokens and credentials are encrypted at rest using AES-128-CBC + HMAC-SHA256 (`cryptography.fernet.Fernet`). Tokens are never sent to the frontend or exposed in logs.
- **Statutory Verified Recipient Enforcement**: The backend revalidates the target against the Firestore `departments` collection, requiring `verification_status: "verified"` and a valid official email. Arbitrary recipient addresses, unverified departments, and unrouted/manual review tickets are strictly rejected.
- **Citizen-in-the-Loop Confirmation**: Emails are never dispatched automatically on page load or upon approval. The citizen must preview the email and click "Send Complaint", which opens an explicit confirmation dialog:
  > *"You are about to send this complaint to [department name] at [verified email address]. Do you want to continue?"*
- **Unicode Support (English, Sinhala, Tamil)**: Full UTF-8 RFC 2822 MIME message formatting preserving Sinhala (`සිංහල`) and Tamil (`தமிழ்`) scripts without text corruption or silent modifications.
- **Idempotency & Rate Limiting**: Enforces a per-user rate limit (5 sends/minute) and idempotency keys to prevent accidental duplicate dispatches.
- **Submission Tracking & Audit Ledger**: Tracks lifecycle states (`draft` → `approved` → `sending` → `sent` / `failed`), stores the Gmail Message ID upon successful creation, and displays submission records in the "My Reports" page.
- **Development Mode Graceful Fallback**: If Google Cloud OAuth credentials are not set, the app continues running in development mode. The UI indicates that Gmail is disconnected, allows email preview, and provides configuration instructions without simulating fake transmissions.

---

### Google Cloud OAuth 2.0 Setup Guide

To enable live Gmail dispatch via OAuth 2.0, follow these steps in Google Cloud Console:

#### 1. Enable the Gmail API
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Select your project (or create a new one, e.g. `civicsense-lk`).
3. In the sidebar, navigate to **APIs & Services > Library**.
4. Search for **Gmail API** and click **Enable**.

#### 2. Configure the OAuth Consent Screen
1. Navigate to **APIs & Services > OAuth consent screen**.
2. Select **User Type**:
   - Choose **External** (standard for testing with citizen Google accounts) or **Internal** (if using Google Workspace).
3. Fill in App Information:
   - App name: `CivicSense Sri Lanka`
   - User support email: Select your email
   - Developer contact email: Select your email
4. Click **Save and Continue** to advance to **Scopes**.
5. Click **Add or Remove Scopes** and add:
   - `https://www.googleapis.com/auth/gmail.send` *(Send emails on your behalf)*
   - `openid` *(Associate you with your Google account)*
   - `https://www.googleapis.com/auth/userinfo.email` *(View your email address)*
6. Advance to **Test Users**:
   - In "Testing" publishing status, add the Gmail addresses you will use for testing.
7. Click **Save and Continue**.

#### 3. Create OAuth 2.0 Web Client Credentials
1. In the sidebar, navigate to **APIs & Services > Credentials**.
2. Click **+ Create Credentials > OAuth client ID**.
3. Set Application type: **Web application**.
4. Set Name: `CivicSense Web Client`.
5. Under **Authorized JavaScript origins**, add:
   ```
   http://localhost:5173
   ```
6. Under **Authorized redirect URIs**, add:
   ```
   http://localhost:8000/api/v1/email/oauth/callback
   ```
7. Click **Create**. Google will provide a **Client ID** and **Client Secret**.

#### 4. Configure Backend Environment Variables
1. Generate a secure Fernet token encryption key:
   ```bash
   python3 -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
   ```
2. Update `backend/.env` with your credentials:
   ```env
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret
   GOOGLE_REDIRECT_URI=http://localhost:8000/api/v1/email/oauth/callback
   GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY=your-generated-fernet-key
   ```

---

### How to Connect Gmail & Send Complaints
1. **Report Incident**: Report road damage, water leaks, or civic hazards and click **Confirm Incident Location**.
2. **Review AI Draft**: Under "Official Complaint Draft", review the multilingual letter in English, Sinhala, or Tamil. Click **Approve Complaint**.
3. **Open Email Review**: Scroll down to the **"Review & Send Official Email"** card.
4. **Connect Gmail**:
   - Click the blue **"Connect Gmail"** button.
   - A Google OAuth popup will open requesting permission to send emails from your account.
   - Upon granting consent, the popup closes automatically and the UI indicates **"Connected: your.email@gmail.com"**.
5. **Preview Email**: Click **"Preview Email"** to inspect the verified recipient, statutory act citations, and MIME subject/body.
6. **Dispatch Complaint**: Click **"Send Complaint"**, confirm the statutory dialog, and receive a permanent **Gmail Message ID** confirming delivery.

---

## Phase 4: AI-Powered Multilingual Complaint Generation

In Phase 4, CivicSense adds an AI-powered complaint drafting and citizen review workflow using the official Google Gen AI Python SDK (`google-genai`).

### Key Capabilities
- **Multilingual Official Correspondence**: Generates formal complaints in **English (`en`)**, **Sinhala (`si`)**, and **Tamil (`ta`)** based strictly on citizen-confirmed incident details, visual evidence, and verified department routing.
- **Verified Directory Enforcement**: Recipient departments are resolved exclusively from the Firestore `departments` collection on the backend. `data/departments.json` is only an initial seed; unverified departments or missing recommendations produce neutral triage drafts without falsely addressing an official recipient.
- **Non-Hallucination Guardrails**: Never invents incident dates, street addresses, legal liabilities, or damages; surfaces missing location/department details in `missing_information`.
- **Citizen-in-the-Loop Persistence**: Drafts are persisted with `original_ai_subject` / `original_ai_body` preserved alongside citizen edits, with status transitions (`draft` → `edited` → `approved`) and strict `user_id` ownership checks.

### Environment Setup
Set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, default `gemini-2.5-flash`) in `backend/.env`:
```env
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
```

### Firebase Authentication Setup (Email/Password & Google Sign-In)
1. Enable **Email/Password** and **Google** sign-in providers in the Firebase Console (or deploy `firebase.json` with `npx -y firebase-tools@latest deploy --only auth`), and ensure `localhost` is listed under **Authentication > Settings > Authorized domains**.
2. Copy `frontend/.env.example` to `frontend/.env` and fill in your Firebase Web App credentials:
```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```
3. Citizens can sign in at `/login` using Email/Password or Google; their Firebase `uid` is used as `user_id` for complaint ownership.

### Sinhala & Tamil Generation Quality Limitations
- **Idiomatic Administrative Register**: While prompts instruct natural Sri Lankan government correspondence (`රාජ්‍ය ලිපි ආකෘතිය` / `அரச நிர்வாகக் கடிதம்`), LLM outputs in Sinhala and Tamil may occasionally use slightly literal phrasing or overly formal/archaic terms compared to a human administrative officer.
- **Mixed-Script & Technical Terms**: Road names, GPS coordinates, and statutory act citations may appear in English/Latin script within Sinhala or Tamil complaint bodies when no standardized localized equivalent exists.
- **Mandatory Citizen Review**: Citizens should always review and edit the generated Sinhala or Tamil text before approving or copying it for official submission.

---

## Phase 3: Location Confirmation & Smart Department Routing

In Phase 3, CivicSense introduces an interactive citizen-in-the-loop location calibration system paired with a **deterministic statutory routing engine** implemented strictly in Python.

### Core Architecture Principles
1. **No LLM Routing Decisions**: Gemini Vision is strictly restricted to describing visual image evidence. It is never permitted to independently decide which government department owns the incident.
2. **Citizen-in-the-Loop Geolocation**: Browser GPS and image data are treated as advisory. The citizen must calibrate the map pin on the carriageway and click "Confirm Incident Location" before statutory routing can run.
3. **Statutory Road Hierarchy**:
   - **Class A & Class B National Highways** (e.g. A1, A2, Galle Road, Kandy Road, Marine Drive, High Level Road) ➜ **Road Development Authority (RDA)** per RDA Act No. 73 of 1981.
   - **Class C & Class D Provincial Roads** (e.g. C105 Pagoda Road) ➜ **Provincial Road Development Authority (WPRDA)** per Provincial Councils Act No. 42 of 1987.
   - **Municipal By-Roads & Lanes** (e.g. Flower Road, Bambalapitiya Lane) ➜ **Local Councils (CMC / UC / PS)** per Municipal Councils Ordinance No. 29 of 1947.
4. **Utility Boundary Demarcation**:
   - **Public Distribution Mains** ➜ **National Water Supply & Drainage Board (NWSDB)** per NWSDB Act No. 2 of 1974.
   - **Domestic Post-Meter Plumbing** ➜ Flagged as `personal_case`; government dispatch is blocked; citizen receives guidance on domestic stopcock shutoff and private plumbing repair.
5. **Unverified Contact Safeguarding**:
   - Unverified department records are flagged and require manual review.
   - Contact details are withheld from automated transmission to prevent misdirection.

---

## Phase 2: Gemini AI Multimodal Image Analysis

Powered by the official Google Gen AI Python SDK (`google-genai`) using models such as `gemini-2.5-flash`:
- **Strict Visual Grounding**: Describes only what is visible in the photo.
- **Boundary Demarcation Check**: Determines whether damage is public infrastructure, private property, or uncertain.
- **Safety**: Treats images as evidence, not definitive proof. Never invents addresses or department targets.

---

## API Specifications

### Public Site Content
```http
GET /api/v1/site-content/{content_key}
```
- Returns a public content document from the Firestore `site_content` collection (for example `faqs` or `emergency_guidance`).
- JSON files in `data/` provide initial seed documents only. At startup, missing documents and fields are added to Firestore; existing database values are preserved.

### 1. Deterministic Department Routing Endpoint
```http
POST /api/v1/incidents/route
```
*(Also available at `/api/incidents/route`)*

- **Payload (`RouteIncidentRequest`)**:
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

- **Response (`RouteIncidentResponse`)**:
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

### 2. Multimodal Image Analysis Endpoint
```http
POST /api/v1/incidents/analyze-image
```
- Accepts multipart form data with image file (JPG, JPEG, PNG, WEBP max 10MB).
- Returns structured visual analysis matching `ImageAnalysisResponse`.

### 3. Multilingual Complaint Generation & Persistence Endpoints
```http
POST /api/v1/complaints/generate
```
- Generates a structured formal complaint in `en`, `si`, or `ta` (`GenerateComplaintRequestV2` -> `GenerateComplaintResponseV2`) and persists a `draft` record.
- Enforces backend department verification (`verified`, `unverified`, or `manual_review`) and rejects unsupported language codes (`400`).

```http
GET /api/v1/complaints/{complaint_id}?user_id=<user_id>
PATCH /api/v1/complaints/{complaint_id}
POST /api/v1/complaints/{complaint_id}/approve
```
- Retrieves, edits (`draft` -> `edited`, preserving original AI draft), and approves (`approved`) persisted complaints with strict `user_id` / `X-User-Id` ownership verification (`403` on unauthorized access).

### 4. Gmail Integration & Complaint Dispatch Endpoints (Phase 5)
```http
GET /api/v1/email/connection-status
GET /api/v1/email/connect
GET /api/v1/email/oauth/callback
POST /api/v1/email/disconnect
```
- Manages user Gmail connection state, initiates CSRF-protected OAuth 2.0 authorization, encrypts tokens with Fernet, and manages account disconnect.

```http
GET /api/v1/complaints/{complaint_id}/email-preview?user_id=<user_id>
POST /api/v1/complaints/{complaint_id}/send
GET /api/v1/complaints/{complaint_id}/submissions
GET /api/v1/submissions
```
- Previews the verified RFC 2822 email payload and blocking reasons, verifies explicit confirmation and idempotency before dispatch, executes send via the official Gmail API, and retrieves audit submission logs.

---

## Project Structure

```
CivicSense/
├── frontend/                     # React 18 + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/           # UI kit, ImageAnalysisCard, LocationPicker, ComplaintEditor, EmailReviewCard
│   │   ├── pages/                # ReportIncidentPage, Dashboard, MyReports, Departments, Analytics
│   │   ├── layouts/              # MainLayout (public) & DashboardLayout (sidebar)
│   │   ├── services/             # Axios API Client & TypeScript types
│   │   └── i18n/                 # Localization (English & Sinhala)
│   ├── package.json              # Managed via pnpm (Leaflet, Lucide, Tailwind)
│   ├── vite.config.ts
│   └── tailwind.config.js
│
├── backend/                      # Python 3.12 FastAPI application
│   ├── app/
│   │   ├── api/                  # API endpoints (/v1/incidents, /v1/complaints, /v1/email)
│   │   ├── ai/                   # GeminiImageAnalyzer (Google Gen AI SDK) & GeminiClient
│   │   ├── routing/              # Deterministic statutory routing engine (engine.py)
│   │   ├── services/             # IncidentService, ComplaintService, EmailService
│   │   ├── database/             # Store factory, in-memory store & Firestore adapter (firestore_store.py)
│   │   └── models/               # Pydantic models (Department, ComplaintRecord, ComplaintSubmissionRecord, etc.)
│   ├── pyproject.toml            # uv project configuration
│   ├── uv.lock                   # uv lockfile
│   ├── main.py                   # FastAPI entrypoint
│   ├── requirements.txt
│   ├── .env.example
│   └── .env
│
├── data/
│   ├── departments.json          # Authoritative departments (RDA, WPRDA, CMC, NWSDB, CEB, DMC, Police)
│   └── routing_rules.json        # Statutory rules with priorities, patterns & legislative acts
│
├── docs/
│   └── architecture.md           # System topology, legal rules, AI flow, email & Firestore architecture
│
├── tests/
│   ├── test_backend.py              # Core backend integration tests (6 tests)
│   ├── test_image_analysis.py       # Gemini multimodal analysis tests
│   ├── test_routing_engine.py       # Deterministic routing engine test suite (12 tests)
│   ├── test_complaint_generator.py  # Multilingual complaint generation & security tests (10 tests)
│   ├── test_email_service.py        # Gmail OAuth, security, Unicode & dispatch tests (19 tests)
│   └── test_firestore_store.py      # Cloud Firestore adapter & store factory tests (5 tests)
│
├── firestore.rules               # Production Cloud Firestore Security Rules
├── firebase.json                 # Firebase project configuration (Firestore & Auth)
├── graphify-out/                 # Knowledge graph generated by graphify
└── README.md
```

---

## Persistent Storage: Google Cloud Firestore

CivicSense requires Google Cloud Firestore for all non-test backend runs. Automated tests use an in-memory store when `ENVIRONMENT=test`; the application does not silently fall back to local memory.

### Storage Modes
- **Cloud Firestore**: Set `USE_FIRESTORE=true` and `GOOGLE_APPLICATION_CREDENTIALS` in `backend/.env` to the path of a service-account JSON file. The backend does not fall back to Application Default Credentials (ADC).
- **Local Firebase Emulator**: Set `FIRESTORE_EMULATOR_HOST=localhost:8080`; the backend still requires a service-account JSON file.
- **Automated tests**: The test configuration sets `ENVIRONMENT=test`, which selects the in-memory test store.

### Environment Configuration (`backend/.env`)
```env
# Database Storage (required outside tests)
USE_FIRESTORE=true
ENVIRONMENT=development
GOOGLE_APPLICATION_CREDENTIALS=/absolute/path/to/service-account.json
# Optional; defaults to project_id in the service-account JSON.
FIRESTORE_PROJECT_ID=
FIRESTORE_DATABASE_ID=(default)
# FIRESTORE_EMULATOR_HOST=localhost:8080
```

### Security Rules (`firestore.rules`)
All Firestore collections are protected by declarative rules enforcing:
- Public read-only access for authoritative directories (`departments`, `routing_rules`).
- Public read with authenticated ownership update controls for `incidents`.
- Strictly owner-only access for citizen complaint drafts (`complaints`) and dispatch receipts (`complaint_submissions`).
- Zero client access for sensitive collections (`user_tokens`, `oauth_states`, `audit_logs`).

---

## Development & Testing Commands

### Backend (`uv`)
```bash
cd backend

# Run automated test suite (71 passing tests)
uv run pytest ../tests

# Run development server
uv run uvicorn main:app --reload --port 8000
```

### Frontend (`pnpm` - Citizen Portal on Port 5173)
```bash
cd frontend

# Install dependencies
pnpm install

# Run Vite development server
pnpm dev

# Build production bundle
pnpm build
```

### Admin Portal (`pnpm` - Authority Triage Portal on Port 5174)
```bash
cd admin

# Install dependencies
pnpm install

# Run Vite development server
pnpm dev

# Build production bundle
pnpm build
```

### Monorepo Root Commands
```bash
pnpm run dev:frontend   # Launches Citizen Portal (http://localhost:5173)
pnpm run dev:admin      # Launches Authority Admin Portal (http://localhost:5174)
pnpm run build          # Builds both citizen and admin production bundles
```

---

## Containerization & Google Cloud Run Deployment

CivicSense provides dedicated production Dockerfiles for deploying the backend and frontend independently to Google Cloud Run.

### 1. Backend Service (`backend/Dockerfile`)
Built with Python 3.12-slim and Astral `uv` for minimal image size and fast startup:
- Listens on dynamic Cloud Run port (`${PORT:-8080}`)
- Executes as an unprivileged container user (`civicsense`)
- Bundles statutory datasets at `/app/data/`

**Deploy Backend to Cloud Run:**
```bash
gcloud run deploy civicsense-backend \
  --source backend \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 8080 \
  --min-instances 0 \
  --max-instances 10 \
  --concurrency 80 \
  --memory 512Mi \
  --cpu 1 \
  --set-env-vars ENVIRONMENT=production,USE_FIRESTORE=true,FIRESTORE_PROJECT_ID=<PROJECT_ID>,REQUIRE_FIREBASE_AUTH=true,ALLOWED_ORIGINS=https://<FRONTEND_CLOUD_RUN_URL>,GOOGLE_REDIRECT_URI=https://<BACKEND_CLOUD_RUN_URL>/api/v1/email/oauth/callback \
  --set-secrets GEMINI_API_KEY=gemini-api-key:latest,GOOGLE_CLIENT_ID=google-client-id:latest,GOOGLE_CLIENT_SECRET=google-oauth-secret:latest,GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY=fernet-encryption-key:latest
```

### 2. Frontend Service (`frontend/Dockerfile`)
Multi-stage build with Node 20 and Alpine Nginx:
- Stage 1: Builds Vite SPA assets with `pnpm`
- Stage 2: Serves static assets with `nginx:1.27-alpine`
- Dynamic `${PORT}` substitution via `frontend/nginx.conf.template`
- SPA client routing fallback to `/index.html` with immutable `/assets/` caching

**Deploy Frontend to Cloud Run:**
```bash
gcloud run deploy civicsense-frontend \
  --source frontend \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 8080 \
  --min-instances 0 \
  --max-instances 10 \
  --concurrency 250 \
  --memory 256Mi \
  --cpu 1 \
  --set-build-env-vars VITE_API_BASE_URL="https://<BACKEND_CLOUD_RUN_URL>/api",VITE_FIREBASE_API_KEY="<API_KEY>",VITE_FIREBASE_AUTH_DOMAIN="<PROJECT_ID>.firebaseapp.com",VITE_FIREBASE_PROJECT_ID="<PROJECT_ID>",VITE_FIREBASE_STORAGE_BUCKET="<PROJECT_ID>.firebasestorage.app",VITE_FIREBASE_MESSAGING_SENDER_ID="<SENDER_ID>",VITE_FIREBASE_APP_ID="<APP_ID>"
```
