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

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Selected incident for detail drawer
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

  // Metrics
  const totalCount = incidents.length;
  const criticalCount = incidents.filter((i) => i.severity === 'Critical').length;
  const pendingCount = incidents.filter((i) => i.status === 'Submitted' || i.status === 'In Review').length;
  const resolvedCount = incidents.filter((i) => i.status === 'Resolved').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Top Banner & Scope Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Statutory Incident Triage Queue</h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-mono font-medium">
              {officer?.department_id ? `Scope: ${officer.department_id.toUpperCase()}` : 'Cross-Agency Scope'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Review citizen incident reports, verify AI demarcation boundaries, and execute formal status transitions.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={() => loadData(true)} isLoading={isLoading} className="border-slate-300 text-slate-700 bg-white hover:bg-slate-50">
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            <span>Refresh Queue</span>
          </Button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Assigned Cases</span>
            <FolderOpen className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{totalCount}</p>
          <span className="text-[10px] text-slate-400">In officer jurisdiction</span>
        </Card>

        <Card className="border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Awaiting Review</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-amber-600 mt-2">{pendingCount}</p>
          <span className="text-[10px] text-slate-400">Submitted or under review</span>
        </Card>

        <Card className="border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Critical Hazards</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold text-rose-600 mt-2">{criticalCount}</p>
          <span className="text-[10px] text-slate-400">Immediate public danger</span>
        </Card>

        <Card className="border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Resolved Cases</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-emerald-600 mt-2">{resolvedCount}</p>
          <span className="text-[10px] text-slate-400">Remediated & closed</span>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <Card className="border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search reference ID, incident summary, street, or citizen..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-sky-500"
            />
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-slate-500">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-slate-800 font-medium focus:outline-none cursor-pointer"
              >
                <option value="all">All Statuses</option>
                <option value="Submitted">Submitted</option>
                <option value="In Review">In Review</option>
                <option value="Investigating">Investigating</option>
                <option value="Resolved">Resolved</option>
                <option value="Private Case (Closed)">Private Case</option>
              </select>
            </div>

            <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
              <span className="text-slate-500">Severity:</span>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="bg-transparent text-slate-800 font-medium focus:outline-none cursor-pointer"
              >
                <option value="all">All Severities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Moderate">Moderate</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Incidents Table */}
      <Card className="border-slate-200 bg-white overflow-hidden shadow-2xs">
        {isLoading ? (
          <div className="p-12 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-sky-600 animate-spin mx-auto" />
            <p className="text-xs text-slate-500 font-mono">Loading statutory queue...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs text-rose-600 space-y-2">
            <AlertCircle className="w-8 h-8 mx-auto" />
            <p>{error}</p>
          </div>
        ) : incidents.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">No Incidents in Queue</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              There are no reports matching your current filter criteria for {officer?.department_name || 'your authority'}.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4 font-semibold">Ref ID</th>
                  <th className="py-3 px-4 font-semibold">Incident Title & Evidence</th>
                  <th className="py-3 px-4 font-semibold">Authority & Demarcation</th>
                  <th className="py-3 px-4 font-semibold">Severity</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {incidents.map((inc) => (
                  <tr
                    key={inc.id}
                    onClick={() => setSelectedIncident(inc)}
                    className="hover:bg-slate-50 cursor-pointer transition"
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-sky-600 whitespace-nowrap">
                      {inc.reference_id}
                    </td>

                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-semibold text-slate-900 truncate">{inc.title}</div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">{inc.location}</div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-medium text-slate-800 block">{inc.target_authority_name}</span>
                      <span className="text-[10px] text-slate-400 uppercase font-mono">
                        {inc.case_type || 'Public Asset'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <SeverityBadge severity={inc.severity} />
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={inc.status} />
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedIncident(inc);
                        }}
                        className="inline-flex items-center text-xs font-semibold text-sky-600 hover:text-sky-700 transition"
                      >
                        <span>Inspect</span>
                        <ChevronRight className="w-3.5 h-3.5 ml-1" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Review & Demarcation Drawer */}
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
