# Google Cloud Platform (GCP) Services & Cloud Run Serverless Guide

> **CivicSense 🇱🇰**: AI-Powered Sri Lankan Public Incident Reporting & Statutory Routing Platform.  
> This document inventories all Google Cloud Platform (GCP) and Firebase products used in the repository and documents the **Google Cloud Run Serverless Readiness Audit** and implemented serverless architecture safeguards.

---

## 1. Current GCP & Firebase Products Inventory

| # | Product / Service | Status in Codebase | Key Files & Modules | SDK / Dependency | Role in CivicSense |
|---|---|---|---|---|---|
| **1** | **Google Cloud Firestore** | **Implemented** *(required for non-test backend runs)* | `backend/app/database/firestore_store.py`<br>`backend/app/database/store.py`<br>`firestore.rules`<br>`firebase.json` | `google-cloud-firestore>=2.34.1` | Persistent NoSQL document store for `departments`, `routing_rules`, `incidents`, `complaints`, `complaint_submissions`, `user_tokens`, `oauth_states`, `rate_limits`, and `audit_logs`. Authenticates only with the service-account JSON file configured by `GOOGLE_APPLICATION_CREDENTIALS`; project ID defaults to the key's `project_id`, with optional `FIRESTORE_PROJECT_ID` override. |
| **2** | **Google Gemini API** *(Google Gen AI)* | **Implemented** *(requires `GEMINI_API_KEY`)* | `backend/app/ai/image_analyzer.py`<br>`backend/app/ai/complaint_generator.py`<br>`backend/app/ai/gemini_client.py` | `google-genai>=3.6.1` | - **Multimodal Vision**: Inspects uploaded incident images (`gemini-2.5-flash` default) to describe visible evidence and assess `public` vs `personal` vs `uncertain` boundaries.<br>- **Trilingual Drafting**: Generates formal Sri Lankan administrative complaints in English (`en`), Sinhala (`si`), and Tamil (`ta`). |
| **3** | **Google OAuth 2.0** *(Google Identity)* | **Implemented** *(requires `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`)* | `backend/app/services/email_service.py`<br>`backend/app/api/endpoints.py` | `google-auth-oauthlib>=1.5.0`<br>`cryptography>=42.0.0`<br>`httpx>=0.29.0` | Authorizes citizen Gmail access (`gmail.send`, `userinfo.email`, `openid`), validates transactional single-use CSRF `state` tokens, and encrypts OAuth tokens at rest with Fernet (`GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY`). |
| **4** | **Gmail API** *(Google Workspace)* | **Implemented** *(requires OAuth consent)* | `backend/app/services/email_service.py` | `google-api-python-client>=2.202.0` | Dispatches citizen-approved UTF-8 RFC 2822 MIME complaint emails directly to verified department addresses via `users().messages().send(userId="me", ...)`. |
| **5** | **Firebase Authentication** | **Implemented** *(client SDK + backend ID token verification)* | `frontend/src/lib/firebase.ts`<br>`frontend/src/contexts/AuthContext.tsx`<br>`frontend/src/services/api.ts`<br>`backend/app/api/auth.py` | `firebase` `^13.4.0`<br>`google-auth` (`verify_firebase_token`) | Frontend Email/Password and Google Sign-In (`GoogleAuthProvider`); frontend attaches `Authorization: Bearer <token>` and backend verifies Firebase ID tokens via `verify_firebase_token` (`REQUIRE_FIREBASE_AUTH=true` enforces verification on protected routes). |
| **6** | **Firebase Local Emulator Suite** | **Implemented** *(dev tooling)* | `firebase.json`<br>`frontend/src/lib/firebase.ts`<br>`backend/.env.example` | `firebase-tools` (CLI) | Emulates Cloud Firestore (`FIRESTORE_EMULATOR_HOST=localhost:8080`) and Firebase Auth (`localhost:9099` when `VITE_USE_FIREBASE_EMULATOR=true`) for offline local development. |

