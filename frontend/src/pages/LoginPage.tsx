import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  LogIn,
  UserPlus,
  AlertTriangle,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Button } from '../components/ui/Button';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { CivicApi } from '../services/api';

function formatAuthError(err: any): string {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
}

export const LoginPage: React.FC = () => {
  const { user, isConfigured, signInWithEmail, signUpWithEmail, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/app';

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  if (user) {
    return (
      <div className="min-h-screen civic-hero-bg flex items-center justify-center p-4">
        <div className="w-full max-w-sm p-8 rounded-2xl bg-white border border-slate-200/90 shadow-civic-lg text-center space-y-5">
          <img
            src="/logo-mark.png"
            alt="CivicSense"
            className="w-14 h-14 object-contain mx-auto select-none"
          />
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Already Signed In</h2>
            <p className="text-sm text-slate-500 mt-1">{user.displayName || user.email}</p>
          </div>
          <Button onClick={() => navigate(redirectTo)} className="w-full" size="lg">
            Continue to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email.trim(), password);
      } else {
        await signUpWithEmail(email.trim(), password, displayName);
      }
      try {
        await CivicApi.verifySession();
      } catch (verifyErr) {
        console.warn('[CivicSense Login] Session verification warning:', verifyErr);
      }
      navigate(redirectTo, { replace: true });
      toast.success(mode === 'signin' ? 'Signed in successfully' : 'Account created successfully');
    } catch (err: any) {
      const msg = formatAuthError(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      try {
        await CivicApi.verifySession();
      } catch (verifyErr) {
        console.warn('[CivicSense Login] Session verification warning:', verifyErr);
      }
      navigate(redirectTo, { replace: true });
      toast.success('Signed in with Google');
    } catch (err: any) {
      const msg = formatAuthError(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setGoogleLoading(false);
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
          <span>Back to CivicSense Home</span>
        </Link>
        <ThemeToggle />
      </div>

      <div className="w-full max-w-4xl bg-white rounded-3xl border border-slate-200/90 shadow-civic-lg overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Side: Brand & Assurance */}
        <div className="md:col-span-5 bg-gradient-to-b from-brand-50/90 to-teal-50/60 p-7 sm:p-9 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-200/70 space-y-6">
          <div className="space-y-1.5">
            <img
              src="/logo.png"
              alt="CivicSense Sri Lanka"
              className="h-9 w-auto object-contain select-none"
            />
            <span className="text-xs font-semibold text-teal-700 block">Citizen Portal · Sri Lanka</span>
          </div>

          <div className="my-auto py-2">
            <img
              src="/login.svg"
              alt="CivicSense Incident Triage"
              className="w-full max-w-[240px] mx-auto h-auto object-contain select-none"
            />
          </div>

          <ul className="space-y-2.5 text-xs text-slate-700 font-medium">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
              <span>AI photo analysis with citizen confirmation</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
              <span>English &amp; සිංහල official complaint drafts</span>
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand-700 shrink-0" />
              <span>Full tracking history in your personal ledger</span>
            </li>
          </ul>
        </div>

        {/* Right Side: Auth Form */}
        <div className="md:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div className="max-w-sm w-full mx-auto space-y-6">
            {/* Mode Switcher Tabs */}
            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                }}
                className={`py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                  mode === 'signin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                  mode === 'signup' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Create Account
              </button>
            </div>

            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                {mode === 'signin' ? 'Welcome back' : 'Create your citizen account'}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {mode === 'signin'
                  ? 'Sign in to file reports and track authority responses.'
                  : 'Register in seconds to start reporting public issues.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs sm:text-sm text-rose-800 flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Google Sign-In */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={!isConfigured || googleLoading || submitting}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-300/90 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2.5 shadow-2xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-brand-700" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
              )}
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-slate-200" />
              <span className="shrink mx-3 text-xs text-slate-400 font-medium">or continue with email</span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            {/* Email/Password Form */}
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Kasun Perera"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300/90 rounded-xl focus:outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-500/15 text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="citizen@example.lk"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300/90 rounded-xl focus:outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-500/15 text-slate-900 placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter at least 6 characters"
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-300/90 rounded-xl focus:outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-500/15 text-slate-900 placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={!isConfigured || submitting || googleLoading}
                className="w-full"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : mode === 'signin' ? (
                  <LogIn className="w-4 h-4" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
              </Button>
            </form>

            <div className="text-center pt-3 border-t border-slate-100 text-xs text-slate-500">
              Statutory authority officer?{' '}
              <Link to="/officer/login" className="text-brand-700 font-semibold hover:underline">
                Sign in to Officer Console
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
