# GEMINI.md — CivicSense Developer & Agent Guide

> **CivicSense 🇱🇰**: AI-Powered Sri Lankan Public Incident Reporting & Statutory Routing Platform.  
> This file provides project context, architecture, operational standards, knowledge graph management via `graphify`, and protocols for maintaining documentation under `docs/`.

---

## 1. Project Purpose & Philosophy

CivicSense is an intelligent civic triage and department routing system tailored for Sri Lanka. Unlike generic object-detection tools, CivicSense operates on **statutory jurisdiction verification, asset boundaries, and public authority accountability**.

### Core Problem Solved
1. **Jurisdictional Confusion**: Citizens frequently report road damage on National Highways (Route A1, A2) to municipal councils (e.g., Colombo Municipal Council - CMC) which have no legal mandate to repair them, or report domestic water leaks to the National Water Supply and Drainage Board (NWSDB), wasting public resources.
2. **Boundary Demarcation**: Determining whether an incident is public infrastructure or private property requires contextual evaluation (e.g., a burst main before the meter vs. domestic plumbing downstream of the water meter).
3. **Citizen-in-the-Loop & Safe Dispatch**:
   - Gemini Vision describes visible evidence without hallucinating GPS, street addresses, or responsible authorities.
   - Incidents are classified into `case_type: "public" | "personal" | "uncertain"`.
   - Citizens must calibrate and approve AI findings before formal complaint generation.
   - Complaints are formatted in both English and Sinhala (සිංහල).
   - Tickets are never automatically dispatched without citizen approval.

---

## 2. Project Structure & Monorepo Layout

