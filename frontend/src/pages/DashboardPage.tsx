import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  FolderOpen,
  Clock,
  ArrowRight,
  ShieldCheck,
  Landmark,
  AlertCircle,
  Loader2,
  Search,
  ChevronRight,
  MapPin,
  PlusCircle,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { StatusBadge, SeverityBadge } from '../components/ui/Badge';
import { CivicApi, IncidentReport, AnalyticsSummary, Department, RoutingRule } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [routingRules, setRoutingRules] = useState<RoutingRule[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = () => {
    setIsLoading(true);
    setError(null);
    Promise.all([
      CivicApi.getIncidents(),
      CivicApi.getAnalyticsSummary(),
      CivicApi.getRoutingRules(),
      CivicApi.getDepartments(),
    ])
      .then(([incData, anaData, rules, depts]) => {
        setIncidents(incData);
        setAnalytics(anaData);
        setRoutingRules(rules);
        setDepartments(depts);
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

  const firstName = user?.displayName?.split(' ')[0] || user?.email?.split('@')[0];

  const kpis = [
    {
      label: 'Total Reports',
      value: analytics?.total_reports?.toLocaleString() ?? '--',
      sub: 'Recorded in the civic ledger',
      icon: FolderOpen,
      iconBg: 'bg-brand-50 text-brand-700',
    },
    {
      label: 'Routed to Authorities',
      value: analytics?.routed_to_authorities?.toLocaleString() ?? '--',
      sub: 'Matched to verified agencies',
      icon: Landmark,
      iconBg: 'bg-teal-50 text-teal-700',
    },
    {
      label: 'Private Cases Filtered',
      value: analytics?.private_cases_prevented_from_spam?.toLocaleString() ?? '--',
      sub: 'Domestic issues kept out of queues',
      icon: ShieldCheck,
      iconBg: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'Avg. Triage Time',
      value:
        analytics?.average_triage_seconds !== undefined && analytics.average_triage_seconds > 0
          ? `${analytics.average_triage_seconds.toFixed(1)}s`
          : '--',
      sub: 'Fast statutory jurisdiction check',
      icon: Clock,
      iconBg: 'bg-emerald-50 text-emerald-700',
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-8">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-brand-900 via-brand-800 to-teal-800 text-white p-6 sm:p-7 shadow-civic flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-200">
            Citizen Workspace
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {firstName ? `Welcome back, ${firstName}` : 'Citizen Dashboard'}
          </h1>
          <p className="text-sm text-brand-100/90 max-w-xl">
            Submit a public infrastructure report, follow ongoing statutory dispatches, or look up any authority.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link to="/report">
            <Button size="md" className="bg-white text-brand-900 hover:bg-brand-50 shadow-sm">
              <PlusCircle className="w-4 h-4" />
              <span>Report New Incident</span>
            </Button>
          </Link>
          <Link to="/app/track">
            <Button
              size="md"
              variant="ghost"
              className="text-white border border-white/25 hover:bg-white/10 hover:text-white"
            >
              <Search className="w-4 h-4" />
              <span>Track Code</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Error Alert Banner */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-rose-800 animate-fade-in">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={loadData} className="bg-white border-rose-300 text-rose-800 hover:bg-rose-50 shrink-0">
            <span>Retry</span>
          </Button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="p-5 hover:shadow-civic-lg transition-shadow">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
                  <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5 tracking-tight">
                    {kpi.value}
                  </h3>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${kpi.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-3">{kpi.sub}</p>
            </Card>
          );
        })}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Reports */}
        <div className="lg:col-span-8">
          <Card className="p-0 overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between px-6 py-5 border-b border-slate-100">
              <div>
                <CardTitle>Recent Incidents</CardTitle>
                <CardDescription>Click any report to view live status and statutory timeline</CardDescription>
              </div>
              <Link
                to="/my-reports"
                className="text-xs sm:text-sm text-brand-700 font-semibold hover:text-brand-800 inline-flex items-center gap-1 shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="py-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2.5">
                  <Loader2 className="w-4 h-4 animate-spin text-brand-700" />
                  <span>Loading recent incidents...</span>
                </div>
              ) : incidents.length === 0 ? (
                <div className="py-12 px-6 text-center space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800">No incidents reported yet</p>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    When you file a report, its tracking reference and assigned authority will appear right here.
                  </p>
                  <Link to="/report" className="inline-block pt-1">
                    <Button size="sm" variant="primary">File Your First Report</Button>
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {incidents.slice(0, 5).map((inc) => (
                    <Link
                      key={inc.id}
                      to={`/app/track?ref=${encodeURIComponent(inc.reference_id)}`}
                      className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/90 transition-colors group"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-brand-800 bg-brand-50 px-2 py-0.5 rounded-md border border-brand-200/70">
                            {inc.reference_id}
                          </span>
                          <StatusBadge status={inc.status} />
                          <SeverityBadge severity={inc.severity} />
                        </div>
                        <h4 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-brand-800 transition-colors truncate">
                          {inc.title}
                        </h4>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1 truncate max-w-xs">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{inc.location}</span>
                          </span>
                          <span>
                            Authority: <strong className="text-slate-800">{inc.target_authority_name || 'Pending'}</strong>
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-brand-700 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Statutory Jurisdiction Reference */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="bg-gradient-to-b from-white to-brand-50/40">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2 text-teal-700 text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" />
                <span>Statutory Reference</span>
              </div>
              <CardTitle>Active Routing Rules</CardTitle>
              <CardDescription>How CivicSense assigns public authorities</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {routingRules.slice(0, 3).map((rule) => {
                const department = departments.find((item) => item.id === rule.department_id);
                return (
                  <div
                    key={rule.id}
                    className="p-3.5 bg-white rounded-xl border border-slate-200/85 space-y-1 shadow-2xs"
                  >
                    <span className="text-xs font-bold text-brand-800 block">
                      {department?.name ?? rule.department_id}
                    </span>
                    <p className="text-xs text-slate-600 leading-relaxed">{rule.description}</p>
                    <p className="text-[11px] font-medium text-teal-700 pt-0.5">{rule.statutory_act}</p>
                  </div>
                );
              })}
              {!isLoading && routingRules.length === 0 && !error && (
                <p className="text-xs text-slate-500">No routing rules are currently configured.</p>
              )}

              <Link
                to="/app/jurisdictions"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-800 pt-1"
              >
                <span>Explore all statutory rules</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
