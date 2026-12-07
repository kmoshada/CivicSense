import axios, { AxiosError } from 'axios';
import { auth } from '../lib/firebase';
import { dispatchGlobalToast } from '../contexts/ToastContext';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 45000, // 45s to accommodate Cloud Run cold starts and Gemini API latency
});

/**
 * Normalizes backend FastAPI and network errors into clean, citizen-readable messages.
 */
export const formatApiError = (err: unknown): string => {
  if (!err) return 'An unexpected error occurred.';

  const axiosErr = err as AxiosError<{ detail?: any; message?: string }>;

  if (axiosErr.isAxiosError) {
    // 1. Check network / timeout issues
    if (axiosErr.code === 'ECONNABORTED' || axiosErr.message?.toLowerCase().includes('timeout')) {
      return 'Request timed out. The server or Gemini Vision may be busy. Please try again.';
    }

    if (!axiosErr.response) {
      return 'Cannot reach CivicSense backend server. Please verify backend is running on port 8000.';
    }

    const { status, data } = axiosErr.response;

    // 2. Parse FastAPI detail
    if (data?.detail) {
      if (typeof data.detail === 'string') {
        return data.detail;
      }
      if (Array.isArray(data.detail)) {
        // FastAPI / Pydantic validation errors
        return data.detail
          .map((e: any) => {
            const field = Array.isArray(e.loc) ? e.loc.slice(1).join('.') : 'field';
            return `${field ? field + ': ' : ''}${e.msg || 'Invalid input'}`;
          })
          .join('; ');
      }
    }

    if (data?.message && typeof data.message === 'string') {
      return data.message;
    }

    // 3. Fallback by HTTP status code
    switch (status) {
      case 400:
        return 'Invalid request parameters submitted to civic backend.';
      case 401:
        return 'Authentication required. Please sign in to continue.';
      case 403:
        return 'Access denied. You do not have permission for this statutory action.';
      case 404:
        return 'The requested civic record or department was not found.';
      case 422:
        return 'Submitted data failed statutory validation schema.';
      case 429:
        return 'Rate limit exceeded (5 requests/min). Please wait a moment before retrying.';
      case 500:
      case 502:
      case 503:
        return 'Civic backend service encountered an internal error. Please try again shortly.';
    }
  }

  if (err instanceof Error) {
    return err.message;
  }

  return String(err);
};

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // If backend is completely offline (no response), notify citizen via global toast
    if (error.isAxiosError && !error.response) {
      dispatchGlobalToast('error', 'Cannot reach CivicSense backend engine on port 8000.', {
        title: 'Connection Offline'
      });
    }
    return Promise.reject(error);
  }
);

