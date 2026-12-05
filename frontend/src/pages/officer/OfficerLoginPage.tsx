import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, AlertCircle, Building2, ChevronRight, Loader2 } from 'lucide-react';
import { useOfficerAuth, STATUTORY_OFFICERS } from '../../contexts/OfficerAuthContext';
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
      toast.success('Officer authenticated successfully');
      navigate('/officer/dashboard', { replace: true });
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Authentication failed. Please verify credentials.';
      setError(msg);
      toast.error(msg);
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
      toast.success(`Authenticated as ${officer.name} (${officer.departmentName})`);
      navigate('/officer/dashboard', { replace: true });
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || 'Demo officer sign-in failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left Side: Illustration */}
        <div className="bg-sky-50/50 p-6 sm:p-10 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-100">
          <div className="w-full max-w-sm">
            <img
              src="/login.svg"
              alt="Statutory Authority Console"
              className="w-full h-auto object-contain select-none"
            />
            <div className="text-center mt-4">
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-200 mb-1.5">
                OFFICER CONSOLE
              </span>
              <h3 className="text-base font-bold text-slate-800">Statutory Authority Officers</h3>
              <p className="text-xs text-slate-500 mt-0.5">RDA, CMC, NWSDB, CEB Incident Triage & Demarcation</p>
            </div>
          </div>
        </div>

        {/* Right Side: Clean Form */}
        <div className="p-6 sm:p-10 flex flex-col justify-center">
          <div className="max-w-sm w-full mx-auto space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Officer Sign In</h2>
              <p className="text-xs text-slate-500 mt-1">Enter your government department credentials</p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Department / Officer Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rda.officer@rda.gov.lk"
                    className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Access Key</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    value={accessKey}
                    onChange={(e) => setAccessKey(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-sky-600 hover:bg-sky-700 text-white font-medium py-2 text-xs sm:text-sm rounded-xl"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Authenticate Session'}
              </Button>
            </form>

            {/* Quick Demo Selector */}
            <div className="pt-2">
              <div className="relative flex items-center my-3">
                <div className="flex-grow border-t border-slate-200" />
                <span className="flex-shrink mx-3 text-[10px] text-slate-400 uppercase font-semibold">Demo Profiles</span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(STATUTORY_OFFICERS) as Array<keyof typeof STATUTORY_OFFICERS>).slice(0, 4).map((key) => {
                  const off = STATUTORY_OFFICERS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectDemo(key)}
                      disabled={submitting}
                      className="text-left p-2 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-slate-100 hover:border-slate-300 transition text-[11px] disabled:opacity-50 cursor-pointer"
                    >
                      <span className="font-semibold text-slate-800 block truncate">{off.departmentCode}</span>
                      <span className="text-slate-500 text-[10px] block truncate">{off.name.split(' ')[1] || off.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="text-center pt-2 border-t border-slate-100">
              <Link to="/" className="text-xs text-slate-400 hover:text-slate-600">
                &larr; Return to Citizen Portal
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OfficerLoginPage;
