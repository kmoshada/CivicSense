import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Landmark,
  BarChart3,
  BookOpen,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import { useOfficerAuth } from '../contexts/OfficerAuthContext';
import { useToast } from '../contexts/ToastContext';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { PageTransition } from '../components/PageTransition';

export const OfficerLayout: React.FC = () => {
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const { officer, logout } = useOfficerAuth();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('civicsense_officer_sidebar_collapsed') === 'true';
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
        localStorage.setItem('civicsense_officer_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const navItems = [
    { label: 'Triage Queue', path: '/officer/dashboard', icon: LayoutDashboard },
    { label: 'Departments', path: '/officer/departments', icon: Landmark },
    { label: 'Civic Analytics', path: '/officer/analytics', icon: BarChart3 },
    { label: 'Statutory Rules', path: '/officer/rules', icon: BookOpen },
    { label: 'Officer Profile', path: '/officer/settings', icon: Settings },
  ];

  const pageTitle = () => {
    const slug = location.pathname.replace('/officer/', '');
    const map: Record<string, string> = {
      dashboard: 'Triage Queue',
      departments: 'Department Directory',
      analytics: 'Civic Analytics',
      rules: 'Statutory Rules',
      settings: 'Officer Profile',
    };
    return map[slug] || 'Dashboard';
  };

  const handleLogout = () => {
    logout();
    toast.info('Officer session ended.', { title: 'Signed Out' });
    navigate('/officer/login', { replace: true });
  };

  const renderSidebar = (collapsed: boolean, isMobile = false) => (
    <>
      {/* Brand Header */}
      <div
        className={`h-16 flex items-center border-b border-slate-200/80 bg-white shrink-0 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <Link to="/officer/dashboard" className="flex items-center gap-2.5 overflow-hidden">
          {collapsed ? (
            <img
              src="/logo-mark.png"
              alt="CivicSense Officer Console"
              className="w-9 h-9 shrink-0 object-contain select-none"
            />
          ) : (
            <div className="flex flex-col">
              <img
                src="/logo.png"
                alt="CivicSense"
                className="h-7 w-auto object-contain object-left select-none"
              />
              <span className="text-[10px] uppercase font-bold tracking-wider text-brand-700 pl-0.5 mt-0.5">
                Officer Console
              </span>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close officer navigation"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              title="Collapse sidebar"
              aria-label="Collapse officer sidebar"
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
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            title="Expand sidebar"
            aria-label="Expand officer sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Officer Identity Card */}
      {!collapsed && officer && (
        <div className="p-3.5 mx-3 mt-3 rounded-xl bg-brand-50/60 border border-brand-200/70 space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="text-xs font-bold text-slate-900 truncate">{officer.name}</span>
          </div>
          <p className="text-xs text-brand-800 font-medium truncate">
            {officer.department_name || 'Cross-Agency Triage'}
          </p>
          <div className="flex items-center justify-between pt-1">
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-white text-slate-700 border border-slate-200 font-mono uppercase font-semibold">
              {officer.role}
            </span>
            <span className="text-[10px] text-slate-500 font-mono font-semibold">
              {officer.department_id ? officer.department_id.toUpperCase() : 'NATIONAL'}
            </span>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center ${
                collapsed ? 'justify-center p-3' : 'gap-3 px-3.5 py-2.5'
              } rounded-xl text-[13px] font-semibold transition-all group ${
                active
                  ? 'bg-brand-700 text-white shadow-sm shadow-brand-900/15'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
              title={collapsed ? item.label : undefined}
            >
              <Icon
                className={`w-[18px] h-[18px] shrink-0 ${
                  active ? 'text-white' : 'text-slate-400 group-hover:text-slate-700'
                }`}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer Actions */}
      <div className="p-3 border-t border-slate-200/80 space-y-1 bg-white shrink-0">
        <Link
          to="/home"
          className={`flex items-center ${
            collapsed ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2.5'
          } rounded-xl text-[13px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors`}
          title={collapsed ? 'Citizen Portal' : undefined}
        >
          <ExternalLink className="w-4 h-4 shrink-0 text-slate-400" />
          {!collapsed && <span className="truncate">Citizen Portal</span>}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className={`w-full flex items-center ${
            collapsed ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2.5'
          } rounded-xl text-[13px] font-semibold text-rose-600 hover:bg-rose-50 transition-colors`}
          title={collapsed ? 'Sign Out' : undefined}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="truncate">Sign Out</span>}
        </button>
      </div>
    </>
  );

  return (
    <div className="h-screen flex bg-[#f8fafc] text-slate-900 font-sans overflow-hidden">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex ${
          isCollapsed ? 'w-20' : 'w-64'
        } bg-white border-r border-slate-200/80 flex-col shrink-0 h-screen sticky top-0 overflow-hidden select-none z-20 transition-all duration-300 ease-in-out`}
      >
        {renderSidebar(isCollapsed, false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-civic-lg z-10 animate-fade-in">
            {renderSidebar(false, true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <header className="h-16 border-b border-slate-200/80 bg-white/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Open officer navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">Officer Console</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="text-slate-900 font-bold truncate">{pageTitle()}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="hidden sm:inline">Statutory Mandate Active</span>
              <span className="sm:hidden">Active</span>
            </div>
          </div>
        </header>

        <main ref={mainRef} className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 scroll-smooth">
          <PageTransition scrollContainerRef={mainRef}>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
};