```
CivicSense/
├── frontend/                     # React 18 + TypeScript + Vite + Tailwind CSS (Port 5173)
│   │                             # Contains BOTH:
│   │                             # 1. Citizen Portal (Public & Citizen Dashboard)
│   │                             # 2. Statutory Authority Officer Console (/officer/* RBAC)
│   ├── src/
│   │   ├── components/           # Reusable UI kit (Card, Button, Badge) + ImageAnalysisCard
│   │   ├── contexts/             # AuthContext (Citizen Firebase) & OfficerAuthContext (Officer RBAC)
│   │   ├── pages/                # Citizen pages (Report, Track, Departments, Analytics, etc.)
│   │   │   └── officer/          # Officer pages (OfficerLoginPage, OfficerDashboard, Settings, etc.)
│   │   ├── layouts/              # MainLayout (public), DashboardLayout (citizen), OfficerLayout (officer console)
│   │   ├── services/             # Axios apiClient, imageAnalysis API service, officerApi
│   │   └── i18n/                 # Localization (English & Sinhala dictionaries)
│   ├── Dockerfile                # Frontend Cloud Run container (Node 20 build + Nginx Alpine)
│   ├── .dockerignore             # Frontend Docker ignore rules
│   ├── nginx.conf.template       # Cloud Run dynamic $PORT Nginx SPA template
│   ├── package.json              # Managed via pnpm
│   ├── vite.config.ts            # Vite config (proxies /api to backend:8000, port 5173)
│   └── tailwind.config.js        # Civic SaaS palette (Slate, Sky, Emerald)
│
├── admin/                        # React 18 + TypeScript + Vite + Tailwind CSS (Platform Admin Portal - Port 5174)
│   │                             # Dedicated STRICTLY for Platform Superadmins & National Operations
│   ├── src/
│   │   ├── components/           # Badge, Button, Card, IncidentDetailDrawer
│   │   ├── contexts/             # AdminAuthContext (Platform Superadmin & Triage Director sessions)
│   │   ├── layouts/              # AdminLayout (Platform operations sidebar, scope filter, backend status)
│   │   ├── pages/                # AdminDashboard, AdminDepartments, AdminAnalytics, AdminRoutingRules, AdminSettings, AdminLoginPage
│   │   └── services/             # adminApi client (incident triage, status updates, auth)
│   ├── package.json              # Managed via pnpm (separate scripts & dependencies)
│   ├── vite.config.ts            # Vite config (proxies /api to backend:8000, port 5174)
│   └── tailwind.config.js        # Authority Command palette (Slate, Sky, Blue, Emerald)
│
├── backend/                      # Python 3.12 FastAPI application (Port 8000)
│   ├── app/
│   │   ├── api/                  # API routes (endpoints.py: /api/v1/incidents/analyze-image)
│   │   ├── ai/                   # GeminiImageAnalyzer (Google Gen AI SDK) & GeminiClient
│   │   ├── routing/              # Statutory jurisdiction evaluation engine (engine.py)
│   │   ├── services/             # IncidentService & ComplaintService
│   │   ├── database/             # In-memory store (store.py) & civic ledger
│   │   └── models/               # Pydantic v2 schemas and enums (schemas.py)
│   ├── Dockerfile                # Backend Cloud Run container (Python 3.12 + uv)
│   ├── .dockerignore             # Backend Docker ignore rules
│   ├── pyproject.toml            # uv project configuration
│   ├── uv.lock                   # uv lockfile
│   ├── main.py                   # FastAPI entrypoint (CORS, router inclusion, health checks)
│   ├── requirements.txt          # Python dependencies
│   ├── .env.example              # Environment variables template
│   └── .env                      # Local runtime environment variables
│
├── data/                         # Statutory authoritative data
│   ├── departments.json          # Department ledger (RDA, CMC, NWSDB, CEB, DMC, Police)
│   └── routing_rules.json        # Statutory criteria & legislative reference acts
│
├── docs/                         # Project architecture & statutory documentation
│   ├── architecture.md           # System topology, legal rules (RDA Act, NWSDB Act), AI flow
│   └── gcp_services_and_cloud_run.md # GCP/Firebase inventory & Cloud Run serverless audit
│
├── ui-handoff/                   # Standalone UI reference & redesign handoff snapshots
│   ├── README.md                 # Master UI route-to-file matrix
│   ├── 01-design-system/         # Tailwind config, index.html, index.css, i18n translations
│   ├── 02-ui-primitives/         # Badge, Button, Card, Dialog, Input
│   ├── 03-layouts/               # MainLayout & DashboardLayout
│   ├── 04-feature-components/    # ImageAnalysisCard, LocationPicker, DepartmentRecommendationCard, ComplaintEditor, EmailReviewCard
│   └── 05-pages/                 # All 9 routed pages + manifests
│
├── Dockerfile                    # Cloud Run production container build
├── .dockerignore                 # Excludes dev/test/handoff artifacts from container context
│
├── tests/                        # Automated test suites
│   ├── test_backend.py           # Core backend integration tests (health, routing, complaints)
│   └── test_image_analysis.py    # Gemini multimodal vision mock tests (14 tests total)
│
├── graphify-out/                 # Knowledge graph generated by graphify
│   ├── graph.html                # Interactive force-directed knowledge graph viewer
│   ├── graph.json                # GraphRAG node-link JSON data
│   └── GRAPH_REPORT.md           # Graph metrics, communities, god nodes, and audit report
│
├── README.md                     # Public README & setup guide
├── GEMINI.md                     # Developer & agent instructions (this document)
└── .gitignore                    # Git exclusions
```

---

## 3. Development Workflow & Commands

### Backend (`uv` package manager)
Always manage Python dependencies and run tests using `uv`:
```bash
cd backend

# Install dependencies into virtual environment
uv sync

# Run development server
uv run uvicorn main:app --reload --port 8000

# Run test suite
uv run pytest ../tests
```

### Frontend (`pnpm` - Citizen Portal & Statutory Officer Console on Port 5173)
```bash
cd frontend

# Install dependencies
pnpm install

# Run Vite development server (port 5173)
pnpm dev

# Build for production
pnpm build
```
- **Public Citizen Portal**: `http://localhost:5173` (Citizen incident reporting, image analysis, AI complaint drafting, status tracking)
- **Statutory Officer Console (RBAC)**: `http://localhost:5173/officer/login` (Departmental officers: RDA, CMC, NWSDB, CEB, Triage Lead)

