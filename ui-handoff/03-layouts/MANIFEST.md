# 03 — Layouts Manifest

Top-level shell components under `frontend/src/layouts/` that wrap routed pages via `<Outlet />`.

## 1. `MainLayout`
- **Snapshot**: `MainLayout.tsx`
- **Original Path**: `frontend/src/layouts/MainLayout.tsx`
- **Routes Wrapped**: `/` (`LandingPage`)
- **Files Included / Imported**:
  - `frontend/src/components/ui/Button.tsx` (`Button`)
  - `frontend/src/contexts/AuthContext.tsx` (`useAuth`)
  - `lucide-react` icons (`ShieldCheck`, `ArrowRight`, `Menu`, `X`, `Landmark`, `FileText`, `BarChart3`, `LogIn`, `LogOut`, `User`)
  - `react-router-dom` (`Link`, `Outlet`)
- **UI Regions**: Sticky public navbar with mobile menu toggle, brand mark, auth status/sign-in button, quick link to `/app`, main `<Outlet />`, and footer.

## 2. `DashboardLayout`
- **Snapshot**: `DashboardLayout.tsx`
- **Original Path**: `frontend/src/layouts/DashboardLayout.tsx`
- **Routes Wrapped**: `/app`, `/report`, `/my-reports`, `/departments`, `/analytics`, `/admin`, `/settings`
- **Files Included / Imported**:
  - `frontend/src/services/api.ts` (`CivicApi.getHealth`, `HealthStatus`)
  - `frontend/src/contexts/AuthContext.tsx` (`useAuth`)
  - `lucide-react` icons (`LayoutDashboard`, `AlertTriangle`, `FolderOpen`, `Landmark`, `BarChart3`, `Settings`, `ShieldCheck`, `ChevronRight`, `LogIn`, `LogOut`, `Bell`, `Cpu`, `User`)
  - `react-router-dom` (`Link`, `useLocation`, `Outlet`)
- **UI Regions**: Dark slate (`bg-slate-900`) left sidebar with 7 navigation items, backend Gemini/health status indicator, citizen auth card, top bar, and scrollable `<Outlet />` workspace.
