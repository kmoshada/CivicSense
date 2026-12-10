import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  AlertTriangle,
  FolderOpen,
  Landmark,
  BarChart3,
  Settings,
  ChevronRight,
  LogIn,
  LogOut,
  Cpu,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  Search,
  PhoneCall,
  HelpCircle,
  Sparkles,
  Menu,
  X,
  PlusCircle,
} from 'lucide-react';
import { CivicApi, HealthStatus } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { PageTransition } from '../components/PageTransition';

export const DashboardLayout: React.FC = () => {
  const { toast } = useToast();
  const location = useLocation();
  const { user, signOut } = useAuth();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('civicsense_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname]);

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
    { label: 'Report Incident', path: '/report', icon: PlusCircle, highlight: true },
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
    { label: 'FAQ & Rights', path: '/app/faq', icon: HelpCircle },
  ];

  const getBreadcrumbTitle = (pathname: string) => {
    const clean = pathname.replace(/^\/app\/?/, '').replace(/^\//, '');
    const titleMap: Record<string, string> = {
      '': 'Overview',
      app: 'Overview',
      report: 'Report Incident',
      'my-reports': 'My Reports',
      settings: 'Settings',
      departments: 'Departments Directory',
      analytics: 'Civic Analytics',
      track: 'Track Report',
      'how-it-works': 'How It Works',
      jurisdictions: 'Statutory Rules',
      emergency: 'Emergency Hotlines',
      faq: 'FAQ & Citizen Rights',
    };
    return titleMap[clean] || clean.replace(/-/g, ' ');
  };

  const renderSidebarContent = (collapsed: boolean, isMobile = false) => (
    <>
      {/* Brand Header */}
      <div
        className={`h-16 flex items-center border-b border-slate-200/80 shrink-0 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <Link to="/home" className="flex items-center gap-2.5 overflow-hidden">
          {collapsed ? (
            <img
              src="/logo-mark.png"
              alt="CivicSense"
              className="w-9 h-9 shrink-0 object-contain select-none"
            />
          ) : (
            <div className="flex flex-col">
              <img
                src="/logo.png"
                alt="CivicSense"
                className="h-8 w-auto object-contain object-left select-none"
              />
              <span className="text-[10px] font-semibold text-slate-500 pl-0.5 mt-0.5">
                Citizen Workspace
              </span>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              title="Collapse sidebar"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {!isMobile && collapsed && (
        <div className="py-2.5 px-2 flex justify-center border-b border-slate-100">
          <button
            type="button"
            onClick={toggleSidebar}
            title="Expand sidebar"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto overflow-x-hidden">
        {!collapsed && (
          <p className="px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase mb-2">
            Workspace
          </p>
        )}
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              title={collapsed ? item.label : undefined}
              className={`flex items-center rounded-xl transition-all ${
                collapsed ? 'justify-center p-3' : 'justify-between px-3.5 py-2.5'
              } ${
                isActive
                  ? 'bg-brand-700 text-white shadow-sm shadow-brand-900/15'
                  : item.highlight
                  ? 'bg-brand-50 text-brand-800 hover:bg-brand-100/90 border border-brand-200/80'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-white' : item.highlight ? 'text-brand-700' : 'text-slate-400'
                  }`}
                />
                {!collapsed && (
                  <span className="text-[13px] font-semibold whitespace-nowrap">{item.label}</span>
                )}
              </div>
              {!collapsed && isActive && (
                <ChevronRight className="w-4 h-4 text-white/80 shrink-0" />
              )}
            </Link>
          );
        })}

        {/* Resources Section */}
        <div className="pt-4 mt-4 border-t border-slate-200/80">
          {!collapsed && (
            <p className="px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase mb-2">
              Help &amp; Statutory Guides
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
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center rounded-xl transition-colors ${
                    collapsed ? 'justify-center p-3' : 'gap-3 px-3.5 py-2'
                  } ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 font-semibold border border-teal-200/70'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-teal-700' : 'text-slate-400'
                    }`}
                  />
                  {!collapsed && (
                    <span className="text-[13px] font-medium whitespace-nowrap">{item.label}</span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* System Status Footer */}
      <div
        className={`border-t border-slate-200/80 bg-slate-50/80 shrink-0 ${
          collapsed ? 'p-3 flex justify-center' : 'p-4 space-y-2'
        }`}
      >
        {!collapsed ? (
          <>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                <Cpu className="w-3.5 h-3.5 text-slate-400" />
                <span>Service Status</span>
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  health?.status === 'healthy'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    health?.status === 'healthy' ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
                {health?.status === 'healthy' ? 'Online' : 'Connecting'}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 flex justify-between">
              <span>AI Photo Analysis</span>
              <span className={health?.gemini_configured ? 'text-teal-700 font-semibold' : 'text-slate-400'}>
                {health?.gemini_configured ? 'Ready' : 'Standard Mode'}
              </span>
            </div>
          </>
        ) : (
          <div
            title={`Service: ${health?.status === 'healthy' ? 'Online' : 'Connecting'} | AI Vision: ${
              health?.gemini_configured ? 'Ready' : 'Standard Mode'
            }`}
            className="relative p-1.5"
          >
            <Cpu className="w-4 h-4 text-slate-500" />
            <span
              className={`absolute top-1 right-1 w-2 h-2 rounded-full ${
                health?.status === 'healthy' ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="h-screen flex bg-[#f8fafc] text-slate-900 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex ${
          isCollapsed ? 'w-20' : 'w-64'
        } bg-white text-slate-700 flex-col shrink-0 border-r border-slate-200/80 h-screen sticky top-0 overflow-hidden select-none z-20 transition-all duration-300 ease-in-out`}
      >
        {renderSidebarContent(isCollapsed, false)}
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-civic-lg z-10 animate-fade-in">
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between px-4 sm:px-6 lg:px-8 shrink-0 z-10 w-full gap-3">
          {/* Left: Mobile Menu Toggle & Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <Link to="/app" className="text-slate-500 hover:text-slate-900 font-medium transition-colors hidden sm:inline">
                CivicSense
              </Link>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="text-slate-900 font-bold capitalize truncate">
                {getBreadcrumbTitle(location.pathname)}
              </span>
            </nav>
          </div>

          {/* Right: Quick Action, Theme & Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggle />

            {location.pathname !== '/report' && (
              <Link to="/report">
                <button
                  type="button"
                  className="bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xs transition-all flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>New Report</span>
                </button>
              </Link>
            )}

            <div className="h-5 w-px bg-slate-200 hidden sm:block" />

            {user ? (
              <div className="flex items-center gap-2.5">
                <Link to="/settings" className="hidden md:flex flex-col text-right hover:opacity-80 transition-opacity">
                  <span className="text-xs font-bold text-slate-800 max-w-[150px] truncate leading-tight">
                    {user.displayName || user.email?.split('@')[0]}
                  </span>
                  <span className="text-[11px] text-slate-500">Citizen Account</span>
                </Link>

                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    toast.info('Signed out of citizen account', { title: 'Signed Out' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 hover:text-rose-700 text-xs font-semibold text-slate-700 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                state={{ from: location.pathname }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5 text-brand-700" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </header>

        {/* Scrollable Content Viewport */}
        <main ref={mainRef} className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 scroll-smooth">
          <PageTransition scrollContainerRef={mainRef}>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
};
