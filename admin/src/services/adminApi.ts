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
  active_cases?: number;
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
    const res = await adminClient.get<Department[]>('/departments');
    return res.data;
  },

  async createDepartment(dept: Partial<Department>): Promise<Department> {
    const res = await adminClient.post<Department>('/departments', dept);
    return res.data;
  },

  async updateDepartment(id: string, updates: Partial<Department>): Promise<Department> {
    const res = await adminClient.put<Department>(`/departments/${id}`, updates);
    return res.data;
  },

  async deleteDepartment(id: string): Promise<{ success: boolean; message: string }> {
    const res = await adminClient.delete<{ success: boolean; message: string }>(`/departments/${id}`);
    return res.data;
  },

  async getRoutingRules(): Promise<RoutingRule[]> {
    const res = await adminClient.get<RoutingRule[]>('/v1/routing-rules');
    return res.data;
  },

  async createRoutingRule(rule: Partial<RoutingRule>): Promise<RoutingRule> {
    const res = await adminClient.post<RoutingRule>('/routing-rules', rule);
    return res.data;
  },

  async updateRoutingRule(id: string, updates: Partial<RoutingRule>): Promise<RoutingRule> {
    const res = await adminClient.put<RoutingRule>(`/routing-rules/${id}`, updates);
    return res.data;
  },

  async deleteRoutingRule(id: string): Promise<{ success: boolean; message: string }> {
    const res = await adminClient.delete<{ success: boolean; message: string }>(`/routing-rules/${id}`);
    return res.data;
  },

  async getAnalyticsSummary(): Promise<AnalyticsSummary> {
    const res = await adminClient.get<AnalyticsSummary>('/analytics/summary');
    return res.data;
  },
};
