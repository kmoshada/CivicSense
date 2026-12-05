import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Mail,
  AlertCircle,
  ArrowRight,
  Building2,
  KeyRound,
  ExternalLink
} from 'lucide-react';
import { useAdminAuth, DEMO_OFFICERS } from '../contexts/AdminAuthContext';
import { Button } from '../components/ui/Button';
import { useToast } from '../contexts/ToastContext';
import { formatAdminApiError } from '../services/adminApi';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { LoginIllustration } from '../components/auth/LoginIllustration';

export const AdminLoginPage: React.FC = () => {
  const toast = useToast();
  const { login, loginAsDemo, isAuthenticated } = useAdminAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter both your officer email and password.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
      toast.success('Administrator authenticated successfully', { title: 'Login Successful' });
      navigate('/', { replace: true });
    } catch (err: any) {
      const errMsg = formatAdminApiError(err);
      setError(errMsg);
      toast.error(errMsg, { title: 'Authentication Failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectDemo = async (key: keyof typeof DEMO_OFFICERS) => {
    setSubmitting(true);
    setError(null);
    try {
      await loginAsDemo(key);
      const officer = DEMO_OFFICERS[key];
      toast.success(`Authenticated as ${officer.name} (${officer.departmentName})`, {
        title: 'Platform Session Started',
      });
      navigate('/', { replace: true });
    } catch (err: any) {
      const errMsg = formatAdminApiError(err);
      setError(errMsg);
      toast.error(errMsg, { title: 'Demo Login Failed' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors duration-300">
      {/* Top Utility Header */}
      <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 flex items-center justify-between">
        <a
          href="http://localhost:5173"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center space-x-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition"
        >
          <span>&larr; Public Citizen Portal (Port 5173)</span>
        </a>

        <div className="flex items-center space-x-3">
          <a
            href="http://localhost:5173/officer/login"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center space-x-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl text-sky-700 bg-sky-100/80 hover:bg-sky-200 dark:text-sky-300 dark:bg-sky-950/80 dark:hover:bg-sky-900/80 border border-sky-200 dark:border-sky-800/70 transition"
          >
            <span>Officer Console (5173/officer)</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Two-Column Layout */}
      <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 flex-1 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          
          {/* Left Column: Visual Illustration Hero */}
          <div className="hidden lg:flex lg:col-span-6 xl:col-span-6">
            <LoginIllustration
              badgeText="National Platform Governance"
              title="Statutory Jurisdiction Command & Operations"
              subtitle="Manage nationwide statutory department ledgers (RDA, CMC, NWSDB, CEB, DMC), calibrate AI vision boundary models, and oversee live inter-agency civic remediation."
            />
          </div>

          {/* Right Column: Platform Admin Sign In Card */}
          <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-center">
            <div className="w-full max-w-lg mx-auto p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl dark:shadow-2xl backdrop-blur-xl transition-colors">
              
              {/* Header */}
              <div className="flex items-center justify-between pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                      Platform Administrator Sign In
                    </h1>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                      PLATFORM ADMIN
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Sign in with national administrator credentials to manage routing logic & triage operations
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-amber-500 text-slate-950 flex items-center justify-center font-bold shadow-sm">
                  <ShieldCheck className="w-5 h-5 text-slate-950 font-black" />
                </div>
              </div>

              {/* Statutory Officer Redirect Notice */}
              <div className="mt-4 p-3.5 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 rounded-2xl text-xs text-sky-900 dark:text-sky-200 flex items-start space-x-3">
                <Building2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-sky-100">Looking for the Statutory Authority Officer Console?</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    Department engineers (RDA, CMC, NWSDB, CEB) manage incident queues directly on the Main Portal:
                  </p>
                  <a
                    href="http://localhost:5173/officer/login"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1 text-xs font-bold text-sky-700 dark:text-sky-400 hover:underline mt-0.5"
                  >
                    <span>Go to Officer Console on Main Portal (Port 5173)</span>
                    <ArrowRight className="w-3 h-3 ml-0.5" />
                  </a>
                </div>
              </div>

              {/* Error Banner */}
              {error && (
                <div className="mt-4 p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/80 rounded-2xl text-xs text-red-700 dark:text-red-300 flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Administrator / Department Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. admin@civicsense.gov.lk or rda.officer@rda.gov.lk"
                      className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-3 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Access Key / Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-3 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
                      required
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  className="w-full bg-sky-600 hover:bg-sky-700 text-white font-bold py-2.5 text-xs rounded-xl shadow-md transition flex items-center justify-center space-x-2"
                  isLoading={submitting}
                >
                  <span>Authorize & Access Triage Console</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </form>

              {/* Quick Demo Accounts Selection */}
              <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center space-x-2 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                  <span>One-Click Platform Administrator Profiles:</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.entries(DEMO_OFFICERS).map(([key, demo]) => (
                    <button
                      key={key}
                      type="button"
                      disabled={submitting}
                      onClick={() => handleSelectDemo(key as keyof typeof DEMO_OFFICERS)}
                      className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/40 dark:hover:bg-slate-800/90 border border-slate-200 dark:border-slate-800 text-left transition space-y-1 group disabled:opacity-50 cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 group-hover:text-sky-500 truncate">
                          {demo.badge}
                        </span>
                        <span className="text-[9px] text-slate-400 dark:text-slate-500">Auto-auth</span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-white truncate">{demo.name}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{demo.email}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Regulatory Disclaimer */}
              <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center leading-relaxed mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/60">
                Statutory dispatch records are subject to Sri Lanka Right to Information Act No. 12 of 2016.
                Unauthorized access attempts are monitored and recorded.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 text-center text-xs text-slate-500 dark:text-slate-500">
        CivicSense 🇱🇰 &bull; National Platform Administration Console &bull; Sri Lanka
      </footer>
    </div>
  );
};

export default AdminLoginPage;
