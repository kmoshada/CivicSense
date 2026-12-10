import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, AlertTriangle } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ThemeToggle } from '../components/ui/ThemeToggle';

export const WelcomePage: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col civic-hero-bg text-slate-900">
      {/* Minimal Top Bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo.png"
            alt="CivicSense Sri Lanka"
            className="h-9 sm:h-10 w-auto object-contain select-none"
          />
          <span className="hidden sm:inline-flex px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-teal-50 text-teal-800 rounded-full border border-teal-200/80">
            Sri Lanka
          </span>
        </div>

        <ThemeToggle />
      </header>

      {/* Centered Welcome Content */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 pb-16">
        <div className="w-full max-w-2xl mx-auto text-center space-y-7">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-2xs text-xs sm:text-sm font-semibold text-slate-700 animate-text-reveal">
            <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
            <span>Welcome</span>
            <span className="text-slate-300">·</span>
            <span className="sinhala-font text-teal-700 font-bold">ආයුබෝවන්</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.16] animate-text-reveal animate-delay-75">
              Welcome to{' '}
              <span className="pb-2 bg-gradient-to-r from-brand-700 via-brand-600 to-teal-600 bg-clip-text text-transparent">
                CivicSense
              </span>
            </h1>
            <p className="sinhala-font text-sm sm:text-base font-semibold text-teal-700 animate-text-reveal animate-delay-150">
              ශ්‍රී ලංකාවේ පොදු ගැටලු නිවැරදි රාජ්‍ය ආයතනය වෙත පහසුවෙන් යොමු කරන්න
            </p>
          </div>

          <p className="text-base sm:text-lg text-slate-600 max-w-xl mx-auto leading-relaxed animate-text-reveal animate-delay-225">
            Report public infrastructure problems clearly and make sure they reach the right Sri Lankan authority on the first try.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2 animate-card-rise animate-delay-300">
            <Link to="/home" className="w-full sm:w-auto">
              <Button size="lg" variant="primary" className="w-full sm:w-auto px-8 shadow-md group">
                <span>Enter Website</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Button>
            </Link>

            <Link to="/report" className="w-full sm:w-auto">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto px-8 shadow-sm">
                <AlertTriangle className="w-4 h-4" />
                <span>Report a Problem</span>
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};

export default WelcomePage;
