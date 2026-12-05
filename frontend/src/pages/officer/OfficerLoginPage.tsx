import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Mail,
  AlertCircle,
  Building2,
  Scale,
  ArrowLeft,
  ChevronRight,
  ExternalLink
} from 'lucide-react';
import { useOfficerAuth, STATUTORY_OFFICERS } from '../../contexts/OfficerAuthContext';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../contexts/ToastContext';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { LoginIllustration } from '../../components/auth/LoginIllustration';

export const OfficerLoginPage: React.FC = () => {
  const { toast } = useToast();
  const { login, loginAsDemo, isAuthenticated } = useOfficerAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate('/officer/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !accessKey) {
      setError('Please enter both your authority email and access key.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await login(email.trim(), accessKey);
      toast.success('Officer authenticated successfully', { title: 'Statutory Session Started' });
      navigate('/officer/dashboard', { replace: true });
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Authentication failed. Please verify credentials.';
      setError(msg);
      toast.error(msg, { title: 'Authentication Failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectDemo = async (key: keyof typeof STATUTORY_OFFICERS) => {
    setSubmitting(true);
    setError(null);
    try {
      await loginAsDemo(key);
      const officer = STATUTORY_OFFICERS[key];
      toast.success(`Authenticated as ${officer.name} (${officer.departmentName})`, {
        title: 'Officer Session Started',
      });
      navigate('/officer/dashboard', { replace: true });
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Demo officer sign-in failed.';
      setError(msg);
      toast.error(msg, { title: 'Demo Login Failed' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors duration-300">
      {/* Top Utility Header */}
      <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center space-x-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Citizen Portal</span>
        </Link>

        <div className="flex items-center space-x-3">
          <a
            href="http://localhost:5174/login"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center space-x-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl text-amber-700 bg-amber-100/80 hover:bg-amber-200 dark:text-amber-300 dark:bg-amber-950/80 dark:hover:bg-amber-900/80 border border-amber-200 dark:border-amber-800/70 transition"
          >
            <span>Platform Admin (5174)</span>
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
              badgeText="Statutory Authority Console"
              title="Statutory Demarcation & Incident Triage Command"
              subtitle="Authorized engineering officers at RDA, CMC, NWSDB, and CEB log in to inspect verified incident demarcations, resolve jurisdiction disputes, and track SLA remediation."
              features={[
                {
                  icon: <Building2 className="w-4 h-4 text-sky-500 dark:text-sky-400 shrink-0 mt-0.5" />,
                  title: 'Department Scope Isolation',
                  desc: 'Engineers access only incidents falling within their statutory legislative boundaries.',
                },
                {
                  icon: <Scale className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />,
                  title: 'Statutory Act Compliance',
                  desc: 'Cites legal mandates directly (RDA Act No. 73 of 1981, NWSDB Act No. 2 of 1974).',
                },
                {
                  icon: <ShieldCheck className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0 mt-0.5" />,
                  title: 'Role-Based Remediation Workflows',
                  desc: 'Acknowledge citizen complaints, dispatch repair crews, and publish completion proofs.',
                },
              ]}
            />
          </div>

          {/* Right Column: Officer Auth Form & Demo Profiles */}
          <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-center">
            <div className="w-full max-w-lg mx-auto p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl dark:shadow-2xl backdrop-blur-xl transition-colors">
              
              {/* Header */}
              <div className="flex items-center justify-between pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                      Officer Sign In
                    </h1>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                      OFFICER RBAC
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Statutory officers enter your government department credentials
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-emerald-500 text-slate-950 flex items-center justify-center font-bold shadow-sm">
                  <ShieldCheck className="w-5 h-5 text-slate-950 font-black" />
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
                    Authority / Officer Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. rda.officer@rda.gov.lk or cmc.officer@cmc.gov.lk"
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
                      value={accessKey}
                      onChange={(e) => setAccessKey(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-3 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
                      required
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-sky-600 hover:bg-sky-700 text-white font-bold py-2.5 text-xs rounded-xl shadow-md transition"
                  isLoading={submitting}
                >
                  Authenticate Statutory Session
                </Button>
              </form>

              {/* Quick Demo Profiles Divider */}
              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-wider">
                  <span className="bg-white dark:bg-slate-900 px-3 text-slate-500 dark:text-slate-400">
                    Quick Demo Statutory Officer Profiles
                  </span>
                </div>
              </div>

              {/* Quick Demo Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                {(Object.keys(STATUTORY_OFFICERS) as Array<keyof typeof STATUTORY_OFFICERS>).map((key) => {
                  const off = STATUTORY_OFFICERS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectDemo(key)}
                      disabled={submitting}
                      className="text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 hover:bg-slate-100 dark:bg-slate-800/40 dark:hover:bg-slate-800/90 transition flex items-start justify-between group disabled:opacity-50 cursor-pointer"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center space-x-1.5">
                          <Building2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 group-hover:text-emerald-500 transition" />
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{off.name.split(' (')[0]}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-1">{off.departmentName}</p>
                        <span className="inline-block text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-900 text-amber-800 dark:text-amber-300 border border-slate-300 dark:border-slate-800">
                          {off.act}
                        </span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition shrink-0 ml-1 self-center" />
                    </button>
                  );
                })}
              </div>

              {/* Bottom Notice */}
              <div className="pt-4 text-center border-t border-slate-100 dark:border-slate-800/80 mt-4">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  National Platform Administrator?{' '}
                  <a
                    href="http://localhost:5174/login"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-600 dark:text-amber-400 hover:underline font-semibold ml-1 inline-flex items-center space-x-1"
                  >
                    <span>Open Admin Portal (Port 5174)</span>
                    <ExternalLink className="w-3 h-3 inline" />
                  </a>
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 text-center text-xs text-slate-500 dark:text-slate-500">
        CivicSense 🇱🇰 &bull; Statutory Authority Officer Console &bull; Sri Lanka
      </footer>
    </div>
  );
};

export default OfficerLoginPage;
