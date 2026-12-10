import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { WelcomePage } from './pages/WelcomePage';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { ReportIncidentPage } from './pages/ReportIncidentPage';
import { MyReportsPage } from './pages/MyReportsPage';
import { DepartmentsPage } from './pages/DepartmentsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { StatutoryRulesPage } from './pages/StatutoryRulesPage';
import { PublicTrackPage } from './pages/PublicTrackPage';
import { EmergencyHotlinesPage } from './pages/EmergencyHotlinesPage';
import { FaqPage } from './pages/FaqPage';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { ToastContainer } from './components/ui/Toast';
import { AccessibilityMenu } from './components/AccessibilityMenu';
import { PageTransition } from './components/PageTransition';
import { OfficerAuthProvider, useOfficerAuth } from './contexts/OfficerAuthContext';
import { OfficerLayout } from './layouts/OfficerLayout';
import { OfficerLoginPage } from './pages/officer/OfficerLoginPage';
import { OfficerDashboardPage } from './pages/officer/OfficerDashboardPage';
import { OfficerSettingsPage } from './pages/officer/OfficerSettingsPage';
import { ThemeProvider } from './contexts/ThemeContext';
import { CitizenProtectedRoute } from './components/auth/CitizenProtectedRoute';
import { Loader2 } from 'lucide-react';

const OfficerProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useOfficerAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-3 text-slate-600">
        <Loader2 className="w-8 h-8 animate-spin text-sky-600" />
        <p className="text-xs font-mono">Verifying statutory officer mandate...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/officer/login" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <OfficerAuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Dedicated Bilingual Welcome Gateway */}
              <Route path="/" element={<PageTransition><WelcomePage /></PageTransition>} />

              {/* Public Civic Site & Informational Modules (Rendered with Public Header, No Sidebar) */}
              <Route element={<MainLayout />}>
                <Route path="/home" element={<LandingPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/jurisdictions" element={<StatutoryRulesPage />} />
                <Route path="/track" element={<PublicTrackPage />} />
                <Route path="/emergency" element={<EmergencyHotlinesPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/departments" element={<DepartmentsPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
              </Route>

              {/* Firebase Citizen Authentication */}
              <Route path="/login" element={<PageTransition><LoginPage /></PageTransition>} />

              {/* Statutory Officer Portal (RBAC) */}
              <Route path="/officer/login" element={<PageTransition><OfficerLoginPage /></PageTransition>} />
              <Route
                path="/officer"
                element={
                  <OfficerProtectedRoute>
                    <OfficerLayout />
                  </OfficerProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/officer/dashboard" replace />} />
                <Route path="dashboard" element={<OfficerDashboardPage />} />
                <Route path="departments" element={<DepartmentsPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="rules" element={<StatutoryRulesPage />} />
                <Route path="settings" element={<OfficerSettingsPage />} />
              </Route>

              {/* Dashboard and Core Application Modules (Rendered with Pinned Sidebar Preserved) */}
              <Route element={<DashboardLayout />}>
                <Route
                  path="/app"
                  element={
                    <CitizenProtectedRoute>
                      <DashboardPage />
                    </CitizenProtectedRoute>
                  }
                />
                <Route
                  path="/report"
                  element={
                    <CitizenProtectedRoute>
                      <ReportIncidentPage />
                    </CitizenProtectedRoute>
                  }
                />
                <Route
                  path="/my-reports"
                  element={
                    <CitizenProtectedRoute>
                      <MyReportsPage />
                    </CitizenProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <CitizenProtectedRoute>
                      <SettingsPage />
                    </CitizenProtectedRoute>
                  }
                />

                {/* Dashboard-embedded versions with Sidebar preserved */}
                <Route path="/app/how-it-works" element={<HowItWorksPage />} />
                <Route path="/app/jurisdictions" element={<StatutoryRulesPage />} />
                <Route path="/app/track" element={<PublicTrackPage />} />
                <Route path="/app/emergency" element={<EmergencyHotlinesPage />} />
                <Route path="/app/faq" element={<FaqPage />} />
                <Route path="/app/departments" element={<DepartmentsPage />} />
                <Route path="/app/analytics" element={<AnalyticsPage />} />
              </Route>

              {/* Catch-all redirect */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <ToastContainer />
          <AccessibilityMenu />
        </OfficerAuthProvider>
      </AuthProvider>
    </ToastProvider>
  </ThemeProvider>
);
};

export default App;
