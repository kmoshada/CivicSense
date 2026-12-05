import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, AlertCircle, Loader2 } from 'lucide-react';
import { useOfficerAuth } from '../../contexts/OfficerAuthContext';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../contexts/ToastContext';

export const OfficerLoginPage: React.FC = () => {
  const { toast } = useToast();
  const { login, isAuthenticated } = useOfficerAuth();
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
              <p className="text-xs text-slate-500 mt-0.5">Departmental incident review and routing</p>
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
                    placeholder="Officer email address"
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
