import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

export interface OfficerProfile {
  id: string;
  name: string;
  email: string;
  role: string; // 'officer' | 'triage_lead' | 'platform_admin'
  department_id: string | null;
  department_name: string | null;
  permissions: string[];
}

interface OfficerAuthContextType {
  officer: OfficerProfile | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  hasPermission: (permission: string) => boolean;
  login: (email: string, accessKey: string) => Promise<void>;
  logout: () => void;
}

const OfficerAuthContext = createContext<OfficerAuthContextType | undefined>(undefined);

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const OfficerAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [officer, setOfficer] = useState<OfficerProfile | null>(null);
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('civicsense_officer_token');
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('civicsense_officer_token');
      const storedOfficer = localStorage.getItem('civicsense_officer_profile');

      if (!storedToken) {
        setOfficer(null);
        setLoading(false);
        return;
      }

      if (storedOfficer) {
        try {
          setOfficer(JSON.parse(storedOfficer));
        } catch {
          // parse error, re-verify
        }
      }

      try {
        const res = await axios.get(`${API_BASE_URL}/v1/officer/verify`, {
          headers: { Authorization: `Bearer ${storedToken}` },
          timeout: 10000,
        });
        setOfficer(res.data);
        localStorage.setItem('civicsense_officer_profile', JSON.stringify(res.data));
      } catch (err) {
        console.warn('[OfficerAuth] Token re-verification warning or expired:', err);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (email: string, accessKey: string) => {
    const res = await axios.post(`${API_BASE_URL}/v1/officer/login`, {
      email,
      password: accessKey,
    });

    const { token: receivedToken, officer: profile } = res.data;
    setToken(receivedToken);
    setOfficer(profile);

    localStorage.setItem('civicsense_officer_token', receivedToken);
    localStorage.setItem('civicsense_officer_profile', JSON.stringify(profile));
  };

  const logout = () => {
    setToken(null);
    setOfficer(null);
    localStorage.removeItem('civicsense_officer_token');
    localStorage.removeItem('civicsense_officer_profile');
  };

  const hasPermission = (permission: string): boolean => {
    if (!officer) return false;
    if (officer.role === 'platform_admin' || officer.role === 'triage_lead') return true;
    return officer.permissions ? officer.permissions.includes(permission) : false;
  };

  return (
    <OfficerAuthContext.Provider
      value={{
        officer,
        token,
        loading,
        isAuthenticated: !!officer && !!token,
        hasPermission,
        login,
        logout,
      }}
    >
      {children}
    </OfficerAuthContext.Provider>
  );
};

export const useOfficerAuth = (): OfficerAuthContextType => {
  const context = useContext(OfficerAuthContext);
  if (!context) {
    throw new Error('useOfficerAuth must be used within an OfficerAuthProvider');
  }
  return context;
};
