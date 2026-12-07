import axios, { AxiosError } from 'axios';
import { dispatchGlobalAdminToast } from '../contexts/ToastContext';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const adminClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

/**
 * Normalizes backend FastAPI errors for authority admin interfaces.
 */
export const formatAdminApiError = (err: unknown): string => {
  if (!err) return 'An unexpected authority error occurred.';

  const axiosErr = err as AxiosError<{ detail?: any; message?: string }>;

  if (axiosErr.isAxiosError) {
    if (axiosErr.code === 'ECONNABORTED' || axiosErr.message?.toLowerCase().includes('timeout')) {
      return 'Authority request timed out. Backend engine is busy.';
    }

    if (!axiosErr.response) {
      return 'Cannot reach CivicSense backend server on port 8000.';
    }

    const { status, data } = axiosErr.response;

    if (data?.detail) {
      if (typeof data.detail === 'string') {
        return data.detail;
      }
      if (Array.isArray(data.detail)) {
        return data.detail
          .map((e: any) => {
            const field = Array.isArray(e.loc) ? e.loc.slice(1).join('.') : 'field';
            return `${field ? field + ': ' : ''}${e.msg || 'Invalid field'}`;
          })
          .join('; ');
      }
    }

    if (data?.message && typeof data.message === 'string') {
      return data.message;
    }

    switch (status) {
      case 401:
        return 'Authority session expired or invalid credentials. Please re-authenticate.';
      case 403:
        return 'Permission denied: Insufficient authority scope for this action.';
      case 404:
        return 'The requested statutory department or incident was not found.';
      case 422:
        return 'Data validation failed against statutory schema constraints.';
      case 500:
      case 502:
      case 503:
        return 'Civic backend engine encountered an internal error.';
    }
  }

  if (err instanceof Error) {
    return err.message;
  }

  return String(err);
};

adminClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.isAxiosError && !error.response) {
      dispatchGlobalAdminToast('error', 'Cannot reach CivicSense backend engine on port 8000.', {
        title: 'Backend Offline'
      });
    }
    return Promise.reject(error);
  }
);

adminClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('civicsense_admin_token');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
    config.headers['X-Admin-Token'] = token;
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
  verification_status?: string;
  source_url?: string;
  response_sla_hours?: number;
}

export type IncidentSeverity = 'Low' | 'Moderate' | 'High' | 'Critical';
export type IncidentStatusType =
  | 'Submitted'
  | 'Routed'
  | 'In Review'
  | 'Investigating'
  | 'Resolved'
  | 'Private Case (Closed)';

export interface IncidentReport {
  id: string;
  reference_id: string;
  title: string;
  category: string;
  description: string;
  location: string;
  coordinates?: string;
  severity: IncidentSeverity;
  status: IncidentStatusType;
  is_private_property: boolean;
  target_authority_id?: string;
  target_authority_name?: string;
  target_authority_email?: string;
  citizen_name: string;
  citizen_phone?: string;
  citizen_email?: string;
  statutory_justification?: string;
  image_url?: string;
  created_at: string;
  updated_at: string;
}

export interface OfficerProfile {
  id: string;
  name: string;
  email: string;
  role: 'platform_admin' | 'super_admin' | 'officer' | 'triage_lead' | string;
  department_id?: string | null;
  department_name?: string | null;
  permissions?: string[];
}

