# 04 — Feature Components Manifest

Interactive domain UI modules under `frontend/src/components/` powering the 5-phase incident reporting & statutory dispatch workflow.

## 1. `ImageAnalysisCard`
- **Snapshot**: `ImageAnalysisCard.tsx`
- **Original Path**: `frontend/src/components/ImageAnalysisCard.tsx`
- **Purpose**: Displays Gemini multimodal vision output (category, public/personal/uncertain badge, severity, confidence, visible evidence chips, warnings) and lets the citizen apply AI fields to the incident form.
- **Files Included / Imported**:
  - `frontend/src/components/ui/Card.tsx` (`Card`, `CardHeader`, `CardTitle`, `CardContent`)
  - `frontend/src/components/ui/Button.tsx` (`Button`)
  - `frontend/src/services/imageAnalysis.ts` (`ImageAnalysisData`, `IncidentCategory`, `CaseType`, `ImageSeverity`)
  - `lucide-react`

## 2. `LocationPicker`
- **Snapshot**: `LocationPicker.tsx`
- **Original Path**: `frontend/src/components/LocationPicker.tsx`
- **Purpose**: Interactive Leaflet + OpenStreetMap pin picker with browser HTML5 geolocation, Sri Lanka preset corridors (RDA/CMC/NWSDB), road/landmark inputs, coordinate entry, and explicit citizen location confirmation gate.
- **Files Included / Imported**:
  - `frontend/src/components/ui/Button.tsx` (`Button`)
  - `frontend/src/components/ui/Input.tsx` (`Input`)
  - `frontend/src/services/api.ts` (`IncidentLocation`)
  - `leaflet` + `leaflet/dist/leaflet.css`
  - `lucide-react`

## 3. `DepartmentRecommendationCard`
- **Snapshot**: `DepartmentRecommendationCard.tsx`
- **Original Path**: `frontend/src/components/DepartmentRecommendationCard.tsx`
- **Purpose**: Renders deterministic statutory routing outcomes (`routed`, `personal_case`, `manual_review_required`, `insufficient_location`), verified department contact info, alternative authorities, and statutory act justification.
- **Files Included / Imported**:
  - `frontend/src/components/ui/Card.tsx` (`Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`)
  - `frontend/src/components/ui/Button.tsx` (`Button`)
  - `frontend/src/services/api.ts` (`RouteIncidentResponse`, `Department`)
  - `lucide-react`

## 4. `ComplaintEditor`
- **Snapshot**: `ComplaintEditor.tsx`
- **Original Path**: `frontend/src/components/ComplaintEditor.tsx`
- **Purpose**: Trilingual (`en`, `si`, `ta`) Gemini complaint drafting, inline subject/body editing, original-AI diff tracking, citizen approval gate (`draft` → `edited` → `approved`), and embedded Phase 5 email review.
- **Files Included / Imported**:
  - `frontend/src/components/EmailReviewCard.tsx` (`EmailReviewCard`)
  - `frontend/src/components/ui/Card.tsx` (`Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`)
  - `frontend/src/components/ui/Button.tsx` (`Button`)
  - `frontend/src/services/api.ts` (`CivicApi`, `ComplaintLanguage`, `ApprovalStatus`, `ComplaintRecord`, `Department`, `IncidentLocation`, `ComplaintSubmissionRecord`)
  - `frontend/src/contexts/AuthContext.tsx` (`useAuth`)
  - `lucide-react`

## 5. `EmailReviewCard`
- **Snapshot**: `EmailReviewCard.tsx`
- **Original Path**: `frontend/src/components/EmailReviewCard.tsx`
- **Purpose**: Citizen Gmail OAuth connection status & popup flow, verified recipient preview, blocking reason diagnostics, final confirmation modal (`Dialog`), and Gmail API dispatch with permanent Message ID receipt.
- **Files Included / Imported**:
  - `frontend/src/components/ui/Card.tsx` (`Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`)
  - `frontend/src/components/ui/Button.tsx` (`Button`)
  - `frontend/src/components/ui/Dialog.tsx` (`Dialog`)
  - `frontend/src/services/api.ts` (`CivicApi`, `Department`, `ComplaintLanguage`, `ApprovalStatus`, `GmailConnectionStatus`, `EmailPreviewResponse`, `ComplaintSubmissionRecord`)
  - `frontend/src/contexts/AuthContext.tsx` (`useAuth`)
  - `lucide-react`
