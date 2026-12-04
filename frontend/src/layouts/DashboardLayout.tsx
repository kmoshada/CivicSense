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
  User as UserIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  Search,
  PhoneCall,
  HelpCircle,
  Sparkles
} from 'lucide-react';
import { CivicApi, HealthStatus } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

export const DashboardLayout: React.FC = () => {
  const toast = useToast();
  const location = useLocation();
  const { user, signOut } = useAuth();
  const [health, setHealth] = useState<HealthStatus | null>(null);

  // Roll in / roll out sidebar toggle state with localStorage persistence
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('civicsense_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('civicsense_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    CivicApi.getHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  const navItems = [
    { label: 'Overview', path: '/app', icon: LayoutDashboard },
    { label: 'Report Incident', path: '/report', icon: AlertTriangle, highlight: true },
    { label: 'My Reports', path: '/my-reports', icon: FolderOpen },
    { label: 'Departments', path: '/app/departments', icon: Landmark },
    { label: 'Civic Analytics', path: '/app/analytics', icon: BarChart3 },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  const resourceItems = [
    { label: 'Track Report', path: '/app/track', icon: Search },
    { label: 'How It Works', path: '/app/how-it-works', icon: Sparkles },
    { label: 'Statutory Rules', path: '/app/jurisdictions', icon: Scale },
    { label: 'Emergency Hotlines', path: '/app/emergency', icon: PhoneCall },
    { label: 'FAQ & Citizen Rights', path: '/app/faq', icon: HelpCircle },
  ];

  const getBreadcrumbTitle = (pathname: string) => {
    const clean = pathname.replace(/^\/app\/?/, '').replace(/^\//, '');
    const titleMap: Record<string, string> = {
      '': 'Overview',
      'app': 'Overview',
      'report': 'Report Incident',
      'my-reports': 'My Reports',
      'settings': 'Settings',
      'departments': 'Departments Directory',
      'analytics': 'Civic Analytics',
      'track': 'Track Incident Report',
      'how-it-works': 'How It Works',
      'jurisdictions': 'Statutory Rules',
      'emergency': 'Emergency Hotlines',
      'faq': 'FAQ & Citizen Rights',
    };
    return titleMap[clean] || clean.replace(/-/g, ' ');
  };

  return (
    <div className="h-screen flex bg-slate-50 text-slate-900 overflow-hidden">
      {/* Sidebar Navigation - Fixed & Pinned to Viewport with Smooth Roll In / Roll Out */}
      <aside
        className={`${
          isCollapsed ? 'w-20' : 'w-64'
        } bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800 h-screen sticky top-0 overflow-hidden select-none z-20 transition-all duration-300 ease-in-out`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-slate-800 transition-all ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          <Link to="/" className="flex items-center space-x-3 overflow-hidden">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-tr from-brand-500 to-teal-400 flex items-center justify-center text-white font-extrabold text-sm shadow-sm">
              CS
            </div>
            {!isCollapsed && (
              <div className="transition-opacity duration-200">
                <div className="flex items-center space-x-1.5">
                  <span className="font-bold text-white text-sm tracking-tight">CivicSense</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.2 bg-teal-500/20 text-teal-300 rounded border border-teal-500/30">
                    LK
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">Citizen Portal</p>
              </div>
            )}
          </Link>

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

        {/* Navigation Links */}
        <nav className="flex-1 px-2.5 py-4 space-y-1.5 overflow-y-auto overflow-x-hidden">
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
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/30'
                    : item.highlight
                    ? 'bg-brand-950/60 text-brand-300 hover:bg-brand-900/60 border border-brand-800/40'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'space-x-3'}`}>
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : item.highlight ? 'text-brand-400' : 'text-slate-400'
                    }`}
                  />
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

          {/* Statutory Resources Section */}
          <div className="pt-3 mt-2 border-t border-slate-800/80">
            {!isCollapsed && (
              <p className="px-3 text-[10px] font-bold tracking-wider text-slate-500 uppercase mb-2">
                Statutory & Help
              </p>
            )}
            <div className="space-y-1">
              {resourceItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    title={isCollapsed ? item.label : undefined}
                    className={`flex items-center rounded-xl transition ${
                      isCollapsed ? 'justify-center p-3' : 'justify-between px-3.5 py-2'
                    } ${
                      isActive
                        ? 'bg-slate-800 text-teal-300 font-bold'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'space-x-3'}`}>
                      <Icon className="w-4 h-4 shrink-0 text-slate-400" />
                      {!isCollapsed && (
                        <span className="text-[11px] font-medium whitespace-nowrap">{item.label}</span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        {/* System Health Status Footer */}
        <div
          className={`border-t border-slate-800 bg-slate-950/40 transition-all ${
            isCollapsed ? 'p-3 flex flex-col items-center justify-center space-y-2' : 'p-3.5 space-y-2 text-xs'
          }`}
        >
          {!isCollapsed ? (
            <>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400 flex items-center space-x-1.5">
                  <Cpu className="w-3.5 h-3.5 text-slate-400" />
                  <span>Backend Engine</span>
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

              <div className="text-[10px] text-slate-500 flex justify-between">
                <span>Gemini Vision</span>
                <span className={health?.gemini_configured ? 'text-emerald-400 font-medium' : 'text-slate-400'}>
                  {health?.gemini_configured ? 'Active' : 'Unconfigured'}
                </span>
              </div>
            </>
          ) : (
            <div
              title={`Backend Engine: ${health?.status === 'healthy' ? 'Online' : 'Connecting'} | Gemini Vision: ${
                health?.gemini_configured ? 'Active' : 'Unconfigured'
              }`}
              className="flex flex-col items-center justify-center p-1 cursor-pointer"
            >
              <div className="relative">
                <Cpu className="w-4 h-4 text-slate-400" />
                <span
                  className={`absolute -top-1 -right-1 w-2 h-2 rounded-full ${
                    health?.status === 'healthy' ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                  }`}
                />
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Header - Spacious, Full Width, Breathable Typography */}
        <header className="h-16 bg-white border-b border-slate-200/90 flex items-center justify-between px-4 sm:px-6 lg:px-8 shrink-0 shadow-xs z-10 w-full">
          {/* Left: Sidebar Roll In / Out Toggle & Breadcrumb */}
          <div className="flex items-center space-x-3 min-w-0">
            <div className="flex items-center space-x-1.5 text-[11px] text-slate-400 truncate">
              <Link to="/app" className="hover:text-slate-900 transition font-medium text-slate-500">
                CivicSense
              </Link>
              <span>/</span>
              <span className="text-slate-800 font-semibold capitalize truncate">
                {getBreadcrumbTitle(location.pathname)}
              </span>
            </div>
          </div>

          {/* Center: Jurisdiction Scope Indicator (Distributed across full width) */}
          <div className="hidden lg:flex items-center space-x-2 px-3 py-1 bg-slate-100/80 rounded-full border border-slate-200/60 text-[11px] font-medium text-slate-600 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
            <span>Colombo District Statutory Jurisdiction</span>
            <span className="text-slate-300">•</span>
            <span className="text-[10px] text-slate-500">Western Province</span>
          </div>

          {/* Right: Quick Action, User Profile, and Sign Out Controls */}
          <div className="flex items-center space-x-2.5 sm:space-x-3 shrink-0">
            <Link to="/report">
              <button className="bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg shadow-xs transition flex items-center space-x-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Quick Report</span>
              </button>
            </Link>

            <div className="h-4 w-px bg-slate-200" />

            {user ? (
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="hidden md:flex flex-col text-right">
                  <span className="text-xs font-semibold text-slate-800 max-w-[140px] truncate leading-tight">
                    {user.displayName || user.email?.split('@')[0]}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">Citizen Reporter</span>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    toast.info('Signed out of citizen account', { title: 'Signed Out' });
                  }}
                  className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-medium text-slate-700 transition"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5 text-slate-500" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                state={{ from: location.pathname }}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 transition"
              >
                <LogIn className="w-3.5 h-3.5 text-sky-600" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </header>

        {/* Content Viewport - Only this container scrolls */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 scroll-smooth">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
