import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AdminAuthProvider, useAdminAuth } from './contexts/AdminAuthContext';
import { AdminLayout } from './layouts/AdminLayout';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminDepartmentsPage } from './pages/AdminDepartmentsPage';
import { AdminAnalyticsPage } from './pages/AdminAnalyticsPage';
import { AdminRoutingRulesPage } from './pages/AdminRoutingRulesPage';
import { AdminJurisdictionsPage } from './pages/AdminJurisdictionsPage';
import { AdminEmergencyHotlinesPage } from './pages/AdminEmergencyHotlinesPage';
import { AdminReportingHistoryPage } from './pages/AdminReportingHistoryPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { ToastProvider } from './contexts/ToastContext';
import { ToastContainer } from './components/ui/Toast';
import { ThemeProvider } from './contexts/ThemeContext';
import { Loader2 } from 'lucide-react';

const AdminProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAdminAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-3 text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
        <p className="text-xs font-mono">Verifying authority credentials...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AdminAuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Authority Login */}
            <Route path="/login" element={<AdminLoginPage />} />

            {/* Protected Command Console Routes */}
            <Route
              element={
                <AdminProtectedRoute>
                  <AdminLayout />
                </AdminProtectedRoute>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="jurisdictions" element={<AdminJurisdictionsPage />} />
              <Route path="emergency" element={<AdminEmergencyHotlinesPage />} />
              <Route path="departments" element={<AdminDepartmentsPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="rules" element={<AdminRoutingRulesPage />} />
              <Route path="history" element={<AdminReportingHistoryPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <ToastContainer />
      </AdminAuthProvider>
    </ToastProvider>
  </ThemeProvider>
);
};

export default App;