export interface AdminLoginResponse {
  success: boolean;
  token: string;
  officer: OfficerProfile;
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

export interface IncidentFilters {
  department_id?: string;
  status?: string;
  severity?: string;
  search?: string;
  limit?: number;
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

export interface EmergencyService {
  id: string;
  name: string;
  name_si?: string;
  name_ta?: string;
  short_code: string;
  alternate_numbers?: string[];
  category: 'police' | 'medical' | 'disaster' | 'fire' | 'utilities' | 'child_women_protection' | 'general';
  operator: string;
  jurisdiction_scope: string;
  is_toll_free: boolean;
  available_24_7: boolean;
  priority: number;
  description?: string;
  verified: boolean;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  actor_id?: string;
  actor_name?: string;
  actor_type?: string;
  target_type?: string;
  target_id?: string;
  // Optional legacy/alias fields
  actor_email?: string;
  actor_role?: string;
  target_resource?: string;
  resource_id?: string;
  details?: Record<string, any>;
  ip_address?: string;
}

export interface ReportingHistoryResponse {
  total_records: number;
  incidents: IncidentReport[];
  recent_audit_trail?: AuditLog[];
}

export const AdminApi = {
  async login(email: string, password: string): Promise<AdminLoginResponse> {
    const res = await adminClient.post<AdminLoginResponse>('/v1/admin/login', { email, password });
    return res.data;
  },

  async verifySession(): Promise<OfficerProfile> {
    const res = await adminClient.get<OfficerProfile>('/v1/admin/verify');
    return res.data;
  },

  async getHealth(): Promise<HealthStatus> {
    const res = await adminClient.get<HealthStatus>('/health');
    return res.data;
  },

  async getIncidents(filters: IncidentFilters = {}): Promise<IncidentReport[]> {
    const params: Record<string, any> = {};
    if (filters.limit) params.limit = filters.limit;
    if (filters.department_id && filters.department_id !== 'all') params.department_id = filters.department_id;
    if (filters.status && filters.status !== 'all') params.status = filters.status;
    if (filters.severity && filters.severity !== 'all') params.severity = filters.severity;
    if (filters.search && filters.search.trim()) params.search = filters.search.trim();

    const res = await adminClient.get<IncidentReport[]>('/incidents', { params });
    return res.data;
  },

  async getIncident(id: string): Promise<IncidentReport> {
    const res = await adminClient.get<IncidentReport>(`/incidents/${id}`);
    return res.data;
  },

  async updateIncidentStatus(incidentId: string, newStatus: string): Promise<IncidentReport> {
    const res = await adminClient.patch<IncidentReport>(
      `/incidents/${incidentId}/status`,
      null,
      { params: { new_status: newStatus } }
    );
    return res.data;
  },

  async getDepartments(): Promise<Department[]> {
    const res = await adminClient.get<Department[]>('/v1/departments');
    return res.data;
  },

  async createDepartment(dept: Partial<Department>): Promise<Department> {
    const res = await adminClient.post<Department>('/v1/departments', dept);
    return res.data;
  },

  async updateDepartment(id: string, updates: Partial<Department>): Promise<Department> {
    const res = await adminClient.put<Department>(`/v1/departments/${id}`, updates);
    return res.data;
  },

  async deleteDepartment(id: string): Promise<{ success: boolean; message: string }> {
    const res = await adminClient.delete<{ success: boolean; message: string }>(`/v1/departments/${id}`);
    return res.data;
  },

  async getRoutingRules(): Promise<RoutingRule[]> {
    const res = await adminClient.get<RoutingRule[]>('/v1/routing-rules');
    return res.data;
  },

  async createRoutingRule(rule: Partial<RoutingRule>): Promise<RoutingRule> {
    const res = await adminClient.post<RoutingRule>('/v1/routing-rules', rule);
    return res.data;
  },

  async updateRoutingRule(id: string, updates: Partial<RoutingRule>): Promise<RoutingRule> {
    const res = await adminClient.put<RoutingRule>(`/v1/routing-rules/${id}`, updates);
    return res.data;
  },

  async deleteRoutingRule(id: string): Promise<{ success: boolean; message: string }> {
    const res = await adminClient.delete<{ success: boolean; message: string }>(`/v1/routing-rules/${id}`);
    return res.data;
  },

  async getJurisdictions(params: { level?: string; province?: string; district?: string } = {}): Promise<Jurisdiction[]> {
    const res = await adminClient.get<Jurisdiction[]>('/v1/jurisdictions', { params });
    return res.data;
  },

  async createJurisdiction(data: Partial<Jurisdiction>): Promise<Jurisdiction> {
    const res = await adminClient.post<Jurisdiction>('/v1/jurisdictions', data);
    return res.data;
  },

  async updateJurisdiction(id: string, data: Partial<Jurisdiction>): Promise<Jurisdiction> {
    const res = await adminClient.put<Jurisdiction>(`/v1/jurisdictions/${id}`, data);
    return res.data;
  },

  async deleteJurisdiction(id: string): Promise<{ success: boolean; message: string }> {
    const res = await adminClient.delete<{ success: boolean; message: string }>(`/v1/jurisdictions/${id}`);
    return res.data;
  },

  async getEmergencyServices(category?: string): Promise<EmergencyService[]> {
    const res = await adminClient.get<EmergencyService[]>('/v1/emergency-services', {
      params: category && category !== 'all' ? { category } : undefined,
    });
    return res.data;
  },

  async createEmergencyService(data: Partial<EmergencyService>): Promise<EmergencyService> {
    const res = await adminClient.post<EmergencyService>('/v1/emergency-services', data);
    return res.data;
  },

  async updateEmergencyService(id: string, data: Partial<EmergencyService>): Promise<EmergencyService> {
    const res = await adminClient.put<EmergencyService>(`/v1/emergency-services/${id}`, data);
    return res.data;
  },

  async deleteEmergencyService(id: string): Promise<{ success: boolean; message: string }> {
    const res = await adminClient.delete<{ success: boolean; message: string }>(`/v1/emergency-services/${id}`);
    return res.data;
  },

  async getAuditLogs(params: { limit?: number; action?: string; search?: string } = {}): Promise<AuditLog[]> {
    const res = await adminClient.get<AuditLog[]>('/v1/audit-logs', { params });
    return Array.isArray(res.data) ? res.data : [];
  },

  async getReportingHistory(
    params: { limit?: number; department_id?: string; status?: string; severity?: string; search?: string } = {}
  ): Promise<IncidentReport[]> {
    const res = await adminClient.get<ReportingHistoryResponse | IncidentReport[]>('/v1/incidents/history', { params });
    if (Array.isArray(res.data)) {
      return res.data;
    }
    if (res.data && Array.isArray(res.data.incidents)) {
      return res.data.incidents;
    }
    return [];
  },

  async getAnalyticsSummary(): Promise<AnalyticsSummary> {
    const res = await adminClient.get<AnalyticsSummary>('/analytics/summary');
    return res.data;
  },
};
