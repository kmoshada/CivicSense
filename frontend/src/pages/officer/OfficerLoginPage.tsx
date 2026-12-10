import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, AlertCircle, Loader2, ShieldCheck, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useOfficerAuth } from '../../contexts/OfficerAuthContext';
import { Button } from '../../components/ui/Button';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useToast } from '../../contexts/ToastContext';

export const OfficerLoginPage: React.FC = () => {
  const { toast } = useToast();
  const { login, isAuthenticated } = useOfficerAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [showKey, setShowKey] = useState(false);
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
    <div className="min-h-screen civic-hero-bg flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-4xl mb-4 flex items-center justify-between">
        <Link
          to="/home"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-brand-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Citizen Portal</span>
        </Link>
        <ThemeToggle />
      </div>

      <div className="w-full max-w-4xl bg-white rounded-3xl border border-slate-200/90 shadow-civic-lg overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Side: Institutional Brand */}
        <div className="md:col-span-5 bg-slate-900 bg-gradient-to-b from-slate-900 via-brand-900 to-brand-800 text-white p-7 sm:p-9 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-white p-1.5 shadow-sm flex items-center justify-center shrink-0">
                <img
                  src="/logo-mark.png"
                  alt="CivicSense"
                  className="w-full h-full object-contain select-none"
                />
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/10 text-teal-200 border border-white/15">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Officer RBAC</span>
              </span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight">
              Statutory Authority Officer Console
            </h2>
            <p className="text-sm text-brand-100/85 leading-relaxed">
              Department-scoped incident review, boundary verification, and auditable status updates for Sri Lankan public agencies.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-4 border border-white/15">
            <img
              src="/login.svg"
              alt="Statutory Authority Console"
              className="w-full max-w-[200px] mx-auto h-auto object-contain select-none"
            />
          </div>

          <p className="text-xs text-brand-200/80">
            All case actions are logged for Right to Information (RTI) Act No. 12 of 2016 accountability.
          </p>
        </div>

        {/* Right Side: Credentials Form */}
        <div className="md:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div className="max-w-sm w-full mx-auto space-y-6">
            <div className="space-y-3">
              <img
                src="/logo.png"
                alt="CivicSense"
                className="h-8 w-auto object-contain select-none"
              />
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Officer Sign In</h1>
                <p className="text-sm text-slate-500 mt-1">
                  Authenticate with your assigned government department email and access key.
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs sm:text-sm text-rose-800 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  Department / Officer Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="officer@department.gov.lk"
                    className="w-full bg-white border border-slate-300/90 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-500/15"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">Access Key</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={accessKey}
                    onChange={(e) => setAccessKey(e.target.value)}
                    placeholder="Enter officer access key"
                    className="w-full bg-white border border-slate-300/90 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-500/15"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                    aria-label={showKey ? 'Hide access key' : 'Show access key'}
                  >
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" size="lg" disabled={submitting} className="w-full">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Authenticate Officer Session'}
              </Button>
            </form>

            <div className="text-center pt-3 border-t border-slate-100 text-xs text-slate-500">
              Looking to report an issue as a citizen?{' '}
              <Link to="/login" className="text-brand-700 font-semibold hover:underline">
                Citizen Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OfficerLoginPage;
