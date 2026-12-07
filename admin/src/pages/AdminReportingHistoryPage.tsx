import React, { useState, useEffect } from 'react';
import {
  History,
  Search,
  Loader2,
  AlertCircle,
  ShieldCheck,
  FileText,
  RefreshCw,
  Eye,
  FolderOpen,
  FilterX,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import {
  AdminApi,
  IncidentReport,
  AuditLog,
  Department,
  formatAdminApiError,
} from '../services/adminApi';
import { useToast } from '../contexts/ToastContext';
import { useAdminAuth } from '../contexts/AdminAuthContext';

const formatDateParts = (value?: string): { date: string; time: string } => {
  if (!value) return { date: '—', time: '' };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { date: value, time: '' };
  }
  return {
    date: parsed.toLocaleDateString(),
    time: parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
};

const formatDateTime = (value?: string): string => {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString();
};

export const AdminReportingHistoryPage: React.FC = () => {
  const toast = useToast();
  const { activeDepartmentFilter } = useAdminAuth();
  const [activeTab, setActiveTab] = useState<'incidents' | 'audit_logs'>('incidents');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Incidents history
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState(activeDepartmentFilter || 'all');

  // Audit logs
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditFilter, setAuditFilter] = useState('all');
  const [auditSearch, setAuditSearch] = useState('');

  // Selected Incident for Detail Modal
  const [selectedIncident, setSelectedIncident] = useState<IncidentReport | null>(null);

  useEffect(() => {
    setDeptFilter(activeDepartmentFilter || 'all');
  }, [activeDepartmentFilter]);

  const fetchData = async (isManual = false) => {
    setLoading(true);
    setError(null);
    try {
      const [historyData, logsData, deptsData] = await Promise.all([
        AdminApi.getReportingHistory(),
        AdminApi.getAuditLogs(),
        AdminApi.getDepartments(),
      ]);
      const safeIncidents = Array.isArray(historyData) ? historyData : [];
      const safeLogs = Array.isArray(logsData) ? logsData : [];
      const safeDepts = Array.isArray(deptsData) ? deptsData : [];

      setIncidents(safeIncidents);
      setAuditLogs(safeLogs);
      setDepartments(safeDepts);

      if (isManual) {
        toast.info(
          `Loaded ${safeIncidents.length} incident record${safeIncidents.length === 1 ? '' : 's'} and ${safeLogs.length} audit entr${safeLogs.length === 1 ? 'y' : 'ies'}.`,
          { title: 'History Refreshed' }
        );
      }
    } catch (err: unknown) {
      const errMsg = formatAdminApiError(err);
      setError(errMsg);
      toast.error('Failed to load history and audit logs: ' + errMsg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const hasIncidentFilters =
    search.trim() !== '' || statusFilter !== 'all' || deptFilter !== 'all';

  const clearIncidentFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setDeptFilter('all');
  };

  const filteredIncidents = incidents.filter((item) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (item.title || '').toLowerCase().includes(q) ||
      (item.reference_id || '').toLowerCase().includes(q) ||
      (item.location || '').toLowerCase().includes(q) ||
      (item.citizen_name || '').toLowerCase().includes(q);

    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesDept = deptFilter === 'all' || item.target_authority_id === deptFilter;

    return matchesSearch && matchesStatus && matchesDept;
  });

  const hasAuditFilters = auditFilter !== 'all' || auditSearch.trim() !== '';

  const clearAuditFilters = () => {
    setAuditFilter('all');
    setAuditSearch('');
  };

  const filteredLogs = auditLogs.filter((log) => {
    const action = (log.action || '').toLowerCase();
    const matchesAction =
      auditFilter === 'all' ||
      (auditFilter === 'email'
        ? action.includes('email') || action.includes('gmail')
        : action.includes(auditFilter.toLowerCase()));

    const q = auditSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      action.includes(q) ||
      (log.actor_name || '').toLowerCase().includes(q) ||
      (log.actor_id || '').toLowerCase().includes(q) ||
      (log.actor_email || '').toLowerCase().includes(q) ||
      (log.target_type || log.target_resource || '').toLowerCase().includes(q) ||
      (log.target_id || log.resource_id || '').toLowerCase().includes(q) ||
      (log.details ? JSON.stringify(log.details).toLowerCase().includes(q) : false);

    return matchesAction && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <History className="w-6 h-6 text-amber-500" />
            Reporting History & Statutory Audit Trail
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Historical incident lifecycle records and immutable governance audit trail for authority actions.
          </p>
        </div>
        <Button
          onClick={() => fetchData(true)}
          variant="outline"
          disabled={loading}
          className="shrink-0 border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Records
        </Button>
      </div>

      {/* Inline Error Alert */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-700">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="xs"
            onClick={() => fetchData(true)}
            className="text-rose-700 border-rose-300 bg-white hover:bg-rose-50 shrink-0"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 space-x-6 text-sm">
        <button
          type="button"
          onClick={() => setActiveTab('incidents')}
          className={`pb-3 font-semibold transition flex items-center gap-2 ${
            activeTab === 'incidents'
              ? 'border-b-2 border-amber-500 text-amber-600'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileText className="w-4 h-4" />
          Incident Reporting History ({incidents.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('audit_logs')}
          className={`pb-3 font-semibold transition flex items-center gap-2 ${
            activeTab === 'audit_logs'
              ? 'border-b-2 border-sky-600 text-sky-600'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Administrative Audit Logs ({auditLogs.length})
        </button>
      </div>

      {/* TAB 1: INCIDENT REPORTING HISTORY */}
      {activeTab === 'incidents' && (
        <div className="space-y-4">
          <Card className="border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by ref ID, incident title, location, or citizen name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
              >
                <option value="all">All Authorities</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.id} ({d.name})
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
              >
                <option value="all">All Statuses</option>
                <option value="Submitted">Submitted</option>
                <option value="Routed">Routed</option>
                <option value="In Review">In Review</option>
                <option value="Investigating">Investigating</option>
                <option value="Resolved">Resolved</option>
                <option value="Private Case (Closed)">Private Case (Closed)</option>
              </select>
              {hasIncidentFilters && (
                <button
                  type="button"
                  onClick={clearIncidentFilters}
                  className="px-3 py-2 text-xs font-medium text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition shrink-0"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </Card>

          <Card className="border-slate-200 bg-white shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center space-y-3 text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
                <p className="text-sm font-mono">Loading incident audit ledger...</p>
              </div>
            ) : error && incidents.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
                  <AlertCircle className="w-6 h-6 text-rose-500" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <p className="font-semibold text-slate-800">Unable to load reporting history</p>
                  <p className="text-xs text-slate-500">{error}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => fetchData(true)}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  Try Again
                </Button>
              </div>
            ) : incidents.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
                  <FolderOpen className="w-6 h-6 text-amber-500" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <p className="font-semibold text-slate-800">No Incident History Available Yet</p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    There are currently no citizen incident reports recorded in the history ledger.
                    Once reports are submitted, triaged, and routed to statutory authorities, their
                    full lifecycle records will appear here.
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => fetchData(true)}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  Refresh Records
                </Button>
              </div>
            ) : filteredIncidents.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto">
                  <FilterX className="w-6 h-6 text-slate-400" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <p className="font-semibold text-slate-800">No Matching Incident Records</p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    No incident records match your current search or filter selection. Try clearing
                    your filters to view all {incidents.length} recorded incident
                    {incidents.length === 1 ? '' : 's'}.
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={clearIncidentFilters}>
                  Clear All Filters
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Reference ID</th>
                      <th className="px-4 py-3">Incident & Location</th>
                      <th className="px-4 py-3">Authority Mandate</th>
                      <th className="px-4 py-3">Reporting Citizen</th>
                      <th className="px-4 py-3">Filing Date</th>
                      <th className="px-4 py-3 text-center">Lifecycle Status</th>
                      <th className="px-4 py-3 text-right">View</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-sans">
                    {filteredIncidents.map((item) => {
                      const filing = formatDateParts(item.created_at);
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedIncident(item)}
                          className="hover:bg-slate-50 transition cursor-pointer"
                        >
                          <td className="px-4 py-3.5 font-mono text-xs font-bold text-amber-600 whitespace-nowrap">
                            {item.reference_id}
                          </td>
                          <td className="px-4 py-3.5 max-w-xs">
                            <div className="font-medium text-slate-900 truncate">{item.title}</div>
                            <div className="text-xs text-slate-500 truncate mt-0.5">{item.location}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge
                              variant="outline"
                              className="text-[11px] border-slate-200 bg-slate-50 text-slate-700"
                            >
                              {item.target_authority_id || 'Unassigned'}
                            </Badge>
                            <div className="text-[10px] text-slate-500 mt-0.5 truncate max-w-[140px]">
                              {item.target_authority_name || 'Pending jurisdictional routing'}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-600">
                            <div className="font-medium text-slate-800">
                              {item.citizen_name || 'Anonymous / Citizen'}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {item.citizen_email || item.citizen_phone || '—'}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                            {filing.date}
                            {filing.time && (
                              <div className="text-[10px] text-slate-400">{filing.time}</div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <StatusBadge status={item.status} />
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedIncident(item);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-slate-100 transition"
                              title="View Incident Record"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 2: IMMUTABLE AUDIT LOGS */}
      {activeTab === 'audit_logs' && (
        <div className="space-y-4">
          <Card className="border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search audit logs by actor, action, resource ID, or details..."
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={auditFilter}
                  onChange={(e) => setAuditFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-sky-500"
                >
                  <option value="all">All Administrative Actions</option>
                  <option value="status_updated">Incident Status Updates</option>
                  <option value="_created">Creations (Incidents / Depts / Rules / Hotlines)</option>
                  <option value="_updated">Modifications</option>
                  <option value="_deleted">Deletions</option>
                  <option value="login">Authority & Officer Logins</option>
                  <option value="email">Official Email Dispatches</option>
                </select>
                {hasAuditFilters && (
                  <button
                    type="button"
                    onClick={clearAuditFilters}
                    className="px-2.5 py-1.5 text-xs font-medium text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition shrink-0"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </Card>

          <Card className="border-slate-200 bg-white shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center space-y-3 text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin text-sky-600" />
                <p className="text-sm font-mono">Loading statutory audit trails...</p>
              </div>
            ) : error && auditLogs.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
                  <AlertCircle className="w-6 h-6 text-rose-500" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <p className="font-semibold text-slate-800">Unable to load audit logs</p>
                  <p className="text-xs text-slate-500">{error}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => fetchData(true)}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  Try Again
                </Button>
              </div>
            ) : auditLogs.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-sky-50 border border-sky-200 flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-6 h-6 text-sky-600" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <p className="font-semibold text-slate-800">No Audit Log Entries Recorded Yet</p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    The statutory governance log has no entries yet. Every administrative login,
                    incident status update, department or routing rule modification, and official
                    dispatch will be recorded here automatically.
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => fetchData(true)}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  Refresh Records
                </Button>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto">
                  <FilterX className="w-6 h-6 text-slate-400" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <p className="font-semibold text-slate-800">No Matching Audit Entries</p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    None of the {auditLogs.length} recorded audit entries match your selected action
                    filter or search query.
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={clearAuditFilters}>
                  Clear Audit Filters
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Timestamp</th>
                      <th className="px-4 py-3">Actor / Officer</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Target Resource</th>
                      <th className="px-4 py-3">Details & Audit Payload</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-sans">
                    {filteredLogs.map((log) => {
                      const actorPrimary =
                        log.actor_name || log.actor_email || log.actor_id || 'System';
                      const actorSecondary =
                        log.actor_name && log.actor_id && log.actor_name !== log.actor_id
                          ? log.actor_id
                          : null;
                      const actorRole = log.actor_type || log.actor_role || 'system';
                      const targetType = log.target_type || log.target_resource;
                      const targetId = log.target_id || log.resource_id;
                      const detailsText =
                        log.details && Object.keys(log.details).length > 0
                          ? JSON.stringify(log.details)
                          : '—';

                      return (
                        <tr key={log.id} className="hover:bg-slate-50 transition">
                          <td className="px-4 py-3 text-xs text-slate-500 font-mono whitespace-nowrap">
                            {formatDateTime(log.timestamp)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-800 text-xs">
                              {actorPrimary}
                            </div>
                            {actorSecondary && (
                              <div className="text-[11px] text-slate-500">{actorSecondary}</div>
                            )}
                            <div className="text-[10px] text-amber-600 font-mono capitalize">
                              {actorRole.replace(/_/g, ' ')}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-sky-600 font-semibold whitespace-nowrap">
                            {log.action}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                            <span className="font-semibold capitalize">
                              {targetType ? targetType.replace(/_/g, ' ') : 'System'}
                            </span>
                            {targetId && (
                              <span className="text-slate-500 font-mono ml-1.5">[{targetId}]</span>
                            )}
                          </td>
                          <td
                            className="px-4 py-3 text-xs text-slate-500 font-mono max-w-sm truncate"
                            title={detailsText}
                          >
                            {detailsText}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Incident Detail Drawer / Modal */}
      {selectedIncident && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedIncident(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-mono text-amber-600 font-bold">
                  {selectedIncident.reference_id}
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                  {selectedIncident.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIncident(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-semibold">
                    Category
                  </span>
                  <p className="font-medium text-slate-800 capitalize">
                    {(selectedIncident.category || 'General').replace(/_/g, ' ')}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-semibold">
                    Severity
                  </span>
                  <p className="font-medium text-slate-800">{selectedIncident.severity}</p>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-semibold">
                    Bound Authority
                  </span>
                  <p className="font-medium text-slate-800">
                    {selectedIncident.target_authority_name || 'Unassigned'}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-semibold">Status</span>
                  <p className="font-medium text-amber-600 capitalize">
                    {(selectedIncident.status || 'Unknown').replace(/_/g, ' ')}
                  </p>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Location
                </span>
                <p className="text-slate-800 mt-1">{selectedIncident.location || '—'}</p>
                {selectedIncident.coordinates && (
                  <p className="text-xs font-mono text-slate-500 mt-0.5">
                    {selectedIncident.coordinates}
                  </p>
                )}
              </div>

              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Description
                </span>
                <p className="text-slate-700 mt-1 bg-slate-50 p-3 rounded-lg border border-slate-200 whitespace-pre-wrap">
                  {selectedIncident.description || 'No description provided.'}
                </p>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Citizen Details
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-1 text-xs text-slate-700">
                  <div>
                    Name:{' '}
                    <span className="font-medium text-slate-900">
                      {selectedIncident.citizen_name || 'N/A'}
                    </span>
                  </div>
                  <div>
                    Email:{' '}
                    <span className="font-medium text-slate-900">
                      {selectedIncident.citizen_email || 'N/A'}
                    </span>
                  </div>
                  <div>
                    Phone:{' '}
                    <span className="font-medium text-slate-900">
                      {selectedIncident.citizen_phone || 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 flex justify-end">
              <Button
                type="button"
                onClick={() => setSelectedIncident(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200"
              >
                Close Record
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
