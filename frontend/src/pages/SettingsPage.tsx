import React, { useEffect, useState } from 'react';
import { Cpu, ShieldCheck, CheckCircle2, User, RefreshCw, AlertCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { CivicApi, HealthStatus } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchHealth = () => {
    setLoading(true);
    CivicApi.getHealth()
      .then(setHealth)
      .catch((err) => {
        console.error(err);
        setHealth(null);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Account &amp; System Health
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Review your citizen profile, backend service connectivity, and AI vision status.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchHealth} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Check Status</span>
        </Button>
      </div>

      {/* Citizen Account Card */}
      {user && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <div>
                <CardTitle>Citizen Account</CardTitle>
                <CardDescription>Signed-in Firebase account used to verify your reports</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
              <span className="text-xs text-slate-500 block">Display Name</span>
              <span className="font-bold text-slate-900">{user.displayName || 'Not set'}</span>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
              <span className="text-xs text-slate-500 block">Email Address</span>
              <span className="font-semibold text-slate-900 break-all">{user.email || 'N/A'}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Backend Health */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <CardTitle>CivicSense Backend Connectivity</CardTitle>
              <CardDescription>Live telemetry from the statutory routing API service</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {loading ? (
            <p className="text-slate-500">Checking backend health endpoint...</p>
          ) : health ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-950">
                <span className="font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Service Status</span>
                </span>
                <span className="font-bold uppercase tracking-wider text-xs px-2.5 py-1 rounded-full bg-white text-emerald-700 border border-emerald-200">
                  {health.status}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-xs text-slate-500 block">Version</span>
                  <span className="font-bold text-slate-900 mt-0.5 block">{health.version}</span>
                </div>
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-xs text-slate-500 block">Environment</span>
                  <span className="font-bold text-slate-900 capitalize mt-0.5 block">{health.environment}</span>
                </div>
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-xs text-slate-500 block">Authorities</span>
                  <span className="font-bold text-slate-900 font-mono mt-0.5 block">{health.departments_count}</span>
                </div>
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-xs text-slate-500 block">Ledger Reports</span>
                  <span className="font-bold text-slate-900 font-mono mt-0.5 block">{health.incidents_count}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-rose-50 rounded-xl border border-rose-200 text-rose-900 flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Backend Unreachable</p>
                <p className="text-xs text-rose-700 mt-0.5">
                  Ensure the FastAPI service is running and reachable from this browser.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Gemini Vision Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <CardTitle>Google Gemini Photo Analysis</CardTitle>
              <CardDescription>Visual evidence assistance configuration</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-sm leading-relaxed text-slate-600">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-800">AI Vision Status</span>
            <span
              className={`px-3 py-1 rounded-full font-bold text-xs ${
                health?.gemini_configured
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {health?.gemini_configured ? 'Active (Live Cloud Vision)' : 'Not Configured (Standard Rule Mode)'}
            </span>
          </div>

          <p className="text-xs sm:text-sm">
            CivicSense uses Google Gemini Vision when configured in the backend environment. When unavailable, statutory jurisdiction routing continues deterministically using verified department rules.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
