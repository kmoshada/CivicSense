import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Settings,
  User,
  Shield,
  Server,
  LogOut,
  CheckCircle2,
  Cpu,
  KeyRound,
  ExternalLink
} from 'lucide-react';
import { useAdminAuth } from '../contexts/AdminAuthContext';
import { AdminApi, HealthStatus } from '../services/adminApi';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useToast } from '../contexts/ToastContext';

export const AdminSettingsPage: React.FC = () => {
  const toast = useToast();
  const { officer, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    AdminApi.getHealth().then(setHealth).catch(() => null);
  }, []);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">System Settings & Officer Profile</h1>
        <p className="text-xs text-slate-500 mt-1">
          Review authenticated officer session parameters, statutory permissions, and backend serverless diagnostics.
        </p>
      </div>

      {/* Officer Profile Details */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <User className="w-4 h-4 text-sky-600" />
            <CardTitle>Authenticated Officer Credentials</CardTitle>
          </div>
          <CardDescription>Details associated with current administrative triage token</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500">Officer Name</span>
              <p className="text-sm font-bold text-slate-900">{officer?.name}</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500">Officer Email</span>
              <p className="text-sm font-bold text-slate-900 font-mono">{officer?.email}</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500">Statutory Role</span>
              <p className="text-sm font-bold text-sky-600 uppercase font-mono">{officer?.role}</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500">Assigned Department</span>
              <p className="text-sm font-bold text-slate-900">
                {officer?.department_name || 'All Sri Lanka Authorities (Super Admin)'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Backend Infrastructure Diagnostics */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Server className="w-4 h-4 text-amber-500" />
            <CardTitle>Backend Engine Architecture</CardTitle>
          </div>
          <CardDescription>Serverless and runtime environment configuration</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <p className="font-semibold text-slate-900">FastAPI Gateway</p>
              <p className="text-slate-500 text-[11px]">Primary statutory routing and image analysis service</p>
            </div>
            <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[11px] font-bold">
              {health?.status === 'healthy' ? 'Online (200 OK)' : 'Connecting'}
            </span>
          </div>

          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <p className="font-semibold text-slate-900">Runtime Environment</p>
              <p className="text-slate-500 text-[11px]">Google Cloud Run stateless serverless profile</p>
            </div>
            <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-200 font-mono text-[11px]">
              {health?.environment || 'development'}
            </span>
          </div>

          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <p className="font-semibold text-slate-900">Gemini Multimodal AI Vision</p>
              <p className="text-slate-500 text-[11px]">Visual damage inspection and statutory boundary triage</p>
            </div>
            <span className="px-2.5 py-1 rounded bg-sky-50 text-sky-700 border border-sky-200 font-mono text-[11px]">
              {health ? (health.gemini_configured ? 'Active' : 'Not configured') : 'Unknown'}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Session Controls */}
      <Card>
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-900">Terminate Administrative Session</p>
            <p className="text-[11px] text-slate-500">Clear stored session token and return to Authority Sign In screen</p>
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              logout();
              toast.info('Signed out of authority triage console', { title: 'Session Ended' });
              navigate('/login');
            }}
          >
            <LogOut className="w-3.5 h-3.5 mr-1.5" />
            <span>Sign Out</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
