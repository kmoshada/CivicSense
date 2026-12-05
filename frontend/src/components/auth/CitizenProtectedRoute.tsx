import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface CitizenProtectedRouteProps {
  children: React.ReactNode;
}

export const CitizenProtectedRoute: React.FC<CitizenProtectedRouteProps> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center space-y-4 text-slate-300">
        <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
        <p className="text-sm font-medium font-mono text-slate-400">Verifying citizen credentials...</p>
      </div>
    );
  }

  if (!user) {
    // Preserve attempted destination to redirect citizen right back after signing in
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
};
