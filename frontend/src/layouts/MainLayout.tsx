import React, { useEffect } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import {
  ArrowRight,
  Menu,
  X,
  Landmark,
  BarChart3,
  LogIn,
  LogOut,
  User,
  Scale,
  Search,
  PhoneCall,
  HelpCircle,
  Sparkles,
  Home,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { PageTransition } from '../components/PageTransition';
import { useAuth } from '../contexts/AuthContext';

export const MainLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const { user, signOut } = useAuth();
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { label: 'How It Works', path: '/how-it-works', icon: Sparkles },
    { label: 'Track Report', path: '/track', icon: Search },
    { label: 'Departments', path: '/departments', icon: Landmark },
    { label: 'Statutory Rules', path: '/jurisdictions', icon: Scale },
    { label: 'Emergency', path: '/emergency', icon: PhoneCall },
    { label: 'FAQ', path: '/faq', icon: HelpCircle },
  ];

  const isActive = (path: string) => {
    if (path === '/home') return location.pathname === '/home';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[70px] flex items-center justify-between gap-4">
          {/* Brand */}
          <Link to="/home" className="flex items-center gap-2.5 shrink-0 group">
            <img
              src="/logo.png"
              alt="CivicSense"
              className="h-9 sm:h-10 w-auto object-contain select-none"
            />
            <span className="hidden sm:inline-flex px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-teal-50 text-teal-800 rounded-full border border-teal-200/80">
              Sri Lanka
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-3 py-2 rounded-xl text-[13px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-brand-50 text-brand-800'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Cluster */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <Link to="/report">
              <Button variant="primary" size="sm" className="px-3.5">
                <span>Report Issue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>

            {user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  to="/app"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100/90 hover:bg-slate-200/80 text-xs font-semibold text-slate-800 transition-colors border border-slate-200/80 max-w-[150px]"
                  title="Open Citizen Dashboard"
                >
                  <User className="w-3.5 h-3.5 text-brand-700 shrink-0" />
                  <span className="truncate">{user.displayName || user.email?.split('@')[0]}</span>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => signOut()}
                  className="px-2.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="sr-only">Sign Out</span>
                </Button>
              </div>
            ) : (
              <Link to="/login">
                <Button variant="outline" size="sm">
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </Button>
              </Link>
            )}

            <ThemeToggle />

            <Link
              to="/officer/login"
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-brand-800 hover:bg-brand-50/70 transition-colors whitespace-nowrap"
              title="Statutory Authority Officer Console"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Officers</span>
            </Link>
          </div>

          {/* Mobile / Tablet Controls */}
          <div className="flex items-center gap-1.5 lg:hidden">
            <ThemeToggle className="sm:hidden" />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Panel */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200/80 bg-white px-4 sm:px-6 py-5 space-y-5 shadow-civic-lg animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <Link
                to="/home"
                className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition-colors ${
                  isActive('/home') ? 'bg-brand-50 text-brand-800' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Home className="w-4 h-4 text-brand-600 shrink-0" />
                <span>Home</span>
              </Link>
              {navLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition-colors ${
                      active ? 'bg-brand-50 text-brand-800' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-brand-700' : 'text-slate-400'}`} />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
              <Link
                to="/analytics"
                className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition-colors ${
                  isActive('/analytics') ? 'bg-brand-50 text-brand-800' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BarChart3 className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Public Analytics</span>
              </Link>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
              <Link to="/report" className="flex-1">
                <Button variant="primary" className="w-full">
                  <span>Report an Incident</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              {user ? (
                <>
                  <Link to="/app" className="flex-1">
                    <Button variant="outline" className="w-full">
                      <span>Citizen Dashboard</span>
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    onClick={() => signOut()}
                    className="text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </Button>
                </>
              ) : (
                <Link to="/login" className="flex-1">
                  <Button variant="outline" className="w-full">
                    <LogIn className="w-4 h-4" />
                    <span>Citizen Sign In</span>
                  </Button>
                </Link>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100">
              <Link
                to="/officer/login"
                className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-brand-50 text-slate-700 hover:text-brand-800 border border-slate-200/80 text-xs font-semibold transition-colors"
              >
                <Scale className="w-4 h-4 text-brand-600" />
                <span>Statutory Authority Officer Console</span>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>

      {/* Footer */}
      <footer className="bg-white text-slate-600 border-t border-slate-200/80 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
            <div className="space-y-3.5">
              <Link to="/home" className="inline-flex items-center gap-2">
                <img
                  src="/logo.png"
                  alt="CivicSense Sri Lanka"
                  className="h-9 w-auto object-contain select-none"
                />
              </Link>
              <p className="text-sm leading-relaxed text-slate-500">
                Helping Sri Lankan citizens route public infrastructure issues to the legally responsible authority on the first try.
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Citizen-Approved Dispatch Only</span>
              </div>
            </div>

            <div>
              <h4 className="font-display text-sm font-bold text-slate-900 mb-3.5">Citizen Services</h4>
              <ul className="space-y-2.5 text-sm">
                <li><Link to="/report" className="hover:text-brand-700 transition-colors">Report an Incident</Link></li>
                <li><Link to="/track" className="hover:text-brand-700 transition-colors">Track Report Status</Link></li>
                <li><Link to="/departments" className="hover:text-brand-700 transition-colors">Authority Directory</Link></li>
                <li><Link to="/emergency" className="hover:text-brand-700 transition-colors">Emergency Hotlines</Link></li>
                <li><Link to="/analytics" className="hover:text-brand-700 transition-colors">Civic Efficiency Metrics</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-display text-sm font-bold text-slate-900 mb-3.5">Guides &amp; Transparency</h4>
              <ul className="space-y-2.5 text-sm">
                <li><Link to="/how-it-works" className="hover:text-brand-700 transition-colors">How CivicSense Works</Link></li>
                <li><Link to="/jurisdictions" className="hover:text-brand-700 transition-colors">Statutory Routing Rules</Link></li>
                <li><Link to="/faq" className="hover:text-brand-700 transition-colors">FAQ &amp; Citizen Rights</Link></li>
                <li><Link to="/app" className="hover:text-brand-700 transition-colors">Citizen Dashboard</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-display text-sm font-bold text-slate-900 mb-3.5">Public Authorities</h4>
              <p className="text-sm leading-relaxed text-slate-500 mb-4">
                Authorized municipal and statutory officers can review routed cases and record remediation status updates.
              </p>
              <Link
                to="/officer/login"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-brand-50 text-slate-800 hover:text-brand-800 border border-slate-200 text-xs font-semibold transition-colors"
              >
                <Scale className="w-3.5 h-3.5 text-brand-700" />
                <span>Statutory Officer Console</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <p>Built for transparent civic accountability across Sri Lanka (English &amp; සිංහල).</p>
            <div className="inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>CivicSense Statutory Engine Online</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
