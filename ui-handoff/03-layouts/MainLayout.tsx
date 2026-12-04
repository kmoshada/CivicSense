import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Menu, X, Landmark, FileText, BarChart3, LogIn, LogOut, User } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';

export const MainLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-teal-500 flex items-center justify-center text-white font-extrabold text-lg shadow-md shadow-brand-500/20">
              CS
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold tracking-tight text-slate-900">CivicSense</span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-teal-100 text-teal-800 rounded-full border border-teal-200">
                  Sri Lanka
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">Intelligent Civic Triage & Jurisdictional Routing</p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-600">
            <Link to="/" className="hover:text-brand-600 transition">Home</Link>
            <Link to="/departments" className="hover:text-brand-600 transition">Departments</Link>
            <Link to="/analytics" className="hover:text-brand-600 transition">Civic Analytics</Link>
            <Link to="/my-reports" className="hover:text-brand-600 transition">Track Reports</Link>
          </nav>

          <div className="hidden sm:flex items-center space-x-3">
            {user ? (
              <div className="flex items-center space-x-2">
                <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700">
                  <User className="w-3.5 h-3.5 text-sky-600" />
                  <span className="max-w-[140px] truncate">{user.displayName || user.email}</span>
                </span>
                <Button variant="outline" size="sm" onClick={() => signOut()}>
                  <LogOut className="w-3.5 h-3.5 mr-1" />
                  <span>Sign Out</span>
                </Button>
              </div>
            ) : (
              <Link to="/login">
                <Button variant="outline" size="sm">
                  <LogIn className="w-3.5 h-3.5 mr-1" />
                  <span>Sign In</span>
                </Button>
              </Link>
            )}
            <Link to="/app">
              <Button variant="outline" size="sm">
                Dashboard
              </Button>
            </Link>
            <Link to="/report">
              <Button variant="primary" size="sm">
                <span>Report Incident</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-slate-200 bg-white px-4 py-4 space-y-3">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-slate-700">Home</Link>
            <Link to="/departments" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-slate-700">Departments Directory</Link>
            <Link to="/analytics" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-slate-700">Analytics</Link>
            <Link to="/my-reports" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-slate-700">My Reports</Link>
            <div className="pt-2 flex flex-col gap-2">
              <Link to="/app" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="outline" className="w-full">Citizen Portal</Button>
              </Link>
              <Link to="/report" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="primary" className="w-full">Report Incident</Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Outlet */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-white font-bold text-base">
              <div className="w-7 h-7 rounded-lg bg-brand-500 text-white flex items-center justify-center font-black text-xs">CS</div>
              <span>CivicSense Sri Lanka</span>
            </div>
            <p className="leading-relaxed">
              Eliminating municipal report bouncing through AI-guided statutory jurisdiction verification and asset boundary detection.
            </p>
          </div>
          <div>
            <h4 className="text-slate-200 font-semibold mb-3">Core Modules</h4>
            <ul className="space-y-2">
              <li><Link to="/report" className="hover:text-white transition">Incident Reporting</Link></li>
              <li><Link to="/departments" className="hover:text-white transition">Authority Directory (RDA/CMC/NWSDB)</Link></li>
              <li><Link to="/analytics" className="hover:text-white transition">Civic Efficiency Metrics</Link></li>
              <li><Link to="/admin" className="hover:text-white transition">Authority Triage Console</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-slate-200 font-semibold mb-3">Statutory Frameworks</h4>
            <ul className="space-y-2">
              <li>RDA Act No. 73 of 1981 (Class A/B)</li>
              <li>NWSDB Act No. 2 of 1974 (Meter Demarcation)</li>
              <li>Municipal Councils Ordinance No. 29</li>
              <li>Sri Lanka Electricity Act No. 20</li>
            </ul>
          </div>
          <div>
            <h4 className="text-slate-200 font-semibold mb-3">System Information</h4>
            <p className="leading-relaxed">
              Powered by Python FastAPI, Google Gemini Multimodal Vision, and Sri Lanka Gazette Infrastructure Mapping.
            </p>
            <div className="mt-3 inline-flex items-center space-x-1.5 px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>FastAPI Backend Active</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
