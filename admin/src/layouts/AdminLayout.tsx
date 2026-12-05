import React, { useState, useEffect } from 'react';
import { Link, useLocation, Outlet, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  LayoutDashboard,
  Landmark,
  BarChart3,
  BookOpen,
  Settings,
  LogOut,
  Cpu,
  ExternalLink,
  ChevronRight,
  Filter,
  CheckCircle2,
  AlertCircle,
  PanelLeftClose,
  PanelLeftOpen,
  MapPin,
  PhoneCall,
  History
} from 'lucide-react';
import { useAdminAuth } from '../contexts/AdminAuthContext';
import { AdminApi, HealthStatus, Department } from '../services/adminApi';
import { useToast } from '../contexts/ToastContext';

export const AdminLayout: React.FC = () => {
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const { officer, logout, activeDepartmentFilter, setActiveDepartmentFilter } = useAdminAuth();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);

  // Roll in / roll out sidebar toggle state with localStorage persistence
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('civicsense_admin_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('civicsense_admin_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    AdminApi.getHealth()
      .then(setHealth)
      .catch(() => setHealth(null));

    AdminApi.getDepartments()
      .then(setDepartments)
      .catch(() => setDepartments([]));
  }, []);

  const navItems = [
    { label: 'Triage Console', path: '/', icon: LayoutDashboard },
    { label: 'Jurisdictions', path: '/jurisdictions', icon: MapPin },
    { label: 'Emergency Hotlines', path: '/emergency', icon: PhoneCall },
    { label: 'Departments', path: '/departments', icon: Landmark },
    { label: 'Civic Analytics', path: '/analytics', icon: BarChart3 },
    { label: 'Statutory Rules', path: '/rules', icon: BookOpen },
    { label: 'Reporting History', path: '/history', icon: History },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <div className="h-screen flex bg-slate-950 text-slate-100 font-sans overflow-hidden">
      {/* Sidebar Navigation - Fixed & Pinned to Viewport with Smooth Roll In / Roll Out */}
      <aside
        className={`${
          isCollapsed ? 'w-20' : 'w-64'
        } bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 h-screen sticky top-0 overflow-hidden select-none z-20 transition-all duration-300 ease-in-out`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-slate-800 bg-slate-950/40 transition-all ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-tr from-sky-500 via-indigo-500 to-amber-500 flex items-center justify-center text-slate-950 font-black text-sm shadow-md shadow-sky-500/20">
              CS
            </div>
            {!isCollapsed && (
              <div className="transition-opacity duration-200">
                <div className="flex items-center space-x-1.5">
                  <span className="font-bold text-white text-sm tracking-tight">CivicSense</span>
                  <span className="text-[10px] font-extrabold px-1.5 py-0.2 bg-amber-500/20 text-amber-300 rounded border border-amber-500/30">
                    ADMIN
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 font-medium">Platform Operations Console</p>
              </div>
            )}
          </div>

          {/* Roll In Button inside Sidebar (when expanded) */}
          {!isCollapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              title="Collapse sidebar (Roll in)"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Roll Out Toggle when Collapsed */}
        {isCollapsed && (
          <div className="pt-2 px-2 flex justify-center border-b border-slate-800/60 pb-2">
            <button
              type="button"
              onClick={toggleSidebar}
              title="Expand sidebar (Roll out)"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Officer Profile Card in Sidebar */}
        {!isCollapsed ? (
          <div className="p-3 mx-3 my-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider font-bold text-amber-400">Platform Admin</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <p className="text-xs font-bold text-white truncate">{officer?.name || 'Administrator'}</p>
            <p className="text-[11px] text-slate-400 truncate">{officer?.department_name || 'CivicSense Operations & Governance'}</p>
          </div>
        ) : (
          <div
            title={`Admin: ${officer?.name || 'Admin'} (${officer?.department_name || 'All Authorities'})`}
            className="my-3 flex justify-center"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center relative">
              <span className="text-[10px] font-bold text-amber-400">
                {officer?.name ? officer.name.charAt(0).toUpperCase() : 'A'}
              </span>
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500" />
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 px-2.5 space-y-1.5 overflow-y-auto overflow-x-hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                title={isCollapsed ? item.label : undefined}
                className={`flex items-center rounded-xl transition ${
                  isCollapsed ? 'justify-center p-3' : 'justify-between px-3.5 py-2.5'
                } ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30'
                    : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
                }`}
              >
                <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'space-x-3'}`}>
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  {!isCollapsed && (
                    <span className="text-xs font-semibold whitespace-nowrap">{item.label}</span>
                  )}
                </div>
                {!isCollapsed && isActive && (
                  <ChevronRight className="w-3.5 h-3.5 text-white/70 shrink-0" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* External Portals Referrals */}
        {!isCollapsed ? (
          <div className="px-3 mb-2 space-y-1.5">
            <div className="p-2 rounded-lg bg-slate-950/40 border border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
              <span className="truncate">Officer Console</span>
              <a
                href="http://localhost:5173/officer/login"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-400 hover:text-sky-300 flex items-center space-x-1 shrink-0 ml-2 font-medium"
              >
                <span>5173/officer</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="p-2 rounded-lg bg-slate-950/40 border border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
              <span className="truncate">Citizen Portal</span>
              <a
                href="http://localhost:5173"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-slate-200 flex items-center space-x-1 shrink-0 ml-2"
              >
                <span>5173</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ) : (
          <div className="mb-2 flex flex-col items-center space-y-1">
            <a
              href="http://localhost:5173/officer/login"
              target="_blank"
              rel="noopener noreferrer"
              title="Open Officer Console (Port 5173/officer)"
              className="p-2 rounded-lg text-slate-500 hover:text-sky-400 hover:bg-slate-800 transition"
            >
              <ExternalLink className="w-4 h-4 text-sky-400" />
            </a>
            <a
              href="http://localhost:5173"
              target="_blank"
              rel="noopener noreferrer"
              title="Open Citizen Portal (Port 5173)"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )}

        {/* System Health Footer */}
        <div
          className={`border-t border-slate-800 bg-slate-950/60 transition-all ${
            isCollapsed ? 'p-3 flex flex-col items-center justify-center space-y-2' : 'p-3.5 space-y-2 text-xs'
          }`}
        >
          {!isCollapsed ? (
            <>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400 flex items-center space-x-1.5">
                  <Cpu className="w-3.5 h-3.5 text-slate-400" />
                  <span>Backend Core</span>
                </span>
                <span
                  className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    health?.status === 'healthy'
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {health?.status === 'healthy' ? 'Online' : 'Connecting'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  logout();
                  toast.info('Signed out of authority session', { title: 'Session Ended' });
                  navigate('/login');
                }}
                className="w-full flex items-center justify-center space-x-2 py-1.5 text-[11px] font-semibold rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out Session</span>
              </button>
            </>
          ) : (
            <>
              <div
                title={`Backend: ${health?.status === 'healthy' ? 'Online (Port 8000)' : 'Connecting'}`}
                className="cursor-pointer"
              >
                <Cpu
                  className={`w-4 h-4 ${
                    health?.status === 'healthy' ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  toast.info('Signed out of authority session', { title: 'Session Ended' });
                  navigate('/login');
                }}
                title="Sign Out Session"
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Header Bar - Spacious, Full Width, Breathable Typography */}
        <header className="h-16 bg-slate-900 border-b border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between shrink-0 z-10 w-full">
          {/* Left: Sidebar Toggle & Authority Scope Selector */}
          <div className="flex items-center space-x-3 min-w-0">

            <div className="flex items-center space-x-2">
              <div className="hidden md:flex items-center space-x-1.5 text-[11px] text-slate-400">
                <Filter className="w-3 h-3 text-slate-500" />
                <span>Scope:</span>
              </div>
              <select
                value={activeDepartmentFilter}
                onChange={(e) => setActiveDepartmentFilter(e.target.value)}
                className="bg-slate-950 border border-slate-700/80 text-[11px] text-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-sky-500 max-w-[220px] sm:max-w-xs truncate"
              >
                <option value="all">All Statutory Authorities (National Triage)</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.id.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Center: Engine Connectivity Status (Wide Screen) */}
          <div className="hidden lg:flex items-center space-x-2 px-3 py-1 bg-slate-950/60 rounded-full border border-slate-800 text-[11px] text-slate-400 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Connected to Civic Engine v1.0</span>
            <span className="text-slate-600">•</span>
            <span className="text-[10px] text-slate-500">Scale-to-Zero Serverless</span>
          </div>

          {/* Right Header Status & Officer Credentials */}
          <div className="flex items-center space-x-3 sm:space-x-4 shrink-0">
            <div className="text-right">
              <p className="text-xs font-bold text-white truncate max-w-[150px] leading-tight">
                {officer?.name}
              </p>
              <p className="text-[10px] text-sky-400 uppercase font-mono">{officer?.role}</p>
            </div>

            <div className="h-4 w-px bg-slate-800" />

            <button
              type="button"
              onClick={() => {
                logout();
                toast.info('Signed out of authority session', { title: 'Session Ended' });
                navigate('/login');
              }}
              title="Sign Out Session"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Content Body - Scrollable content area */}
        <main className="flex-1 p-6 overflow-y-auto bg-slate-950 scroll-smooth">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
