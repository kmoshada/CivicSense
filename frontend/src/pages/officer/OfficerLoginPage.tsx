import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Mail,
  AlertCircle,
  Building2,
  KeyRound,
  Scale,
  ArrowRight,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { useOfficerAuth, STATUTORY_OFFICERS } from '../../contexts/OfficerAuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../contexts/ToastContext';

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
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sky-900/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-900/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-xl space-y-6 relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-sky-500 to-emerald-500 text-slate-950 shadow-xl shadow-sky-500/20 mb-2">
            <ShieldCheck className="w-8 h-8 font-black" />
          </div>
          <div className="flex items-center justify-center space-x-2">
            <h1 className="text-2xl font-black text-white tracking-tight">CivicSense 🇱🇰</h1>
            <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              OFFICER RBAC
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Sri Lanka Statutory Public Authority Officers Portal. Authorized triage, demarcation review & legal complaint investigation.
          </p>
        </div>

        {/* Login Card */}
        <Card className="border-slate-800 bg-slate-900/90 backdrop-blur shadow-2xl">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base text-white">Department Officer Sign In</CardTitle>
                <CardDescription className="text-slate-400 text-xs">
                  Statutory officers enter your government authority credentials
                </CardDescription>
              </div>
              <Scale className="w-5 h-5 text-sky-400" />
            </div>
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
                <label className="text-xs font-semibold text-slate-300">Authority / Officer Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. rda.officer@rda.gov.lk or cmc.officer@cmc.gov.lk"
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
                    value={accessKey}
                    onChange={(e) => setAccessKey(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold py-2 text-xs shadow-lg shadow-sky-600/30"
                isLoading={submitting}
              >
                Authenticate Statutory Session
              </Button>
            </form>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-800" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-wider">
                <span className="bg-slate-900 px-3 text-slate-500">
                  Quick Demo Statutory Officer Profiles
                </span>
              </div>
            </div>

            {/* Quick Demo Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(STATUTORY_OFFICERS) as Array<keyof typeof STATUTORY_OFFICERS>).map((key) => {
                const off = STATUTORY_OFFICERS[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectDemo(key)}
                    disabled={submitting}
                    className="text-left p-2.5 rounded-xl border border-slate-800 bg-slate-950/70 hover:bg-slate-800/80 hover:border-slate-700 transition flex items-start justify-between group disabled:opacity-50"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center space-x-1.5">
                        <Building2 className="w-3.5 h-3.5 text-sky-400 group-hover:text-emerald-400 transition" />
                        <span className="text-xs font-bold text-slate-200">{off.name.split(' (')[0]}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-1">{off.departmentName}</p>
                      <span className="inline-block text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 border border-slate-800">
                        {off.act}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-white transition shrink-0 ml-1 self-center" />
                  </button>
                );
              })}
            </div>

            <div className="pt-2 text-center space-y-2">
              <a
                href="/"
                className="block text-xs text-slate-400 hover:text-slate-200 transition"
              >
                &larr; Return to Public Citizen Portal
              </a>
              <div className="pt-2 border-t border-slate-800/80">
                <span className="text-[11px] text-slate-500">
                  National Platform Administrator?{' '}
                  <a
                    href="http://localhost:5174"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-400 hover:text-amber-300 font-semibold underline ml-1"
                  >
                    Open Platform Admin Portal (Port 5174) &rarr;
                  </a>
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