apiClient.interceptors.request.use(async (config) => {
  if (auth?.currentUser) {
    try {
      const token = await auth.currentUser.getIdToken();
      if (token) {
        config.headers = config.headers || {};
        if (typeof (config.headers as any).set === 'function') {
          (config.headers as any).set('Authorization', `Bearer ${token}`);
        } else {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } catch {
      // Proceed without bearer header if token retrieval fails; server enforces auth policy.
    }
  }
  return config;
});

export interface Department {
  id: string;
  name: string;
  name_si?: string;
  name_ta?: string;
  description?: string;
  official_email?: string;
  official_phone?: string;
  official_website?: string;
  category?: string;
  ministry?: string;
  contact_email?: string;
  escalation_email?: string;
  hotline?: string;
  phone?: string;
  website?: string;
  jurisdiction: string;
  supported_incident_categories?: string[];
  verification_status?: 'verified' | 'unverified';
  source_url?: string;
  response_sla_hours?: number;
}

export interface AuthorityRoutingResult {
  authority_id: string;
  authority_name: string;
  department_name: string;
  authority_email: string;
  authority_phone: string;
  jurisdiction_type: string;
  is_private_property: boolean;
  statutory_basis: string;
  jurisdiction_reasoning: string;
  recommended_action: string;
}

export interface IncidentReport {
  id: string;
  reference_id: string;
  title: string;
  category: string;
  description: string;
  location: string;
  coordinates?: string;
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
  status: 'Submitted' | 'Routed' | 'In Review' | 'Investigating' | 'Resolved' | 'Private Case (Closed)';
  is_private_property: boolean;
  target_authority_id?: string;
  target_authority_name?: string;
  target_authority_email?: string;
  citizen_name: string;
  citizen_phone?: string;
  citizen_email?: string;
  statutory_justification?: string;
  created_at: string;
  updated_at: string;
}

export interface IncidentReportCreate {
  title: string;
  category: string;
  description: string;
  location: string;
  coordinates?: string;
  severity?: 'Low' | 'Moderate' | 'High' | 'Critical';
  is_private_property?: boolean;
  target_authority_id?: string;
  target_authority_name?: string;
  target_authority_email?: string;
  citizen_name: string;
  citizen_phone?: string;
  citizen_email?: string;
}

export interface EmergencyService {
  id: string;
  name: string;
  name_si?: string;
  name_ta?: string;
  short_code: string;
  alternative_numbers?: string[];
  alternate_numbers?: string[];
  category: string;
  operator?: string;
  managing_department_id?: string;
  jurisdiction_scope?: string;
  is_toll_free?: boolean;
  toll_free?: boolean;
  available_24_7?: boolean;
  operating_hours?: string;
  priority?: number;
  priority_order?: number;
  description?: string;
  verified?: boolean;
  is_active?: boolean;
}

export interface Jurisdiction {
  id: string;
  code: string;
  name: string;
  name_si?: string;
  name_ta?: string;
  level: 'national' | 'province' | 'district' | 'local_authority' | 'divisional_secretariat';
  parent_id?: string;
  province?: string;
  district?: string;
  statutory_authority_id?: string;
  council_type?: string;
  active: boolean;
  notes?: string;
}

export interface ComplaintGenerateRequest {
  incident_type: string;
  location: string;
  authority_name: string;
  authority_email: string;
  description: string;
  severity: string;
  citizen_name?: string;
  citizen_phone?: string;
  language?: string;
}

export interface ComplaintResponse {
  reference_id: string;
  complaint_en: string;
  complaint_si: string;
  generated_at: string;
}

export interface AnalyticsSummary {
  total_reports: number;
  routed_to_authorities: number;
  private_cases_prevented_from_spam: number;
  resolved_reports: number;
  average_triage_seconds: number;
  breakdown_by_authority: Record<string, number>;
}

export interface HealthStatus {
  status: string;
  timestamp: string;
  version: string;
  environment: string;
  gemini_configured: boolean;
  departments_count: number;
  incidents_count: number;
}

export interface IncidentLocation {
  latitude: number;
  longitude: number;
  road_name?: string;
  landmark?: string;
  citizen_confirmed: boolean;
  confirmation_timestamp?: string;
}

export interface RouteIncidentRequest {
  incident_category: string;
  case_type?: 'public' | 'personal' | 'uncertain';
  location?: IncidentLocation;
  latitude?: number;
  longitude?: number;
  road_name?: string;
  landmark?: string;
  citizen_confirmed?: boolean;
}

export interface RouteIncidentResponse {
  success: boolean;
  routing_status: 'routed' | 'personal_case' | 'manual_review_required' | 'insufficient_location';
  recommended_department?: Department | null;
  alternative_departments: Department[];
  routing_reason: string;
  confidence: number;
  verification_status: 'verified' | 'unverified' | 'personal' | 'manual_review';
  requires_manual_review: boolean;
  missing_information: string[];
}

export type ComplaintLanguage = 'en' | 'si' | 'ta';
export type ApprovalStatus = 'draft' | 'edited' | 'approved' | 'sent' | 'failed';

export interface ComplaintData {
  subject: string;
  recipient_department: string;
  language: ComplaintLanguage;
  greeting: string;
  body: string;
  incident_summary: string;
  location_description: string;
  requested_action: string;
  closing: string;
  missing_information: string[];
  disclaimer: string;
}

export interface GenerateComplaintRequestV2 {
  incident_id?: string;
  user_id?: string;
  incident_category: string;
  case_type?: 'public' | 'personal' | 'uncertain';
  ai_description?: string;
  incident_details?: string;
  visible_evidence?: string[];
  severity?: string;
  latitude?: number;
  longitude?: number;
  road_name?: string;
  landmark?: string;
  department_id?: string;
  routing_reason?: string;
  language: ComplaintLanguage;
  additional_comments?: string;
}

export interface GenerateComplaintResponseV2 {
  success: boolean;
  complaint_id: string;
  complaint: ComplaintData;
  approval_status: ApprovalStatus;
  routing_verification_status: string;
}

export interface ComplaintRecord {
  complaint_id: string;
  user_id: string;
  incident_id?: string;
  department_id?: string;
  language: string;
  subject: string;
  body: string;
  original_ai_subject: string;
  original_ai_body: string;
  recipient_department: string;
  greeting: string;
  closing: string;
  incident_summary: string;
  location_description: string;
  requested_action: string;
  missing_information: string[];
  disclaimer: string;
  generation_timestamp: string;
  last_modified_timestamp: string;
  approval_status: ApprovalStatus;
  routing_verification_status: string;
  gmail_message_id?: string;
  recipient_email?: string;
  submission_history?: ComplaintSubmissionRecord[];
}

export interface ComplaintSubmissionRecord {
  submission_id: string;
  complaint_id: string;
  user_id: string;
  department_id: string;
  recipient_email: string;
  gmail_message_id?: string;
  submission_timestamp: string;
  submission_status: 'draft' | 'approved' | 'sending' | 'sent' | 'failed';
  error_details?: string;
  idempotency_key?: string;
}

export interface GmailConnectionStatus {
  connected: boolean;
  email?: string;
  scopes?: string[];
  expiry?: string;
  configured: boolean;
  message?: string;
}

export interface GmailConnectResponse {
  authorization_url: string;
  state: string;
}

export interface SendComplaintRequest {
  user_id?: string;
  confirm_send: boolean;
  idempotency_key?: string;
}

export interface SendComplaintResponse {
  success: boolean;
  complaint_id: string;
  submission_id: string;
  status: 'sent' | 'failed';
  gmail_message_id?: string;
  recipient_email: string;
  department_name: string;
  sent_at: string;
  message: string;
}

export interface EmailPreviewResponse {
  complaint_id: string;
  from_email?: string;
  recipient_department: string;
  recipient_email?: string;
  subject: string;
  body: string;
  language: string;
  approval_status: string;
  routing_verification_status: string;
  is_connected: boolean;
  can_send: boolean;
  blocking_reasons: string[];
  statutory_justification?: string;
}

export interface ComplaintUpdateRequest {
  user_id?: string;
  subject?: string;
  body?: string;
  approval_status?: ApprovalStatus;
}

export interface RoutingRule {
  id: string;
  incident_category: string;
  jurisdiction_type: string;
  jurisdiction_identifier?: string;
  department_id: string;
  priority: number;
  verification_status?: string;
  source_url?: string;
  statutory_act: string;
  description: string;
  match_patterns?: string[];
  private_boundary_keywords?: string[];
}

export const CivicApi = {
  getSiteContent: async <T,>(key: string): Promise<T> => {
    const res = await apiClient.get<T>(`/v1/site-content/${encodeURIComponent(key)}`, {
      timeout: 10000,
    });
    return res.data;
  },

  verifySession: async (): Promise<{ authenticated: boolean; uid: string; email?: string }> => {
    const res = await apiClient.get<{ authenticated: boolean; uid: string; email?: string }>('/v1/auth/verify');
    return res.data;
  },

  getHealth: async (): Promise<HealthStatus> => {
    const res = await apiClient.get<HealthStatus>('/health');
    return res.data;
  },

  getDepartments: async (): Promise<Department[]> => {
    const res = await apiClient.get<Department[]>('/departments', { timeout: 10000 });
    return res.data;
  },

  getDepartment: async (id: string): Promise<Department> => {
    const res = await apiClient.get<Department>(`/departments/${id}`);
    return res.data;
  },

  getRoutingRules: async (): Promise<RoutingRule[]> => {
    const res = await apiClient.get<RoutingRule[]>('/v1/routing-rules', { timeout: 10000 });
    return res.data;
  },

  evaluateRouting: async (params: {
    category: string;
    location: string;
    is_private_property?: boolean;
    boundary_position?: string;
  }): Promise<AuthorityRoutingResult> => {
    const formData = new FormData();
    formData.append('category', params.category);
    formData.append('location', params.location);
    formData.append('is_private_property', String(params.is_private_property || false));
    formData.append('boundary_position', params.boundary_position || 'unknown');

    const res = await apiClient.post<AuthorityRoutingResult>('/evaluate-routing', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  routeIncident: async (req: RouteIncidentRequest): Promise<RouteIncidentResponse> => {
    const res = await apiClient.post<RouteIncidentResponse>('/v1/incidents/route', req);
    return res.data;
  },

  analyzeImageWithGemini: async (formData: FormData): Promise<any> => {
    const res = await apiClient.post('/analyze-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  getIncidents: async (): Promise<IncidentReport[]> => {
    const res = await apiClient.get<IncidentReport[]>('/incidents');
    return res.data;
  },

  getIncident: async (id: string): Promise<IncidentReport> => {
    const res = await apiClient.get<IncidentReport>(`/incidents/${id}`);
    return res.data;
  },

  createIncident: async (data: IncidentReportCreate): Promise<IncidentReport> => {
    const res = await apiClient.post<IncidentReport>('/incidents', data);
    return res.data;
  },

  updateIncidentStatus: async (id: string, status: string): Promise<IncidentReport> => {
    const res = await apiClient.patch<IncidentReport>(`/incidents/${id}/status?new_status=${encodeURIComponent(status)}`);
    return res.data;
  },

  generateComplaint: async (req: ComplaintGenerateRequest): Promise<ComplaintResponse> => {
    const res = await apiClient.post<ComplaintResponse>('/generate-complaint', req);
    return res.data;
  },

  generateComplaintV2: async (req: GenerateComplaintRequestV2): Promise<GenerateComplaintResponseV2> => {
    const res = await apiClient.post<GenerateComplaintResponseV2>('/v1/complaints/generate', req);
    return res.data;
  },

  getComplaint: async (complaintId: string, userId?: string): Promise<ComplaintRecord> => {
    const res = await apiClient.get<ComplaintRecord>(`/v1/complaints/${complaintId}`, {
      params: userId ? { user_id: userId } : undefined,
    });
    return res.data;
  },

  updateComplaint: async (complaintId: string, data: ComplaintUpdateRequest): Promise<ComplaintRecord> => {
    const payload = { ...data };
    if (!payload.user_id) {
      delete payload.user_id;
    }
    const res = await apiClient.patch<ComplaintRecord>(`/v1/complaints/${complaintId}`, payload);
    return res.data;
  },

  approveComplaint: async (complaintId: string, userId?: string): Promise<ComplaintRecord> => {
    const res = await apiClient.post<ComplaintRecord>(`/v1/complaints/${complaintId}/approve`, {
      ...(userId ? { user_id: userId } : {}),
    });
    return res.data;
  },

  getGmailConnectionStatus: async (userId?: string): Promise<GmailConnectionStatus> => {
    const res = await apiClient.get<GmailConnectionStatus>('/v1/email/connection-status', {
      params: userId ? { user_id: userId } : undefined,
    });
    return res.data;
  },

  getGmailConnectUrl: async (userId?: string, redirectUri?: string): Promise<GmailConnectResponse> => {
    const params: Record<string, string> = {};
    if (userId) params.user_id = userId;
    if (redirectUri) params.redirect_uri = redirectUri;
    const res = await apiClient.get<GmailConnectResponse>('/v1/email/connect', {
      params: Object.keys(params).length > 0 ? params : undefined,
    });
    return res.data;
  },

  disconnectGmail: async (userId?: string): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.post('/v1/email/disconnect', null, {
      params: userId ? { user_id: userId } : undefined,
    });
    return res.data;
  },

  getEmailPreview: async (complaintId: string, userId?: string): Promise<EmailPreviewResponse> => {
    const res = await apiClient.get<EmailPreviewResponse>(`/v1/complaints/${complaintId}/email-preview`, {
      params: userId ? { user_id: userId } : undefined,
    });
    return res.data;
  },

  sendComplaintEmail: async (complaintId: string, req: SendComplaintRequest): Promise<SendComplaintResponse> => {
    const res = await apiClient.post<SendComplaintResponse>(`/v1/complaints/${complaintId}/send`, req);
    return res.data;
  },

  getComplaintSubmissions: async (complaintId: string, userId?: string): Promise<ComplaintSubmissionRecord[]> => {
    const res = await apiClient.get<ComplaintSubmissionRecord[]>(`/v1/complaints/${complaintId}/submissions`, {
      params: userId ? { user_id: userId } : undefined,
    });
    return res.data;
  },

  getComplaints: async (userId?: string): Promise<ComplaintRecord[]> => {
    const res = await apiClient.get<ComplaintRecord[]>('/v1/complaints', {
      params: userId ? { user_id: userId } : undefined,
    });
    return res.data;
  },

  getAllSubmissions: async (userId?: string): Promise<ComplaintSubmissionRecord[]> => {
    const res = await apiClient.get<ComplaintSubmissionRecord[]>('/v1/submissions', {
      params: userId ? { user_id: userId } : undefined,
    });
    return res.data;
  },

  getAnalyticsSummary: async (): Promise<AnalyticsSummary> => {
    const res = await apiClient.get<AnalyticsSummary>('/analytics/summary', { timeout: 10000 });
    return res.data;
  },

  getEmergencyServices: async (category?: string): Promise<EmergencyService[]> => {
    const res = await apiClient.get<EmergencyService[]>('/v1/emergency-services', {
      params: category && category !== 'all' ? { category } : undefined,
      timeout: 10000,
    });
    return res.data;
  },

  getJurisdictions: async (params: { level?: string; province?: string; district?: string } = {}): Promise<Jurisdiction[]> => {
    const res = await apiClient.get<Jurisdiction[]>('/v1/jurisdictions', { params, timeout: 10000 });
    return res.data;
  },
};

export * from './imageAnalysis';