### Admin Portal (`pnpm` - Platform Operations Portal on Port 5174)
```bash
cd admin

# Install dependencies
pnpm install

# Run Vite development server (port 5174)
pnpm dev

# Build for production
pnpm build
```
- **Platform Administrator Portal**: `http://localhost:5174` (Platform Superadmin and National Operations oversight)

### Root Monorepo Commands (`package.json`)
You can also launch servers from the root workspace:
```bash
pnpm run dev:frontend   # Starts Citizen & Officer Portal on http://localhost:5173
pnpm run dev:admin      # Starts Platform Administrator Portal on http://localhost:5174
pnpm run build          # Builds both frontend and admin applications
```

---

## 4. Knowledge Graph Management (`graphify`)

CivicSense uses `graphify` to index codebase AST relationships, architectural rules, and semantic connections into a navigable knowledge graph with Leiden community clustering.

### Python Interpreter Resolution
Always use the Python environment configured by graphify:
```bash
$(cat graphify-out/.graphify_python)
```

### Common Commands
- **Full Graph Rebuild**:
  ```bash
  /graphify .
  # or
  graphify .
  ```
- **Incremental Graph Update (Run after modifying/adding/deleting files)**:
  ```bash
  /graphify update .
  # or
  graphify update .
  ```
- **Export / Re-render HTML Visualization**:
  ```bash
  graphify export html
  ```
- **Query the Knowledge Graph**:
  ```bash
  graphify query "<question>"
  graphify path "<source_node>" "<target_node>"
  graphify explain "<concept_or_function>"
  ```

