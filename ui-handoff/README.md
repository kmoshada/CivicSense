# CivicSense Frontend UI Handoff Package

> Complete standalone inventory and source snapshot of **every UI screen, layout, feature component, primitive, and design token** used in `frontend/`, along with the exact files included in each UI.  
> This folder lives outside `frontend/src/` so it can be shared with designers or UI generation tools without affecting Vite/TypeScript production builds.

---

## Folder Structure

| Folder | Contents | Snapshots Included |
|---|---|---|
| [`01-design-system/`](./01-design-system/MANIFEST.md) | Fonts, Tailwind color palette, global CSS, and English/Sinhala UI dictionary | `index.html`, `index.css`, `tailwind.config.js`, `translations.ts` |
| [`02-ui-primitives/`](./02-ui-primitives/MANIFEST.md) | Reusable atomic UI components (`Badge`, `Button`, `Card`, `Dialog`, `Input`) | `Badge.tsx`, `Button.tsx`, `Card.tsx`, `Dialog.tsx`, `Input.tsx` |
| [`03-layouts/`](./03-layouts/MANIFEST.md) | Top-level route shells (`MainLayout`, `DashboardLayout`) | `MainLayout.tsx`, `DashboardLayout.tsx` |
| [`04-feature-components/`](./04-feature-components/MANIFEST.md) | Multi-step reporting & statutory workflow widgets | `ImageAnalysisCard.tsx`, `LocationPicker.tsx`, `DepartmentRecommendationCard.tsx`, `ComplaintEditor.tsx`, `EmailReviewCard.tsx` |
| [`05-pages/`](./05-pages/MANIFEST.md) | All 9 routed pages mapped to routes, layouts, components, and APIs | `LandingPage.tsx`, `LoginPage.tsx`, `DashboardPage.tsx`, `ReportIncidentPage.tsx`, `MyReportsPage.tsx`, `DepartmentsPage.tsx`, `AnalyticsPage.tsx`, `AdminDashboardPage.tsx`, `SettingsPage.tsx` |

---

## Complete Route-to-UI File Matrix

Router entrypoint: `frontend/src/App.tsx` (wrapped in `AuthProvider` from `frontend/src/contexts/AuthContext.tsx`).

| Route | Page UI | Layout Shell | Feature Components Included | UI Primitives Included | Data / Auth Hooks |
|---|---|---|---|---|---|
| `/` | `LandingPage.tsx` | `MainLayout.tsx` | — | `Button`, `Card` | `useAuth` (in `MainLayout`) |
| `/login` | `LoginPage.tsx` | Standalone | — | `Card`, `Button` | `useAuth` |
| `/app` | `DashboardPage.tsx` | `DashboardLayout.tsx` | — | `Button`, `Card`, `StatusBadge`, `SeverityBadge` | `CivicApi.getIncidents`, `CivicApi.getAnalyticsSummary` |
| `/report` | `ReportIncidentPage.tsx` | `DashboardLayout.tsx` | `ImageAnalysisCard`, `LocationPicker`, `DepartmentRecommendationCard`, `ComplaintEditor`, `EmailReviewCard` *(nested)* | `Button`, `Card`, `Input`, `Textarea`, `Select` | `analyzeIncidentImage`, `CivicApi.routeIncident`, `CivicApi.generateComplaint`, `CivicApi.createIncident` |
| `/my-reports` | `MyReportsPage.tsx` | `DashboardLayout.tsx` | — | `Card`, `StatusBadge`, `SeverityBadge`, `Dialog`, `Button`, `Input` | `useAuth`, `CivicApi.getIncidents`, `CivicApi.getAllSubmissions`, `CivicApi.getComplaints` |
| `/departments` | `DepartmentsPage.tsx` | `DashboardLayout.tsx` | — | `Card`, `Badge` | `CivicApi.getDepartments` |
| `/analytics` | `AnalyticsPage.tsx` | `DashboardLayout.tsx` | — | `Card` | `CivicApi.getAnalyticsSummary` |
| `/admin` | `AdminDashboardPage.tsx` | `DashboardLayout.tsx` | — | `Card`, `StatusBadge`, `SeverityBadge`, `Button` | `CivicApi.getIncidents`, `CivicApi.updateIncidentStatus` |
| `/settings` | `SettingsPage.tsx` | `DashboardLayout.tsx` | — | `Card`, `Button` | `CivicApi.getHealth` |

---

## Supporting Logic & Config Files (Not Copied Here)

When implementing a new UI design inside `frontend/src/`, keep these underlying integration modules intact:
- `frontend/src/App.tsx` — React Router routes & `AuthProvider` wrapper
- `frontend/src/main.tsx` — React DOM mount (`import './index.css'`)
- `frontend/src/contexts/AuthContext.tsx` — Firebase Auth state (`user`, `signInWithEmail`, `signUpWithEmail`, `signInWithGoogle`, `signOut`, `getIdToken`)
- `frontend/src/lib/firebase.ts` — Firebase Web SDK initialization & Auth Emulator connection
- `frontend/src/services/api.ts` — Axios `apiClient` (45s timeout, automatic Firebase `Bearer` token header) & `CivicApi`
- `frontend/src/services/imageAnalysis.ts` — `validateImageFile()` & `analyzeIncidentImage()` (multipart upload, max 10 MB JPG/PNG/WEBP)
- `frontend/package.json` — UI dependencies (`react`, `react-router-dom`, `lucide-react`, `leaflet`, `tailwindcss`, `clsx`, `tailwind-merge`)
