import React from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import {
  ShieldCheck,
  ArrowRight,
  Menu,
  X,
  Landmark,
  FileText,
  BarChart3,
  LogIn,
  LogOut,
  User,
  Scale,
  Search,
  PhoneCall,
  HelpCircle,
  Sparkles,
  BookOpen
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';

export const MainLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const { user, signOut } = useAuth();
  const location = useLocation();

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'How It Works', path: '/how-it-works' },
    { label: 'Statutory Rules', path: '/jurisdictions' },
    { label: 'Track Report', path: '/track' },
    { label: 'Departments', path: '/departments' },
    { label: 'Emergency Hotlines', path: '/emergency' },
    { label: 'FAQ', path: '/faq' },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-3 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-teal-500 flex items-center justify-center text-white font-extrabold text-base shadow-md shadow-brand-500/20">
              CS
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="text-lg font-bold tracking-tight text-slate-900">CivicSense</span>
                <span className="px-1.5 py-0.2 text-[10px] font-bold bg-teal-100 text-teal-800 rounded-full border border-teal-200">
                  Sri Lanka
                </span>
              </div>
              <p className="text-[10px] text-slate-500 hidden sm:block">Intelligent Civic Triage & Jurisdictional Routing</p>
            </div>
          </Link>

          {/* Desktop Navigation Links - Full Width & Refined Typography */}
          <nav className="hidden lg:flex items-center space-x-5 xl:space-x-7 text-xs font-semibold">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`transition-colors py-1 ${
                    active
                      ? 'text-brand-600 font-bold border-b-2 border-brand-600'
                      : 'text-slate-600 hover:text-brand-600'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Cluster */}
          <div className="hidden sm:flex items-center space-x-2.5 sm:space-x-3 shrink-0">
            <Link to="/report">
              <Button variant="primary" size="sm" className="text-[11px] py-1 px-3">
                <span>Report Incident</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </Link>

            {/* Officer Portal Link */}
            <Link
              to="/officer/login"
              className="hidden md:inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 hover:text-sky-800 border border-sky-200/80 text-xs font-semibold transition shadow-2xs"
            >
              <Scale className="w-3.5 h-3.5 text-sky-600" />
              <span>Officer Console</span>
            </Link>

            {user ? (
              <div className="flex items-center space-x-2">
                <Link to="/app">
                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-medium text-slate-700 hover:bg-slate-200 transition">
                    <User className="w-3.5 h-3.5 text-sky-600" />
                    <span className="max-w-[130px] truncate">{user.displayName || user.email}</span>
                  </span>
                </Link>

                <Button variant="outline" size="sm" onClick={() => signOut()} className="text-[11px] py-1 px-2.5">
                  <LogOut className="w-3.5 h-3.5 mr-1" />
                  <span>Sign Out</span>
                </Button>
              </div>
            ) : (
              <Link to="/login">
                <Button variant="outline" size="sm" className="text-[11px] py-1 px-2.5">
                  <LogIn className="w-3.5 h-3.5 mr-1" />
                  <span>Sign In</span>
                </Button>
              </Link>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-slate-200 bg-white px-4 py-4 space-y-2 animate-fade-in shadow-lg">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2 rounded-lg font-medium flex items-center space-x-2 ${
                  isActive('/') ? 'bg-brand-50 text-brand-700 font-bold' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>Home</span>
              </Link>
              <Link
                to="/how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2 rounded-lg font-medium flex items-center space-x-2 ${
                  isActive('/how-it-works') ? 'bg-brand-50 text-brand-700 font-bold' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                <span>How It Works</span>
              </Link>
              <Link
                to="/jurisdictions"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2 rounded-lg font-medium flex items-center space-x-2 ${
                  isActive('/jurisdictions') ? 'bg-brand-50 text-brand-700 font-bold' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Scale className="w-3.5 h-3.5 text-slate-600" />
                <span>Statutory Rules</span>
              </Link>
              <Link
                to="/track"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2 rounded-lg font-medium flex items-center space-x-2 ${
                  isActive('/track') ? 'bg-brand-50 text-brand-700 font-bold' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Search className="w-3.5 h-3.5 text-brand-600" />
                <span>Track Report</span>
              </Link>
              <Link
                to="/departments"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2 rounded-lg font-medium flex items-center space-x-2 ${
                  isActive('/departments') ? 'bg-brand-50 text-brand-700 font-bold' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Landmark className="w-3.5 h-3.5 text-emerald-600" />
                <span>Departments Directory</span>
              </Link>
              <Link
                to="/emergency"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2 rounded-lg font-medium flex items-center space-x-2 ${
                  isActive('/emergency') ? 'bg-brand-50 text-brand-700 font-bold' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <PhoneCall className="w-3.5 h-3.5 text-rose-600" />
                <span>Emergency Hotlines</span>
              </Link>
              <Link
                to="/analytics"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2 rounded-lg font-medium flex items-center space-x-2 ${
                  isActive('/analytics') ? 'bg-brand-50 text-brand-700 font-bold' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5 text-sky-600" />
                <span>Analytics</span>
              </Link>
              <Link
                to="/faq"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2 rounded-lg font-medium flex items-center space-x-2 ${
                  isActive('/faq') ? 'bg-brand-50 text-brand-700 font-bold' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 text-purple-600" />
                <span>FAQ & Citizen Rights</span>
              </Link>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <Link to="/report" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="primary" className="w-full text-xs">Report Incident</Button>
              </Link>
              {/* Officer Portal Mobile Action */}
              <Link
                to="/officer/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center space-x-1.5 w-full py-2 px-3 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 text-xs font-semibold transition"
              >
                <Scale className="w-3.5 h-3.5 text-sky-600" />
                <span>Statutory Officer Console</span>
              </Link>

            {user ? (
                <Link to="/app" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" className="w-full text-xs">Go to Citizen Dashboard</Button>
                </Link>
              ) : (
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" className="w-full text-xs">Sign In</Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Outlet */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-slate-50 text-slate-600 py-12 border-t border-slate-200 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-slate-900 font-bold text-base">
              <div className="w-7 h-7 rounded-lg bg-brand-600 text-white flex items-center justify-center font-black text-xs">CS</div>
              <span>CivicSense Sri Lanka</span>
            </div>
            <p className="leading-relaxed text-slate-500">
              Eliminating municipal report bouncing through AI-guided statutory jurisdiction verification and asset boundary detection.
            </p>
          </div>
          <div>
            <h4 className="text-slate-900 font-semibold mb-3">Core Modules</h4>
            <ul className="space-y-2">
              <li><Link to="/officer/login" className="text-sky-600 hover:text-sky-700 font-semibold transition">Statutory Officer Console (RBAC)</Link></li>
              <li><a href="http://localhost:5174" target="_blank" rel="noopener noreferrer" className="text-amber-600 hover:text-amber-700 font-semibold transition">Platform Admin Portal (5174) &rarr;</a></li>
              <li><Link to="/report" className="hover:text-slate-900 transition">Incident Reporting</Link></li>
              <li><Link to="/how-it-works" className="hover:text-slate-900 transition">How It Works</Link></li>
              <li><Link to="/track" className="hover:text-slate-900 transition">Track Incident Report</Link></li>
              <li><Link to="/departments" className="hover:text-slate-900 transition">Authority Directory (RDA/CMC/NWSDB)</Link></li>
              <li><Link to="/emergency" className="hover:text-slate-900 transition">Emergency Hotlines (119/1990/117)</Link></li>
              <li><Link to="/analytics" className="hover:text-slate-900 transition">Civic Efficiency Metrics</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-slate-900 font-semibold mb-3">Statutory Frameworks</h4>
            <ul className="space-y-2">
              <li><Link to="/jurisdictions" className="hover:text-slate-900 transition">RDA Act No. 73 of 1981 (Class A/B)</Link></li>
              <li><Link to="/jurisdictions" className="hover:text-slate-900 transition">NWSDB Act No. 2 of 1974 (Mains)</Link></li>
              <li><Link to="/jurisdictions" className="hover:text-slate-900 transition">Municipal Councils Ordinance No. 29</Link></li>
              <li><Link to="/jurisdictions" className="hover:text-slate-900 transition">Sri Lanka Electricity Act No. 20</Link></li>
              <li><Link to="/faq" className="hover:text-slate-900 transition">RTI Act No. 12 of 2016 Guidance</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-slate-900 font-semibold mb-3">System Information</h4>
            <p className="leading-relaxed text-slate-500">
              Powered by Python FastAPI, Google Gemini Multimodal Vision, and Sri Lanka Gazette Infrastructure Mapping.
            </p>
            <div className="mt-3 inline-flex items-center space-x-1.5 px-2.5 py-1 rounded bg-slate-100 border border-slate-200 text-slate-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>FastAPI Backend Active</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
