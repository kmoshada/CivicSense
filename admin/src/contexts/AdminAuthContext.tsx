import React, { createContext, useContext, useState, useEffect } from 'react';
import { AdminApi, OfficerProfile } from '../services/adminApi';

interface AdminAuthContextType {
  officer: OfficerProfile | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  activeDepartmentFilter: string;
  setActiveDepartmentFilter: (dept: string) => void;
  login: (email: string, password: string) => Promise<void>;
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
