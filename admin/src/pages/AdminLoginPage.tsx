import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, AlertCircle, Loader2 } from 'lucide-react';
import { useAdminAuth, DEMO_OFFICERS } from '../contexts/AdminAuthContext';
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
      toast.success('Administrator authenticated successfully');
      navigate('/', { replace: true });
    } catch (err: any) {
      const errMsg = formatAdminApiError(err);
      setError(errMsg);
      toast.error(errMsg);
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
      toast.success(`Authenticated as ${officer.name}`);
      navigate('/', { replace: true });
    } catch (err: any) {
      const errMsg = formatAdminApiError(err);
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left Side: Illustration */}
        <div className="bg-amber-50/40 p-6 sm:p-10 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-100">
          <div className="w-full max-w-sm">
            <img
              src="/login.svg"
              alt="CivicSense Platform Admin"
              className="w-full h-auto object-contain select-none"
            />
            <div className="text-center mt-4">
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 mb-1.5">
                PLATFORM ADMIN
              </span>
              <h3 className="text-base font-bold text-slate-800">CivicSense Admin Portal</h3>
              <p className="text-xs text-slate-500 mt-0.5">National Statutory Routing & Authority Directory</p>
            </div>
          </div>
        </div>

        {/* Right Side: Clean Form */}
        <div className="p-6 sm:p-10 flex flex-col justify-center">
          <div className="max-w-sm w-full mx-auto space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Administrator Sign In</h2>
              <p className="text-xs text-slate-500 mt-1">Enter your platform administrator credentials</p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Administrator Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@civicsense.gov.lk"
                    className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium py-2 text-xs sm:text-sm rounded-xl"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Authorize & Sign In'}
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
                {Object.entries(DEMO_OFFICERS).map(([key, demo]) => (
                  <button
                    key={key}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSelectDemo(key as keyof typeof DEMO_OFFICERS)}
                    className="p-2 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-slate-100 hover:border-slate-300 transition text-left text-[11px] disabled:opacity-50 cursor-pointer"
                  >
                    <span className="font-semibold text-slate-800 block truncate">{demo.badge}</span>
                    <span className="text-slate-500 text-[10px] block truncate">{demo.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="text-center pt-2 border-t border-slate-100">
              <a href="http://localhost:5173" className="text-xs text-slate-400 hover:text-slate-600">
                &larr; Public Citizen Portal (Port 5173)
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
