import React, { useEffect, useState } from 'react';
import { Settings, Cpu, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { CivicApi, HealthStatus } from '../services/api';

export const SettingsPage: React.FC = () => {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    CivicApi.getHealth()
      .then(setHealth)
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Settings & Health</h1>
        <p className="text-xs text-slate-500">
          Verify backend connectivity, statutory knowledge base configuration, and AI vision services.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Cpu className="w-5 h-5 text-brand-600" />
            <CardTitle>FastAPI Backend Connectivity</CardTitle>
          </div>
          <CardDescription>Live telemetry from the CivicSense Python backend service</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          {loading ? (
            <p className="text-slate-400">Pinging backend health endpoint...</p>
          ) : health ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-950">
                <span className="font-semibold flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Service Status:</span>
                </span>
                <span className="font-bold uppercase tracking-wider text-emerald-700">{health.status}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block">Version</span>
                  <span className="font-bold text-slate-800">{health.version}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block">Environment</span>
                  <span className="font-bold text-slate-800">{health.environment}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block">Registered Departments</span>
                  <span className="font-bold text-slate-800 font-mono">{health.departments_count}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block">Active Ledger Dispatches</span>
                  <span className="font-bold text-slate-800 font-mono">{health.incidents_count}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-rose-900">
              <p className="font-semibold">Backend Unreachable</p>
              <p className="text-[11px] text-rose-700 mt-1">Make sure backend is running on http://localhost:8000</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-teal-600" />
            <CardTitle>Google Gemini Multimodal Vision Status</CardTitle>
          </div>
          <CardDescription>Visual analysis configuration status</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs leading-relaxed text-slate-600">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
            <span className="font-semibold text-slate-800">GEMINI_API_KEY Configured:</span>
            <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
              health?.gemini_configured ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
            }`}>
              {health?.gemini_configured ? 'YES (Live Cloud Vision)' : 'NOT CONFIGURED (Statutory Rule Mode)'}
            </span>
          </div>

          <p>
            CivicSense uses genuine Google Gemini Vision models (e.g. <code>gemini-2.5-flash</code>) when an API key is provided in <code>backend/.env</code>.
            When unconfigured, CivicSense evaluates confirmed coordinates against the <strong>Sri Lanka National Road Network (Class A/B)</strong> and <strong>Utility Meter Demarcation By-laws</strong> without generating fake AI results.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
