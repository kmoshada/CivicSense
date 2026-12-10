import React, { useEffect, useState } from 'react';
import {
  Search,
  Filter,
  RefreshCw,
  AlertCircle,
  FolderOpen,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { useOfficerAuth } from '../../contexts/OfficerAuthContext';
import { StatusBadge, SeverityBadge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { IncidentReviewDrawer } from './IncidentReviewDrawer';
import { useToast } from '../../contexts/ToastContext';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const OfficerDashboardPage: React.FC = () => {
  const { toast } = useToast();
  const { officer, token } = useOfficerAuth();

  const [incidents, setIncidents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedIncident, setSelectedIncident] = useState<any | null>(null);

  const loadData = (isManual = false) => {
    setIsLoading(true);
    setError(null);

    const params: Record<string, string> = {};
    if (officer?.department_id) {
      params.department_id = officer.department_id;
    }
    if (statusFilter !== 'all') params.status = statusFilter;
    if (severityFilter !== 'all') params.severity = severityFilter;
    if (searchTerm) params.search = searchTerm;

    axios
      .get(`${API_BASE_URL}/incidents`, {
        params,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      .then((res) => {
        setIncidents(res.data);
        if (isManual) {
          toast.info(`Refreshed incident queue (${res.data.length} cases loaded)`, {
            title: 'Queue Updated',
          });
        }
      })
      .catch((err) => {
        const msg = err.response?.data?.detail || err.message || 'Failed to fetch incident queue.';
        setError(msg);
        if (isManual) toast.error(msg, { title: 'Refresh Failed' });
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [officer?.department_id, statusFilter, severityFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const totalCount = incidents.length;
  const criticalCount = incidents.filter((i) => i.severity === 'Critical').length;
  const pendingCount = incidents.filter((i) => i.status === 'Submitted' || i.status === 'In Review').length;
  const resolvedCount = incidents.filter((i) => i.status === 'Resolved').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Statutory Triage Queue
            </h1>
            <span className="text-xs px-3 py-1 rounded-full bg-brand-50 text-brand-800 border border-brand-200/80 font-mono font-bold">
              {officer?.department_id ? `Scope: ${officer.department_id.toUpperCase()}` : 'Cross-Agency Scope'}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            Inspect citizen reports, verify demarcation boundaries, and record formal status updates.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={() => loadData(true)} isLoading={isLoading}>
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Queue</span>
        </Button>
      </div>

      {/* Clickable KPI Filter Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => {
            setStatusFilter('all');
            setSeverityFilter('all');
          }}
          className={`text-left rounded-2xl border p-5 bg-white shadow-civic hover:shadow-civic-lg transition-all ${
            statusFilter === 'all' && severityFilter === 'all'
              ? 'border-brand-400 ring-2 ring-brand-500/15'
              : 'border-slate-200/85'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Assigned Cases</span>
            <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
              <FolderOpen className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">{totalCount}</p>
          <span className="text-xs text-slate-500">Click to show all</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('Submitted');
            setSeverityFilter('all');
          }}
          className={`text-left rounded-2xl border p-5 bg-white shadow-civic hover:shadow-civic-lg transition-all ${
            statusFilter === 'Submitted' ? 'border-amber-400 ring-2 ring-amber-500/15' : 'border-slate-200/85'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Awaiting Review</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-2xl sm:text-3xl font-extrabold text-amber-600 mt-2">{pendingCount}</p>
          <span className="text-xs text-slate-500">Submitted or in review</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('all');
            setSeverityFilter('Critical');
          }}
          className={`text-left rounded-2xl border p-5 bg-white shadow-civic hover:shadow-civic-lg transition-all ${
            severityFilter === 'Critical' ? 'border-rose-400 ring-2 ring-rose-500/15' : 'border-slate-200/85'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Critical Hazards</span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-2xl sm:text-3xl font-extrabold text-rose-600 mt-2">{criticalCount}</p>
          <span className="text-xs text-slate-500">Immediate public danger</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('Resolved');
            setSeverityFilter('all');
          }}
          className={`text-left rounded-2xl border p-5 bg-white shadow-civic hover:shadow-civic-lg transition-all ${
            statusFilter === 'Resolved' ? 'border-emerald-400 ring-2 ring-emerald-500/15' : 'border-slate-200/85'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Resolved Cases</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="font-display text-2xl sm:text-3xl font-extrabold text-emerald-600 mt-2">{resolvedCount}</p>
          <span className="text-xs text-slate-500">Remediated &amp; closed</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search reference ID, incident title, street, or citizen (press Enter)..."
              className="pl-10"
            />
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 px-3 py-2 rounded-xl text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-500 font-medium">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-slate-800 font-semibold focus:outline-none cursor-pointer"
              >
                <option value="all">All</option>
                <option value="Submitted">Submitted</option>
                <option value="In Review">In Review</option>
                <option value="Investigating">Investigating</option>
                <option value="Resolved">Resolved</option>
                <option value="Private Case (Closed)">Private Case</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 px-3 py-2 rounded-xl text-xs">
              <span className="text-slate-500 font-medium">Severity:</span>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="bg-transparent text-slate-800 font-semibold focus:outline-none cursor-pointer"
              >
                <option value="all">All</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Moderate">Moderate</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Queue Table */}
      <Card className="p-0 overflow-hidden">
        {isLoading ? (
          <div className="p-14 text-center space-y-3">
            <RefreshCw className="w-7 h-7 text-brand-700 animate-spin mx-auto" />
            <p className="text-sm text-slate-500">Loading statutory triage queue...</p>
          </div>
        ) : error ? (
          <div className="p-10 text-center text-sm text-rose-700 space-y-3">
            <AlertCircle className="w-8 h-8 mx-auto text-rose-500" />
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={() => loadData(true)}>
              Retry
            </Button>
          </div>
        ) : incidents.length === 0 ? (
          <div className="p-14 text-center space-y-2.5">
            <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No Incidents in Queue</h3>
            <p className="text-sm text-slate-500 max-w-sm mx-auto">
              There are no reports matching your current filters for {officer?.department_name || 'your authority'}.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-slate-500 text-xs font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-5">Ref ID</th>
                  <th className="py-3.5 px-5">Incident &amp; Location</th>
                  <th className="py-3.5 px-5">Authority &amp; Type</th>
                  <th className="py-3.5 px-5">Severity</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {incidents.map((inc) => (
                  <tr
                    key={inc.id}
                    onClick={() => setSelectedIncident(inc)}
                    className="hover:bg-brand-50/35 cursor-pointer transition-colors group"
                  >
                    <td className="py-4 px-5 font-mono text-xs font-bold text-brand-800 whitespace-nowrap">
                      {inc.reference_id}
                    </td>

                    <td className="py-4 px-5 max-w-md">
                      <div className="font-semibold text-slate-900 truncate group-hover:text-brand-800 transition-colors">
                        {inc.title}
                      </div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">{inc.location}</div>
                    </td>

                    <td className="py-4 px-5 whitespace-nowrap">
                      <span className="font-semibold text-slate-800 text-xs sm:text-sm block">
                        {inc.target_authority_name}
                      </span>
                      <span className="text-[11px] text-slate-400 uppercase font-mono">
                        {inc.case_type || 'Public Asset'}
                      </span>
                    </td>

                    <td className="py-4 px-5 whitespace-nowrap">
                      <SeverityBadge severity={inc.severity} />
                    </td>

                    <td className="py-4 px-5 whitespace-nowrap">
                      <StatusBadge status={inc.status} />
                    </td>

                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedIncident(inc);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-brand-700 bg-brand-50/70 hover:bg-brand-100 transition-colors"
                      >
                        <span>Inspect</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <IncidentReviewDrawer
        incident={selectedIncident}
        onClose={() => setSelectedIncident(null)}
        onStatusUpdated={() => {
          loadData();
          setSelectedIncident(null);
        }}
      />
    </div>
  );
};
