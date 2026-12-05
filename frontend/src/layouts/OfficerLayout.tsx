import React, { useState, useEffect } from 'react';
import { Link, useLocation, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Landmark,
  BarChart3,
  BookOpen,
  Settings,
  LogOut,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink,
} from 'lucide-react';
import { useOfficerAuth } from '../contexts/OfficerAuthContext';
import { useToast } from '../contexts/ToastContext';

export const OfficerLayout: React.FC = () => {
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const { officer, logout } = useOfficerAuth();

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('civicsense_officer_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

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
    { label: 'Department Directory', path: '/officer/departments', icon: Landmark },
    { label: 'Civic Analytics', path: '/officer/analytics', icon: BarChart3 },
    { label: 'Statutory Rules', path: '/officer/rules', icon: BookOpen },
    { label: 'Officer Profile', path: '/officer/settings', icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    toast.info('Officer session ended.', { title: 'Signed Out' });
    navigate('/officer/login', { replace: true });
  };

  return (
    <div className="h-screen flex bg-slate-50 text-slate-800 font-sans overflow-hidden">
      {/* Officer Sidebar */}
      <aside
        className={`${
          isCollapsed ? 'w-20' : 'w-64'
        } bg-white border-r border-slate-200 flex flex-col shrink-0 h-screen sticky top-0 overflow-hidden select-none z-20 transition-all duration-300 ease-in-out`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-slate-200 bg-white transition-all ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          {!isCollapsed ? (
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-sky-600 flex items-center justify-center text-white shadow-sm">
                <ShieldCheck className="w-5 h-5 font-black" />
              </div>
              <div>
                <span className="font-bold text-sm tracking-tight text-slate-900 block leading-none">
                  CivicSense
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-sky-600">
                  Officer RBAC
                </span>
              </div>
            </div>
          ) : (
            <div className="w-9 h-9 rounded-xl bg-sky-600 flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="w-5 h-5 font-black" />
            </div>
          )}

          <button
            onClick={toggleSidebar}
            className={`p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors ${
              isCollapsed ? 'mt-0' : ''
            }`}
            title={isCollapsed ? 'Expand Officer Sidebar' : 'Collapse Officer Sidebar'}
            aria-label="Toggle officer sidebar collapse"
          >
            {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Officer Active Badge */}
        {!isCollapsed && officer && (
          <div className="px-4 py-3 mx-3 my-2 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-slate-900 truncate">{officer.name}</span>
            </div>
            <p className="text-[11px] text-sky-700 font-medium truncate">
              {officer.department_name || 'Cross-Agency Triage'}
            </p>
            <div className="flex items-center justify-between pt-1">
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-mono uppercase font-semibold">
                {officer.role}
              </span>
              <span className="text-[9px] text-slate-500 font-mono">
                {officer.department_id ? `Scope: ${officer.department_id.toUpperCase()}` : 'National'}
              </span>
            </div>
          </div>
        )}

        {/* Navigation items */}
        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center ${
                  isCollapsed ? 'justify-center px-0' : 'justify-start px-3'
                } py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                  active
                    ? 'bg-sky-50 text-sky-700 font-bold border border-sky-100 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-sky-600' : 'text-slate-400 group-hover:text-slate-700'}`} />
                {!isCollapsed && <span className="ml-3 truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Footer actions */}
        <div className="p-3 border-t border-slate-200 space-y-1 bg-white">
          <a
            href="/"
            className={`flex items-center ${
              isCollapsed ? 'justify-center px-0' : 'justify-start px-3'
            } py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition`}
            title={isCollapsed ? 'Citizen Portal' : undefined}
          >
            <ExternalLink className="w-4 h-4 shrink-0 text-slate-400" />
            {!isCollapsed && <span className="ml-3 truncate">Citizen Portal</span>}
          </a>

          <button
            onClick={handleLogout}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-0' : 'justify-start px-3'
            } py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition`}
            title={isCollapsed ? 'Sign Out' : undefined}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span className="ml-3 truncate">Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header */}
        <header className="h-16 border-b border-slate-200 bg-white px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-400">CivicSense</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-600 font-medium">Public Authority Officer Console</span>
            <span className="text-slate-300">/</span>
            <span className="text-sky-600 font-bold capitalize">
              {location.pathname.replace('/officer/', '').replace('-', ' ') || 'Dashboard'}
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-mono font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span>Statutory Mandate Active</span>
            </div>
          </div>
        </header>

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-50">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
