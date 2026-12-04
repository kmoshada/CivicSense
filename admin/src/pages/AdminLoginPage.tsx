import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, AlertCircle, ArrowRight, Building2, KeyRound } from 'lucide-react';
import { useAdminAuth, DEMO_OFFICERS } from '../contexts/AdminAuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useToast } from '../contexts/ToastContext';
import { formatAdminApiError } from '../services/adminApi';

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
      toast.success('Officer authenticated successfully', { title: 'Login Successful' });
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
        title: 'Officer Session Started',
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
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background radial ambient lights */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sky-900/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-900/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg space-y-6 relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-sky-500 to-amber-500 text-slate-950 shadow-xl shadow-sky-500/20 mb-2">
            <ShieldCheck className="w-8 h-8 font-black" />
          </div>
          <div className="flex items-center justify-center space-x-2">
            <h1 className="text-2xl font-black text-white tracking-tight">CivicSense</h1>
            <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              PLATFORM ADMIN
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Sri Lanka National Platform Administration, Statutory Routing Rules & Authority Governance
          </p>
        </div>

        {/* Officer Redirect Notice Banner */}
        <div className="p-3.5 bg-sky-950/40 border border-sky-800/60 rounded-xl text-xs text-sky-200 flex items-start space-x-3">
          <Building2 className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-sky-100">Looking for the Statutory Authority Officer Console?</p>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Field officers and departmental engineers (RDA, CMC, NWSDB, CEB) manage incident queues directly on the Main Portal:
            </p>
            <a
              href="http://localhost:5173/officer/login"
              className="inline-flex items-center space-x-1 text-xs font-bold text-sky-400 hover:text-sky-300 underline mt-1"
            >
              <span>Go to Officer Console on Main Portal (Port 5173)</span>
              <ArrowRight className="w-3 h-3 ml-0.5" />
            </a>
          </div>
        </div>

        {/* Login Card */}
        <Card className="border-slate-800 bg-slate-900/90 backdrop-blur shadow-2xl">
          <CardHeader>
            <CardTitle>Platform Administrator Sign In</CardTitle>
            <CardDescription>
              Sign in with your national administrator credentials to manage routing logic, statutory authority directories, and civic triage.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div className="p-3 bg-rose-950/60 border border-rose-800/80 rounded-xl text-xs text-rose-300 flex items-start space-x-2 animate-fade-in">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Officer / Department Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. admin@civicsense.gov.lk or rda.officer@rda.gov.lk"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Access Key / Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                className="w-full bg-sky-600 hover:bg-sky-500 font-bold"
                isLoading={submitting}
              >
                <span>Authorize & Access Triage Console</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </form>

            {/* Quick Demo Accounts Selection */}
            <div className="pt-4 border-t border-slate-800 space-y-2">
              <div className="flex items-center space-x-2 text-[11px] font-semibold text-slate-400">
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span>One-Click Platform Administrator Profiles:</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Object.entries(DEMO_OFFICERS).map(([key, demo]) => (
                  <button
                    key={key}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSelectDemo(key as keyof typeof DEMO_OFFICERS)}
                    className="p-2.5 rounded-lg bg-slate-950/70 hover:bg-slate-800 border border-slate-800 text-left transition space-y-1 group disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-sky-400 group-hover:text-sky-300 truncate">
                        {demo.badge}
                      </span>
                      <span className="text-[9px] text-slate-500">Auto-auth</span>
                    </div>
                    <p className="text-xs font-semibold text-white truncate">{demo.name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{demo.email}</p>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Regulatory Disclaimer */}
        <p className="text-[11px] text-slate-500 text-center leading-relaxed">
          Statutory dispatch records are subject to Sri Lanka Right to Information Act No. 12 of 2016.
          Unauthorized access attempts are monitored and recorded.
        </p>
      </div>
    </div>
  );
};
