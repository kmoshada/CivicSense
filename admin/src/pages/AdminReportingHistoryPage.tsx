import React, { useState, useEffect } from 'react';
import {
  History,
  Search,
  Filter,
  Loader2,
  Calendar,
  Building2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  FileText,
  UserCheck,
  RefreshCw,
  Eye
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { AdminApi, IncidentReport, AuditLog, Department } from '../services/adminApi';
import { useToast } from '../contexts/ToastContext';

export const AdminReportingHistoryPage: React.FC = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'incidents' | 'audit_logs'>('incidents');
  const [loading, setLoading] = useState(true);

  // Incidents history
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');

  // Audit logs
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditFilter, setAuditFilter] = useState('all');

  // Selected Incident for Detail Modal
  const [selectedIncident, setSelectedIncident] = useState<IncidentReport | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [historyData, logsData, deptsData] = await Promise.all([
        AdminApi.getReportingHistory(),
        AdminApi.getAuditLogs(),
        AdminApi.getDepartments(),
      ]);
      setIncidents(historyData);
      setAuditLogs(logsData);
      setDepartments(deptsData);
    } catch (err: any) {
      toast.error('Failed to load history and audit logs: ' + (err.message || String(err)));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredIncidents = incidents.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.reference_id.toLowerCase().includes(search.toLowerCase()) ||
      item.location.toLowerCase().includes(search.toLowerCase()) ||
      (item.citizen_name && item.citizen_name.toLowerCase().includes(search.toLowerCase()));

    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesDept = deptFilter === 'all' || item.target_authority_id === deptFilter;

    return matchesSearch && matchesStatus && matchesDept;
  });

  const filteredLogs = auditLogs.filter((log) => {
    if (auditFilter === 'all') return true;
    return log.action.toLowerCase().includes(auditFilter.toLowerCase());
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
          onClick={fetchData}
          variant="outline"
          className="shrink-0 border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh Records
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 space-x-6 text-sm">
        <button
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
            </div>
          </Card>

          <Card className="border-slate-200 bg-white shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center space-y-3 text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
                <p className="text-sm font-mono">Loading incident audit ledger...</p>
              </div>
            ) : filteredIncidents.length === 0 ? (
              <div className="py-16 text-center text-slate-500 space-y-2">
                <Clock className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="font-semibold text-slate-700">No incident records found</p>
                <p className="text-xs text-slate-500">Historical records will populate as incidents are filed and triaged.</p>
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
                    {filteredIncidents.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50 transition">
                        <td className="px-4 py-3.5 font-mono text-xs font-bold text-amber-600">
                          {item.reference_id}
                        </td>
                        <td className="px-4 py-3.5 max-w-xs">
                          <div className="font-medium text-slate-900 truncate">{item.title}</div>
                          <div className="text-xs text-slate-500 truncate mt-0.5">{item.location}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant="outline" className="text-[11px] border-slate-200 bg-slate-50 text-slate-700">
                            {item.target_authority_id}
                          </Badge>
                          <div className="text-[10px] text-slate-500 mt-0.5 truncate max-w-[140px]">
                            {item.target_authority_name}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          <div className="font-medium text-slate-800">{item.citizen_name || 'Anonymous / Citizen'}</div>
                          <div className="text-[10px] text-slate-500">{item.citizen_email || item.citizen_phone || '—'}</div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(item.created_at).toLocaleDateString()}
                          <div className="text-[10px] text-slate-400">
                            {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedIncident(item)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-slate-100 transition"
                            title="View Incident Record"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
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
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              <div className="text-xs text-slate-500">
                Displaying all statutory mutations, administrative status overrides, and jurisdiction updates.
              </div>
              <select
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-sky-500"
              >
                <option value="all">All Administrative Actions</option>
                <option value="status_update">Status Updates</option>
                <option value="create_">Creations (Departments/Rules/Hotlines)</option>
                <option value="update_">Modifications</option>
                <option value="delete_">Deletions</option>
              </select>
            </div>
          </Card>

          <Card className="border-slate-200 bg-white shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center space-y-3 text-slate-500">
                <Loader2 className="w-8 h-8 animate-spin text-sky-600" />
                <p className="text-sm font-mono">Loading statutory audit trails...</p>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="py-16 text-center text-slate-500 space-y-2">
                <ShieldCheck className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="font-semibold text-slate-700">No audit log entries recorded yet</p>
                <p className="text-xs text-slate-500">Every administrative create, update, or deletion is recorded here.</p>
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
                    {filteredLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50 transition">
                        <td className="px-4 py-3 text-xs text-slate-500 font-mono whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-800 text-xs">{log.actor_email}</div>
                          <div className="text-[10px] text-amber-600 font-mono capitalize">{log.actor_role}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-sky-600 font-semibold">
                          {log.action}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          <span className="font-semibold">{log.target_resource}</span>
                          {log.resource_id && (
                            <span className="text-slate-500 font-mono ml-1.5">[{log.resource_id}]</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 font-mono max-w-sm truncate">
                          {log.details ? JSON.stringify(log.details) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Incident Detail Drawer / Modal */}
      {selectedIncident && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-mono text-amber-600 font-bold">
                  {selectedIncident.reference_id}
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">{selectedIncident.title}</h2>
              </div>
              <button
                onClick={() => setSelectedIncident(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-semibold">Category</span>
                  <p className="font-medium text-slate-800 capitalize">{selectedIncident.category.replace('_', ' ')}</p>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-semibold">Severity</span>
                  <p className="font-medium text-slate-800">{selectedIncident.severity}</p>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-semibold">Bound Authority</span>
                  <p className="font-medium text-slate-800">{selectedIncident.target_authority_name}</p>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-semibold">Status</span>
                  <p className="font-medium text-amber-600 capitalize">{selectedIncident.status.replace('_', ' ')}</p>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Location</span>
                <p className="text-slate-800 mt-1">{selectedIncident.location}</p>
                {selectedIncident.coordinates && (
                  <p className="text-xs font-mono text-slate-500 mt-0.5">{selectedIncident.coordinates}</p>
                )}
              </div>

              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Description</span>
                <p className="text-slate-700 mt-1 bg-slate-50 p-3 rounded-lg border border-slate-200 whitespace-pre-wrap">
                  {selectedIncident.description}
                </p>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Citizen Details</span>
                <div className="grid grid-cols-3 gap-2 mt-1 text-xs text-slate-700">
                  <div>Name: <span className="font-medium text-slate-900">{selectedIncident.citizen_name || 'N/A'}</span></div>
                  <div>Email: <span className="font-medium text-slate-900">{selectedIncident.citizen_email || 'N/A'}</span></div>
                  <div>Phone: <span className="font-medium text-slate-900">{selectedIncident.citizen_phone || 'N/A'}</span></div>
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
