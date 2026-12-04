import React, { createContext, useContext, useState, useEffect } from 'react';
import { AdminApi, OfficerProfile } from '../services/adminApi';

export interface DemoOfficer {
  name: string;
  email: string;
  role: string;
  departmentId: string | null;
  departmentName: string;
  badge: string;
}

export const DEMO_OFFICERS: Record<string, DemoOfficer> = {
  super: {
    name: 'CivicSense Platform Administrator',
    email: 'admin@civicsense.gov.lk',
    role: 'platform_admin',
    departmentId: null,
    departmentName: 'CivicSense Platform Operations & Governance',
    badge: 'National Platform Superadmin',
  },
  triage: {
    name: 'Dr. Nimal Fernando (National Triage Director)',
    email: 'triage.lead@civicsense.gov.lk',
    role: 'triage_lead',
    departmentId: null,
    departmentName: 'National Public Incident Triage Centre',
    badge: 'National Triage Operations Lead',
  },
};

interface AdminAuthContextType {
  officer: OfficerProfile | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  activeDepartmentFilter: string;
  setActiveDepartmentFilter: (dept: string) => void;
  login: (email: string, password: string) => Promise<void>;
  loginAsDemo: (key: keyof typeof DEMO_OFFICERS) => Promise<void>;
  logout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [officer, setOfficer] = useState<OfficerProfile | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('civicsense_admin_token'));
  const [loading, setLoading] = useState<boolean>(true);
  const [activeDepartmentFilter, setActiveDepartmentFilter] = useState<string>('all');

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('civicsense_admin_token');
      const storedOfficer = localStorage.getItem('civicsense_admin_officer');

      if (storedToken && storedOfficer) {
        try {
          const parsed = JSON.parse(storedOfficer);
          setOfficer(parsed);
          setToken(storedToken);
          if (parsed.department_id) {
            setActiveDepartmentFilter(parsed.department_id);
          }
          // Verify with backend silently
          AdminApi.verifySession()
            .then((verified) => {
              setOfficer(verified);
              localStorage.setItem('civicsense_admin_officer', JSON.stringify(verified));
            })
            .catch((err) => {
              console.warn('[Admin Auth] Session verification failed, clearing stale credentials', err);
              logout();
            });
        } catch {
          logout();
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await AdminApi.login(email.trim(), password);
      setOfficer(res.officer);
      setToken(res.token);
      localStorage.setItem('civicsense_admin_token', res.token);
      localStorage.setItem('civicsense_admin_officer', JSON.stringify(res.officer));
      if (res.officer.department_id) {
        setActiveDepartmentFilter(res.officer.department_id);
      } else {
        setActiveDepartmentFilter('all');
      }
    } finally {
      setLoading(false);
    }
  };

  const loginAsDemo = async (key: keyof typeof DEMO_OFFICERS) => {
    const demo = DEMO_OFFICERS[key];
    if (!demo) return;
    const pwd = key === 'super' ? 'admin' : (key === 'triage' ? 'triage' : key);
    await login(demo.email, pwd);
  };

  const logout = () => {
    setOfficer(null);
    setToken(null);
    localStorage.removeItem('civicsense_admin_token');
    localStorage.removeItem('civicsense_admin_officer');
    setActiveDepartmentFilter('all');
  };

  return (
    <AdminAuthContext.Provider
      value={{
        officer,
        token,
        loading,
        isAuthenticated: Boolean(officer && token),
        activeDepartmentFilter,
        setActiveDepartmentFilter,
        login,
        loginAsDemo,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
};