> [!NOTE]
> **Clarification on Google Maps Platform**: Although [architecture.md](file:///home/km/Developments/CivicSense/docs/architecture.md#L74) mentions Google Maps as an optional tile provider, `frontend/src/components/LocationPicker.tsx` currently uses Leaflet with OpenStreetMap tiles only.

---

## 2. Google Cloud Run Serverless Readiness Audit & Implemented Fixes

### Readiness Status: **Cloud Run Ready (Serverless Safeguards Implemented)**

CivicSense runs as a stateless FastAPI container backed by Cloud Firestore, Secret Manager environment variables, and external Gemini/Gmail APIs. The audit below summarizes each serverless dimension and the concrete safeguards enforced in code.

| Dimension | Status | Implementation Details |
|---|---|---|
| **1. Stateless Persistence & Fail-Fast Production Store** | **Ready** | `backend/app/database/store.py` forbids `InMemoryIncidentStore` fallback when `ENVIRONMENT=production` (raises `RuntimeError` if `USE_FIRESTORE` is disabled or Firestore init fails). |
| **2. Ephemeral Filesystem & Container Paths** | **Ready** | Image uploads are read in RAM (`await image.read()`, max 10 MB) without disk writes. `backend/app/database/paths.py` (`resolve_data_dir()`) supports `DATA_DIR` env var and resolves both `/app/data` (container) and `<repo_root>/data` (monorepo). |
| **3. Atomic Concurrency & Idempotency** | **Ready** | `FirestoreIncidentStore` wraps complaint edits, approvals, `acquire_complaint_send_lock()`, submission writes, and OAuth state consumption in `@firestore.transactional` ACID transactions, preventing concurrent duplicate dispatches across Cloud Run instances. |
| **4. Distributed Rate Limiting & TTL** | **Ready** | `FirestoreIncidentStore.check_rate_limit()` persists per-user windows transactionally in Firestore `rate_limits/{user_id}` with `expire_at` TTL metadata. `oauth_states` also writes `expire_at` (+15 min). |
| **5. Fail-Fast Secrets & OAuth Config** | **Ready** | `backend/main.py` (`lifespan` -> `validate_production_config()`) and `EmailService._init_fernet()` fail fast at startup if `GEMINI_API_KEY`, `GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY`, `USE_FIRESTORE`, or production `GOOGLE_REDIRECT_URI` are missing. |
| **6. Lightweight Health Probes & Bounded Queries** | **Ready** | `GET /api/health` calls `get_departments_count()` and `get_incidents_count()` (`count()` aggregation) instead of streaming all documents. List queries (`/incidents`, `/complaints`, `/submissions`) enforce bounded `limit` parameters. |
| **7. Container Packaging & Entrypoint** | **Ready** | Root `Dockerfile` and `.dockerignore` build a minimal non-root `python:3.12-slim` + `uv` image binding `0.0.0.0:${PORT:-8080}` with `--workers 1` and `reload` disabled in production. `cryptography>=42.0.0` is declared in `backend/pyproject.toml` and `email_service.py` uses `httpx` instead of undeclared `requests`. |
| **8. Server-Side Auth & Timeout Resilience** | **Ready** | `frontend/src/services/api.ts` uses a 45s timeout for Cloud Run cold starts + Gemini latency and attaches `Authorization: Bearer <token>`. `backend/app/api/auth.py` verifies Firebase ID tokens via `google.oauth2.id_token.verify_firebase_token`. |

---

## 3. Cloud Run Deployment Architecture & Operational Checklist

```
┌──────────────────────────┐        /api/**        ┌──────────────────────────────────┐
│     Firebase Hosting     │ ────────────────────> │        Google Cloud Run          │
│  (frontend/dist static   │   (or direct HTTPS    │  (FastAPI + Uvicorn, stateless)  │
│   assets + Global CDN)   │    with CORS origin)  │  - Dockerfile (non-root, :8080)  │
└──────────────────────────┘                       │  - USE_FIRESTORE=true            │
                                                   └───────────┬────────────┬─────────┘
                                                               │            │
                                                               ▼            ▼
                                                   ┌────────────────┐  ┌──────────────┐
                                                   │ Cloud Firestore│  │ Gemini API & │
                                                   │ (ACID + TTL)   │  │ Gmail API    │
                                                   └────────────────┘  └──────────────┘
```

### Production Deployment Steps

1. **Enable Required GCP APIs**:
   ```bash
   gcloud services enable \
     run.googleapis.com \
     artifactregistry.googleapis.com \
     firestore.googleapis.com \
     secretmanager.googleapis.com \
     gmail.googleapis.com
   ```
2. **Configure Firestore TTL Policies** *(recommended one-time setup in GCP Console / `gcloud`)*:
   - Enable TTL on field `expire_at` for collections `oauth_states` and `rate_limits`.
3. **Create Runtime Service Account & Secrets**:
   ```bash
   gcloud iam service-accounts create civicsense-backend-sa \
     --display-name="CivicSense Cloud Run Service Account"

   gcloud projects add-iam-policy-binding <PROJECT_ID> \
     --member="serviceAccount:civicsense-backend-sa@<PROJECT_ID>.iam.gserviceaccount.com" \
     --role="roles/datastore.user"
   ```
   Create a key for the Firestore service account only if required, and store the JSON plus `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY` in Google Secret Manager. Never commit the JSON key. The account in the JSON file needs `roles/datastore.user`; the Cloud Run runtime account needs `roles/secretmanager.secretAccessor`.
4. **Deploy Backend to Google Cloud Run**:
   ```bash
   gcloud run deploy civicsense-backend \
     --source backend \
     --region asia-south1 \
     --service-account civicsense-backend-sa@<PROJECT_ID>.iam.gserviceaccount.com \
     --allow-unauthenticated \
     --port 8080 \
     --min-instances 0 \
     --max-instances 10 \
     --concurrency 80 \
     --memory 512Mi \
     --cpu 1 \
     --set-env-vars ENVIRONMENT=production,USE_FIRESTORE=true,GOOGLE_APPLICATION_CREDENTIALS=/secrets/firestore-service-account.json,REQUIRE_FIREBASE_AUTH=true,ALLOWED_ORIGINS=https://<FRONTEND_CLOUD_RUN_URL>,GOOGLE_REDIRECT_URI=https://<BACKEND_CLOUD_RUN_URL>/api/v1/email/oauth/callback \
     --update-secrets=/secrets/firestore-service-account.json=firestore-service-account:latest \
     --set-secrets GEMINI_API_KEY=gemini-api-key:latest,GOOGLE_CLIENT_ID=google-client-id:latest,GOOGLE_CLIENT_SECRET=google-oauth-secret:latest,GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY=fernet-encryption-key:latest
   ```

   `--service-account` configures the Cloud Run runtime identity; Firestore itself uses the mounted JSON key because this backend does not use ADC.

5. **Deploy Frontend to Google Cloud Run**:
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

6. **Post-Deployment Whitelisting**:
   - Add `<FRONTEND_CLOUD_RUN_URL>` to Firebase Authentication **Authorized Domains** in the Firebase Console.
   - Add `https://<BACKEND_CLOUD_RUN_URL>/api/v1/email/oauth/callback` to Google Cloud Console **Authorized Redirect URIs** for the OAuth 2.0 Web Client.
   - Ensure backend `ALLOWED_ORIGINS` includes `https://<FRONTEND_CLOUD_RUN_URL>`.
