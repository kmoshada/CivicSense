import React, { useState, useEffect } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  AlertTriangle,
  FolderOpen,
  Landmark,
  BarChart3,
  Settings,
  ShieldCheck,
  ChevronRight,
  LogIn,
  LogOut,
  Bell,
  Cpu,
  User as UserIcon
} from 'lucide-react';
import { CivicApi, HealthStatus } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export const DashboardLayout: React.FC = () => {
  const location = useLocation();
  const { user, signOut } = useAuth();
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    CivicApi.getHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  const navItems = [
    { label: 'Overview', path: '/app', icon: LayoutDashboard },
    { label: 'Report Incident', path: '/report', icon: AlertTriangle, highlight: true },
    { label: 'My Reports', path: '/my-reports', icon: FolderOpen },
    { label: 'Departments', path: '/departments', icon: Landmark },
    { label: 'Civic Analytics', path: '/analytics', icon: BarChart3 },
    { label: 'Admin Triage', path: '/admin', icon: ShieldCheck },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800">
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 border-b border-slate-800 space-x-3">
          <Link to="/" className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-500 to-teal-400 flex items-center justify-center text-white font-extrabold text-base shadow-sm">
              CS
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-bold text-white text-base tracking-tight">CivicSense</span>
                <span className="text-[10px] font-bold px-1.5 py-0.2 bg-teal-500/20 text-teal-300 rounded border border-teal-500/30">LK</span>
              </div>
              <p className="text-[10px] text-slate-400">Citizen Portal</p>
            </div>
          </Link>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/30'
                    : item.highlight
                    ? 'bg-brand-950/60 text-brand-300 hover:bg-brand-900/60 border border-brand-800/40'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : item.highlight ? 'text-brand-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {isActive && <ChevronRight className="w-3.5 h-3.5 text-white/70" />}
              </Link>
            );
          })}
        </nav>

        {/* System Health Status Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-400 flex items-center space-x-1.5">
              <Cpu className="w-3.5 h-3.5 text-slate-400" />
              <span>Backend Engine</span>
            </span>
            <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ${
              health?.status === 'healthy' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-slate-800 text-slate-400'
            }`}>
              {health?.status === 'healthy' ? 'Online' : 'Connecting'}
            </span>
          </div>

          <div className="text-[10px] text-slate-500 flex justify-between">
            <span>Gemini Vision</span>
            <span className={health?.gemini_configured ? 'text-emerald-400 font-medium' : 'text-slate-400'}>
              {health?.gemini_configured ? 'Active' : 'Unconfigured'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 shadow-sm">
          <div className="flex items-center space-x-2 text-xs text-slate-500">
            <Link to="/app" className="hover:text-slate-900 transition font-medium">CivicSense</Link>
            <span>/</span>
            <span className="text-slate-900 font-semibold capitalize">
              {location.pathname.replace('/', '').replace('-', ' ') || 'Overview'}
            </span>
          </div>

          <div className="flex items-center space-x-4">
            <div className="hidden sm:flex items-center space-x-2 px-3 py-1 bg-slate-100 rounded-lg text-xs font-medium text-slate-600">
              <span className="w-2 h-2 rounded-full bg-teal-500"></span>
              <span>Colombo District Jurisdiction</span>
            </div>

            <Link to="/report">
              <button className="bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm transition flex items-center space-x-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Quick Report</span>
              </button>
            </Link>

            {user ? (
              <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
                <span className="hidden md:inline-flex items-center space-x-1.5 text-xs font-medium text-slate-700">
                  <UserIcon className="w-3.5 h-3.5 text-sky-600" />
                  <span className="max-w-[130px] truncate">{user.displayName || user.email}</span>
                </span>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                state={{ from: location.pathname }}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition"
              >
                <LogIn className="w-3.5 h-3.5 text-sky-600" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </header>

        {/* Content Viewport */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
