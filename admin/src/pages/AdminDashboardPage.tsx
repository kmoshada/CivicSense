import React, { useEffect, useState } from 'react';
import {
  Search,
  Filter,
  RefreshCw,
  AlertCircle,
  FolderOpen,
  ChevronRight,
} from 'lucide-react';
import { useAdminAuth } from '../contexts/AdminAuthContext';
import { AdminApi, IncidentReport, AnalyticsSummary, formatAdminApiError } from '../services/adminApi';
import { StatusBadge, SeverityBadge } from '../components/ui/Badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { IncidentDetailDrawer } from '../components/IncidentDetailDrawer';
import { useToast } from '../contexts/ToastContext';

export const AdminDashboardPage: React.FC = () => {
  const toast = useToast();
  const { activeDepartmentFilter } = useAdminAuth();
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Selected incident for detail drawer
  const [selectedIncident, setSelectedIncident] = useState<IncidentReport | null>(null);

  const loadData = (isManual = false) => {
    setIsLoading(true);
    setError(null);

    Promise.all([
      AdminApi.getIncidents({
        department_id: activeDepartmentFilter,
        status: statusFilter,
        severity: severityFilter,
        search: searchTerm,
      }),
      AdminApi.getAnalyticsSummary().catch(() => null),
    ])
      .then(([incList, sumData]) => {
        setIncidents(incList);
        if (sumData) setSummary(sumData);
        if (isManual) {
          toast.info(`Refreshed incident queue (${incList.length} cases loaded)`, {
            title: 'Queue Updated',
          });
        }
      })
      .catch((err: any) => {
        console.error('Fetch incidents error:', err);
        const errMsg = formatAdminApiError(err);
        setError(errMsg);
        if (isManual) {
          toast.error(errMsg, { title: 'Queue Refresh Failed' });
        }
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [activeDepartmentFilter, statusFilter, severityFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleIncidentUpdated = (updated: IncidentReport) => {
    setIncidents((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setSelectedIncident(updated);
    AdminApi.getAnalyticsSummary().then(setSummary).catch(() => null);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Top Banner / Headline */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Statutory Triage & Dispatch Console</h1>
            <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-sky-100 text-sky-800 border border-sky-200">
              Live Feed
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Review citizen incident reports, inspect jurisdictional boundary demarcation, and route work orders.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={() => loadData(true)} isLoading={isLoading} className="border-slate-300 text-slate-700 bg-white hover:bg-slate-50">
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          <span>Refresh Queue</span>
        </Button>
      </div>

      {/* KPI Metric Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-500">Total Ingested</span>
          <p className="text-xl font-bold text-slate-900">{summary?.total_reports ?? incidents.length}</p>
          <span className="text-[10px] text-slate-400">Across Sri Lanka</span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1 shadow-2xs">
          <span className="text-[11px] font-semibold text-sky-600">Routed to Authorities</span>
          <p className="text-xl font-bold text-sky-600">{summary?.routed_to_authorities ?? '-'}</p>
          <span className="text-[10px] text-slate-400">Official Jurisdiction</span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1 shadow-2xs">
          <span className="text-[11px] font-semibold text-emerald-600">Resolved Cases</span>
          <p className="text-xl font-bold text-emerald-600">{summary?.resolved_reports ?? '-'}</p>
          <span className="text-[10px] text-slate-400">Remediations Completed</span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1 shadow-2xs">
          <span className="text-[11px] font-semibold text-rose-600">Spam / Private Deflected</span>
          <p className="text-xl font-bold text-rose-600">{summary?.private_cases_prevented_from_spam ?? '-'}</p>
          <span className="text-[10px] text-slate-400">Demarcation Boundary</span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1 col-span-2 sm:col-span-4 lg:col-span-1 shadow-2xs">
          <span className="text-[11px] font-semibold text-amber-600">Avg Triage Latency</span>
          <p className="text-xl font-bold text-amber-600">
            {summary?.average_triage_seconds ? `${summary.average_triage_seconds}s` : '1.2s'}
          </p>
          <span className="text-[10px] text-slate-400">AI Gemini Vision Speed</span>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs text-rose-700">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="xs" onClick={() => loadData(true)} className="text-rose-700 border-rose-300 bg-white">
            Retry
          </Button>
        </div>
      )}

      {/* Filters & Search Toolbar */}
      <Card className="border-slate-200 bg-white shadow-2xs">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by Reference ID (e.g. CS-LK-89421), road name, keyword..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500"
              />
            </form>

            {/* Dropdown Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center space-x-1.5 text-xs text-slate-500">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span>Filters:</span>
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-xs text-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="all">All Statuses</option>
                <option value="Submitted">Submitted</option>
                <option value="Routed">Routed</option>
                <option value="In Review">In Review</option>
                <option value="Investigating">Investigating</option>
                <option value="Resolved">Resolved</option>
                <option value="Private Case (Closed)">Private Case (Closed)</option>
              </select>

              {/* Severity Filter */}
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-xs text-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="all">All Severities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Moderate">Moderate</option>
                <option value="Low">Low</option>
              </select>

              {(searchTerm || statusFilter !== 'all' || severityFilter !== 'all') && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                    setSeverityFilter('all');
                  }}
                  className="text-xs text-amber-700 hover:text-amber-800 underline px-1 font-medium cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Triage Queue Table */}
      <Card className="border-slate-200 bg-white overflow-hidden shadow-2xs">
        <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <CardTitle className="text-base text-slate-900">Departmental Incident Dispatch Ledger</CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Showing {incidents.length} incident reports requiring statutory triage or remediation tracking.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Ref Code</th>
                  <th className="py-3 px-4">Incident & Description</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Routed Authority</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Remediation Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  [1, 2, 3, 4, 5].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="py-4 px-4"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
                      <td className="py-4 px-4">
                        <div className="h-4 bg-slate-200 rounded w-48 mb-1.5"></div>
                        <div className="h-3 bg-slate-100 rounded w-32"></div>
                      </td>
                      <td className="py-4 px-4"><div className="h-4 bg-slate-200 rounded w-36"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-slate-200 rounded w-28"></div></td>
                      <td className="py-4 px-4"><div className="h-4 bg-slate-200 rounded w-16"></div></td>
                      <td className="py-4 px-4"><div className="h-5 bg-slate-200 rounded w-20"></div></td>
                      <td className="py-4 px-4 text-right"><div className="h-7 bg-slate-200 rounded w-16 ml-auto"></div></td>
                    </tr>
                  ))
                ) : incidents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center text-xs text-slate-500 space-y-2">
                      <FolderOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="font-semibold text-slate-700">No incident dispatches found</p>
                      <p className="text-slate-400 text-[11px]">
                        No records match the current department or filter criteria.
                      </p>
                    </td>
                  </tr>
                ) : (
                  incidents.map((inc) => (
                    <tr
                      key={inc.id}
                      onClick={() => setSelectedIncident(inc)}
                      className="hover:bg-slate-50 cursor-pointer transition group"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-sky-700 font-bold border border-slate-200 group-hover:border-sky-300 transition">
                          {inc.reference_id}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-semibold text-slate-900 group-hover:text-sky-700 transition truncate">
                          {inc.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {inc.description}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 max-w-[200px] truncate">
                        {inc.location}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-slate-800 text-xs">
                            {inc.target_authority_name || 'Unassigned'}
                          </p>
                          {inc.statutory_justification && (
                            <p className="text-[10px] text-slate-500 truncate max-w-[180px]">
                              {inc.statutory_justification}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <SeverityBadge severity={inc.severity} />
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={inc.status} />
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedIncident(inc);
                          }}
                          className="text-slate-600 hover:text-slate-900 border-slate-200 bg-white"
                        >
                          <span>Review</span>
                          <ChevronRight className="w-3 h-3 ml-1 text-slate-400" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Incident Detail Drawer Modal */}
      <IncidentDetailDrawer
        incident={selectedIncident}
        onClose={() => setSelectedIncident(null)}
        onStatusUpdated={handleIncidentUpdated}
      />
    </div>
  );
};