### Graph Artifacts
- **Interactive Graph**: [graph.html](file:///home/km/Developments/CivicSense/graphify-out/graph.html) — Open in any browser without needing a web server.
- **Audit Report**: [GRAPH_REPORT.md](file:///home/km/Developments/CivicSense/graphify-out/GRAPH_REPORT.md) — Contains community hubs, god nodes, betweenness bridges, and cross-module gaps.
- **Raw Graph Data**: [graph.json](file:///home/km/Developments/CivicSense/graphify-out/graph.json) — GraphRAG-ready node and edge representation.

---

## 5. Documentation Maintenance Protocols (`docs/`)

Whenever changes are made to the codebase, APIs, statutory rules, or architecture, follow these rules to update `docs/`:

### 1. When to Update `docs/`
- **New Statutory Rules**: When adding departments or routing logic (e.g. Ceylon Electricity Board [CEB] grid failures, Disaster Management Centre [DMC] landslide hazards, Urban Development Authority [UDA] building violations), update [docs/architecture.md](file:///home/km/Developments/CivicSense/docs/architecture.md) with:
  - Applicable Parliamentary Act / Legal Ordinance.
  - Demarcation boundary criteria (e.g., utility pole vs. domestic meter).
  - Emergency contact details and routing priority.
- **API Changes**: When modifying endpoints, request/response models, or error codes, update the API Specifications in both [README.md](file:///home/km/Developments/CivicSense/README.md) and [docs/architecture.md](file:///home/km/Developments/CivicSense/docs/architecture.md).
- **Component Architecture Changes**: If introducing new services (e.g. SMS notification gateways, GIS geocoding, database persistence), update the system diagram in [docs/architecture.md](file:///home/km/Developments/CivicSense/docs/architecture.md).

### 2. Documentation Structure Standard
- Keep documentation modular in `docs/`:
  - `docs/architecture.md`: High-level system topology, routing rules, and AI multimodal flow.
  - `docs/gcp_services_and_cloud_run.md`: Active GCP/Firebase services inventory and Google Cloud Run serverless readiness audit.
  - Future docs (e.g., `docs/api.md`, `docs/statutory_rules.md`, `docs/deployment.md`) should follow standard Markdown with GitHub-style alerts (`> [!NOTE]`, `> [!IMPORTANT]`).
- Keep `data/departments.json` and `data/routing_rules.json` in sync with any statutory claims made in `docs/`.

### 3. Post-Update Verification Checklist
After updating code or documentation:
1. Run backend tests: `cd backend && uv run pytest ../tests`
2. Run frontend build: `cd frontend && pnpm build`
3. Run graph update: `graphify update .` (or `/graphify update .`)
4. Verify graph health and export HTML: `graphify export html`

---

## 6. Serverless Architecture Rules (Google Cloud Run Mandatory Standard)

**Every** code, configuration, dependency, API, and infrastructure change in CivicSense MUST be designed to run cleanly in a **stateless, horizontally scaled, scale-to-zero serverless environment (Google Cloud Run)**. Do not introduce patterns that assume a single long-lived VM or persistent local server.

### Mandatory Rules for All Future Changes

1. **Zero Instance-Local Mutable State**:
   - Never rely on Python in-memory dictionaries, module globals, or local caches to store mutable user/request state across requests (e.g., sessions, OAuth CSRF states, rate-limit counters, submission locks, or user data).
   - Persist all mutable state in **Cloud Firestore** (or an external managed store). `InMemoryIncidentStore` is strictly for offline local dev/unit tests—never allow silent fallback to in-memory storage when `ENVIRONMENT=production`.
2. **Atomic Concurrency & Idempotency**:
   - Any multi-step state transition or read-modify-write (such as complaint approval, submission status locking, rate limiting, or token refresh) MUST use **Firestore transactions** (`@firestore.transactional`) and/or idempotency keys so concurrent Cloud Run instances cannot cause race conditions or duplicate external API calls.
3. **Ephemeral Filesystem Only**:
   - Never write uploaded images, generated files, logs, or tokens to the container filesystem. Process uploads in memory with strict size limits (or stream to Cloud Storage via signed URLs for larger assets).
   - Static bundled assets (such as `data/departments.json` and `data/routing_rules.json`) must be resolved via configurable `DATA_DIR` / container-safe paths that work identically in repo layout and `/app` container builds.
4. **Fail-Fast Secret & Production Configuration**:
   - Never generate random in-memory fallback encryption keys (such as `Fernet.generate_key()`), default localhost redirects, or mock credentials when `ENVIRONMENT=production`. Fail startup immediately if required secrets (`GEMINI_API_KEY`, `GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) are missing.
   - Load all secrets via environment variables / **Google Secret Manager**; never hardcode or commit credentials.
5. **Fast Cold Starts & Lightweight Health Probes**:
   - Avoid heavy synchronous work, sample-data seeding, or external network calls at module import time.
   - Keep `/api/health` strictly lightweight (O(1))—never stream full Firestore collections inside health or readiness probes.
   - Add `.order_by()`, `.limit()`, or cursor pagination to Firestore queries rather than unbounded `.stream()` full-collection scans.
   - Configure Firestore TTL policies (e.g., `expire_at`) for ephemeral documents such as `oauth_states` and rate-limit records.
6. **Stateless Container Entrypoint & Port Binding**:
   - Always bind HTTP servers to `0.0.0.0` on `$PORT` (default `8080` in Cloud Run), and never enable `reload=True` in production container entrypoints.
   - Ensure every Python package imported directly by `backend/` (e.g., `cryptography`, `httpx`) is explicitly declared in `backend/pyproject.toml` and locked in `backend/uv.lock`.
7. **Zero Background Threads Outliving Requests**:
   - Never spawn detached background threads or in-process schedulers (`threading.Thread`, `APScheduler`, `asyncio.create_task` after response) to do durable work, because Cloud Run throttles CPU to near-zero outside active HTTP requests. Execute work within the request lifecycle or offload to Cloud Tasks / Pub/Sub.
8. **Server-Side Auth & Frontend Timeout Resilience**:
   - Do not trust raw `user_id` query parameters or `X-User-Id` headers as proof of identity in production; verify Firebase Auth ID tokens server-side (`firebase-admin`).
   - Account for Cloud Run cold starts and Gemini API latency in frontend HTTP client timeouts and keep `VITE_*` variables strictly build-time public configuration (never secrets).
