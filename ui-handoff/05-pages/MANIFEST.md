# 05 — Pages Manifest

All 9 routed application views under `frontend/src/pages/`.

---

## 1. `LandingPage` (`/` — Public Landing Site)
- **Snapshot**: `LandingPage.tsx` (`frontend/src/pages/LandingPage.tsx`)
- **Layout**: `MainLayout.tsx`
- **Included UI Files**: `Button.tsx`, `Card.tsx`, `lucide-react`
- **Purpose**: Public hero section, problem statement (jurisdictional confusion & private vs public boundary), 3-step statutory workflow overview, and CTAs to `/report` and `/app`.

## 2. `LoginPage` (`/login` — Firebase Auth)
- **Snapshot**: `LoginPage.tsx` (`frontend/src/pages/LoginPage.tsx`)
- **Layout**: Standalone (no shell wrapper)
- **Included UI Files**: `Card.tsx`, `Button.tsx`, `AuthContext.tsx`, `lucide-react`
- **Purpose**: Email/Password sign-in & sign-up toggle plus Google Sign-In button with Firebase config status warning when unconfigured.

## 3. `DashboardPage` (`/app` — Overview Dashboard)
- **Snapshot**: `DashboardPage.tsx` (`frontend/src/pages/DashboardPage.tsx`)
- **Layout**: `DashboardLayout.tsx`
- **Included UI Files**: `Button.tsx`, `Card.tsx`, `Badge.tsx` (`StatusBadge`, `SeverityBadge`), `api.ts` (`getIncidents`, `getAnalyticsSummary`), `lucide-react`
- **Purpose**: KPI summary cards, quick action to report incident, and recent civic incident feed.

## 4. `ReportIncidentPage` (`/report` — End-to-End 5-Phase Incident Wizard)
- **Snapshot**: `ReportIncidentPage.tsx` (`frontend/src/pages/ReportIncidentPage.tsx`)
- **Layout**: `DashboardLayout.tsx`
- **Included UI Files**:
  - Feature components: `ImageAnalysisCard.tsx`, `LocationPicker.tsx`, `DepartmentRecommendationCard.tsx`, `ComplaintEditor.tsx`, `EmailReviewCard.tsx` (via `ComplaintEditor`)
  - Primitives: `Button.tsx`, `Card.tsx`, `Input.tsx` (`Input`, `Textarea`, `Select`)
  - Services: `imageAnalysis.ts` (`validateImageFile`, `analyzeIncidentImage`), `api.ts` (`CivicApi.routeIncident`, `CivicApi.generateComplaint`, `CivicApi.createIncident`)
- **Purpose**: Photo upload + Gemini Vision analysis, manual calibration form, Leaflet map pin & location confirmation, deterministic statutory routing result, AI trilingual complaint editor, and Gmail dispatch.

## 5. `MyReportsPage` (`/my-reports` — Citizen Ledger & Submissions)
- **Snapshot**: `MyReportsPage.tsx` (`frontend/src/pages/MyReportsPage.tsx`)
- **Layout**: `DashboardLayout.tsx`
- **Included UI Files**: `Card.tsx`, `Badge.tsx` (`StatusBadge`, `SeverityBadge`), `Dialog.tsx`, `Button.tsx`, `Input.tsx`, `AuthContext.tsx`, `api.ts` (`getIncidents`, `getAllSubmissions`, `getComplaints`)
- **Purpose**: Search/filter submitted incidents, inspect complaint drafts, and view Gmail dispatch records (`submission_status`, `gmail_message_id`) in detail modal.

## 6. `DepartmentsPage` (`/departments` — Verified Statutory Directory)
- **Snapshot**: `DepartmentsPage.tsx` (`frontend/src/pages/DepartmentsPage.tsx`)
- **Layout**: `DashboardLayout.tsx`
- **Included UI Files**: `Card.tsx`, `Badge.tsx`, `api.ts` (`getDepartments`), `lucide-react`
- **Purpose**: Cards listing registered public authorities (RDA, WPRDA, CMC, NWSDB, CEB, etc.), verification badges, official email/hotline/website, SLA hours, and statutory jurisdiction.

## 7. `AnalyticsPage` (`/analytics` — Civic Triage Analytics)
- **Snapshot**: `AnalyticsPage.tsx` (`frontend/src/pages/AnalyticsPage.tsx`)
- **Layout**: `DashboardLayout.tsx`
- **Included UI Files**: `Card.tsx`, `api.ts` (`getAnalyticsSummary`), `lucide-react`
- **Purpose**: Visual metrics for total reports, routed vs. private-case spam prevented, resolution counts, average triage time, and breakdown by authority.

## 8. `AdminDashboardPage` (`/admin` — Authority Triage Console)
- **Snapshot**: `AdminDashboardPage.tsx` (`frontend/src/pages/AdminDashboardPage.tsx`)
- **Layout**: `DashboardLayout.tsx`
- **Included UI Files**: `Card.tsx`, `Badge.tsx` (`StatusBadge`, `SeverityBadge`), `Button.tsx`, `api.ts` (`getIncidents`, `updateIncidentStatus`), `lucide-react`
- **Purpose**: Triage queue table allowing status transitions (`Submitted`, `Routed`, `In Review`, `Investigating`, `Resolved`, `Private Case (Closed)`).

## 9. `SettingsPage` (`/settings` — Environment & API Health Diagnostics)
- **Snapshot**: `SettingsPage.tsx` (`frontend/src/pages/SettingsPage.tsx`)
- **Layout**: `DashboardLayout.tsx`
- **Included UI Files**: `Card.tsx`, `Button.tsx`, `api.ts` (`getHealth`), `lucide-react`
- **Purpose**: Displays backend API health, runtime environment, Gemini configuration status, and loaded department/incident counts.
