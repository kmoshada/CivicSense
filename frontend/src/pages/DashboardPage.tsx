import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  FolderOpen,
  CheckCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  Landmark,
  TrendingUp,
  ExternalLink,
  AlertCircle,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { StatusBadge, SeverityBadge } from '../components/ui/Badge';
import { CivicApi, IncidentReport, AnalyticsSummary } from '../services/api';

export const DashboardPage: React.FC = () => {
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = () => {
    setIsLoading(true);
    setError(null);
    Promise.all([CivicApi.getIncidents(), CivicApi.getAnalyticsSummary()])
      .then(([incData, anaData]) => {
        setIncidents(incData);
        setAnalytics(anaData);
      })
      .catch((err: any) => {
        console.error('Dashboard load error:', err);
        setError(err?.message || 'Failed to load dashboard data from the civic ledger. Please check your connection.');
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Citizen Dashboard</h1>
          <p className="text-xs text-slate-500">
            Welcome to CivicSense. Track verified incident handoffs and authority response status.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Link to="/report">
            <Button variant="primary" size="sm">
              <AlertTriangle className="w-4 h-4 mr-1.5" />
              <span>Report New Incident</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Error Alert Banner */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-700 animate-fade-in shadow-sm">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            className="text-xs bg-white text-red-700 border-red-300 hover:bg-red-50 w-full sm:w-auto"
          >
            <span>Retry</span>
          </Button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-brand-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Total Verified Reports</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{analytics?.total_reports ?? 0}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <FolderOpen className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Recorded in civic ledger</p>
        </Card>

        <Card className="border-l-4 border-l-teal-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Routed to Authorities</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{analytics?.routed_to_authorities ?? 0}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <Landmark className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-teal-700 mt-2 font-medium">RDA, CMC, NWSDB, CEB</p>
        </Card>

        <Card className="border-l-4 border-l-purple-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Private Cases Filtered</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{analytics?.private_cases_prevented_from_spam ?? 0}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-purple-700 mt-2 font-medium">Prevented municipal spam</p>
        </Card>

        <Card className="border-l-4 border-l-emerald-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Average Triage SLA</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">
                {analytics?.average_triage_seconds !== undefined && analytics.average_triage_seconds > 0
                  ? `${analytics.average_triage_seconds.toFixed(1)}s`
                  : analytics?.total_reports ? '0.0s' : '--'}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-emerald-700 mt-2 font-medium">Real-time statutory mapping</p>
        </Card>
      </div>

      {/* Main Grid: Recent Reports & Statutory Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Reports List (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle>Recent Verified Incident Dispatches</CardTitle>
                <CardDescription>Live reports routed through statutory jurisdiction rules</CardDescription>
              </div>
              <Link to="/my-reports" className="text-xs text-brand-600 font-semibold hover:underline flex items-center">
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="py-8 text-center text-xs text-slate-400 flex items-center justify-center space-x-2">
                  <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                  <span>Loading incidents...</span>
                </div>
              ) : incidents.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">No incidents reported yet.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {incidents.slice(0, 4).map((inc) => (
                    <div key={inc.id} className="py-3.5 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-xs font-bold text-slate-900">{inc.reference_id}</span>
                          <StatusBadge status={inc.status} />
                          <SeverityBadge severity={inc.severity} />
                        </div>
                        <h4 className="text-sm font-semibold text-slate-900">{inc.title}</h4>
                        <p className="text-xs text-slate-500 truncate max-w-md">{inc.location}</p>
                        <p className="text-[11px] text-slate-600">
                          Target: <strong className="text-brand-700">{inc.target_authority_name}</strong>
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[11px] text-slate-400 block">{inc.created_at}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Statutory Reference (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white border-0">
            <CardHeader>
              <div className="flex items-center space-x-2 text-teal-400 text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" />
                <span>Statutory Routing Rules</span>
              </div>
              <CardTitle className="text-white text-base">Jurisdiction Reference</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-slate-300">
              <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60 space-y-1">
                <span className="font-bold text-teal-300">Road Development Authority (RDA)</span>
                <p className="text-[11px]">Sole statutory power over Class A & B National Arterial Highways (e.g. Galle Road Route A2).</p>
              </div>

              <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60 space-y-1">
                <span className="font-bold text-purple-300">NWSDB Water Meter Rule</span>
                <p className="text-[11px]">NWSDB repairs public distribution pipes up to the water meter boundary. Internal home leaks are classified as private cases.</p>
              </div>

              <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60 space-y-1">
                <span className="font-bold text-sky-300">Municipal Councils (CMC)</span>
                <p className="text-[11px]">Governs local ward avenues, by-roads, municipal drains, and neighborhood streetlights.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
