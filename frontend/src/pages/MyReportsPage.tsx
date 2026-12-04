import React, { useEffect, useState } from 'react';
import {
  Search,
  Filter,
  FolderOpen,
  ShieldCheck,
  Mail,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  Building2,
  ExternalLink,
  FileText,
  AlertTriangle,
  Copy,
  RefreshCw,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { StatusBadge, SeverityBadge } from '../components/ui/Badge';
import { Dialog } from '../components/ui/Dialog';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import {
  CivicApi,
  IncidentReport,
  ComplaintSubmissionRecord,
  ComplaintRecord,
  formatApiError,
} from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

export const MyReportsPage: React.FC = () => {
  const { user } = useAuth();
  const currentUserId = user?.uid || 'citizen_default';

  const [activeTab, setActiveTab] = useState<'reports' | 'submissions'>('reports');
  const [reports, setReports] = useState<IncidentReport[]>([]);
  const [submissions, setSubmissions] = useState<ComplaintSubmissionRecord[]>([]);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedReport, setSelectedReport] = useState<IncidentReport | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<ComplaintSubmissionRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    const targetUserId = user?.uid || undefined;
    try {
      const [incidentsRes, submissionsRes, complaintsRes] = await Promise.all([
        CivicApi.getIncidents(),
        CivicApi.getAllSubmissions(targetUserId).catch((err) => {
          console.warn('Submissions fetch notice:', err);
          return [] as ComplaintSubmissionRecord[];
        }),
        CivicApi.getComplaints(targetUserId).catch((err) => {
          console.warn('Complaints fetch notice:', err);
          return [] as ComplaintRecord[];
        }),
      ]);
      setReports(incidentsRes);
      setSubmissions(submissionsRes);
      setComplaints(complaintsRes);
    } catch (err: any) {
      console.error('Fetch reports or submissions error:', err);
      const msg = formatApiError(err);
      setError(msg);
      toast.error(msg, { title: 'Ledger Fetch Error' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.uid]);

  const copyToClipboard = (text: string, label: string = 'Reference ID') => {
    navigator.clipboard.writeText(text);
    toast.info(`Copied ${label} to clipboard: ${text}`, { title: 'Clipboard' });
  };

  const handleManualRefresh = async () => {
    await loadData();
    toast.success('Civic ledger dispatches and records updated.', { title: 'Refreshed' });
  };

  const filteredReports = reports.filter((r) => {
    const matchesSearch =
      r.reference_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.target_authority_name && r.target_authority_name.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredSubmissions = submissions.filter((s) => {
    const matchesSearch =
      s.submission_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.complaint_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.recipient_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.department_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.gmail_message_id && s.gmail_message_id.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === 'ALL' || s.submission_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const renderSubmissionBadge = (status: string) => {
    switch (status) {
      case 'sent':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Email Sent</span>
          </span>
        );
      case 'sending':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 border border-sky-300">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
            <span>Sending...</span>
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-300">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
            <span>Approved</span>
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-300">
            <AlertCircle className="w-3.5 h-3.5 text-red-600" />
            <span>Sending Failed</span>
          </span>
        );
      case 'draft':
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <span>Draft</span>
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Track Incident Reports & Dispatches</h1>
          <p className="text-xs text-slate-500">
            Audit trail of verified reports, statutory authority routing, and citizen-approved Gmail dispatches.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleManualRefresh}
            disabled={isLoading}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-sm transition flex items-center space-x-1.5 text-xs font-semibold"
            title="Refresh Ledger"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-brand-600' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => {
              setActiveTab('reports');
              setStatusFilter('ALL');
            }}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'reports'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Incident Ledger ({reports.length})
          </button>
          <button
            onClick={() => {
              setActiveTab('submissions');
              setStatusFilter('ALL');
            }}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition flex items-center space-x-1.5 ${
              activeTab === 'submissions'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Mail className="w-3.5 h-3.5 text-sky-600" />
            <span>Gmail Submissions ({submissions.length})</span>
          </button>
        </div>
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

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              activeTab === 'reports'
                ? 'Search by Ref ID (e.g. CS-LK-89421), location, or authority...'
                : 'Search by Submission ID, Complaint ID, recipient email, or Gmail Message ID...'
            }
            className="pl-10"
          />
        </div>
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm focus:border-brand-500 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            {activeTab === 'reports' ? (
              <>
                <option value="Routed">Routed</option>
                <option value="Submitted">Submitted</option>
                <option value="Private Case (Closed)">Private Case</option>
                <option value="Resolved">Resolved</option>
              </>
            ) : (
              <>
                <option value="sent">Sent</option>
                <option value="sending">Sending</option>
                <option value="approved">Approved</option>
                <option value="failed">Failed</option>
                <option value="draft">Draft</option>
              </>
            )}
          </select>
        </div>
      </div>

      {/* Tab 1: Incident Reports Table */}
      {activeTab === 'reports' && (
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center space-x-2">
                <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                <span>Loading ledger dispatches...</span>
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 space-y-2">
                <FolderOpen className="w-8 h-8 text-slate-300 mx-auto" />
                <p>No reports matched your search criteria.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider">
                      <th className="py-3 px-4">Ref ID</th>
                      <th className="py-3 px-4">Title & Category</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4">Target Authority</th>
                      <th className="py-3 px-4">Severity</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredReports.map((report) => (
                      <tr key={report.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(report.reference_id, 'Reference ID')}
                            className="hover:text-brand-600 inline-flex items-center space-x-1 group"
                            title="Click to copy Reference ID"
                          >
                            <span>{report.reference_id}</span>
                            <Copy className="w-3 h-3 text-slate-300 group-hover:text-brand-500 opacity-0 group-hover:opacity-100 transition" />
                          </button>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-slate-900 block">{report.title}</span>
                          <span className="text-[11px] text-slate-500">{report.category}</span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">{report.location}</td>
                        <td className="py-3.5 px-4 font-medium text-brand-700">{report.target_authority_name || 'N/A'}</td>
                        <td className="py-3.5 px-4">
                          <SeverityBadge severity={report.severity} />
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={report.status} />
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedReport(report)}
                          >
                            View Audit
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Tab 2: Gmail Submissions Table (Phase 5) */}
      {activeTab === 'submissions' && (
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center space-x-2">
                <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                <span>Loading statutory dispatches...</span>
              </div>
            ) : filteredSubmissions.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 space-y-2">
                <Mail className="w-8 h-8 text-slate-300 mx-auto" />
                <p>No complaint submissions logged yet.</p>
                <p className="text-[11px] text-slate-400">
                  Approved complaints dispatched via Gmail API will appear here with full audit history.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider">
                      <th className="py-3 px-4">Submission ID</th>
                      <th className="py-3 px-4">Complaint ID</th>
                      <th className="py-3 px-4">Target Department</th>
                      <th className="py-3 px-4">Verified Recipient</th>
                      <th className="py-3 px-4">Gmail Message ID</th>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSubmissions.map((sub) => (
                      <tr key={sub.submission_id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{sub.submission_id}</td>
                        <td className="py-3.5 px-4 font-mono text-slate-600">{sub.complaint_id}</td>
                        <td className="py-3.5 px-4 font-medium text-slate-800 uppercase">{sub.department_id}</td>
                        <td className="py-3.5 px-4 font-mono text-slate-600">{sub.recipient_email}</td>
                        <td className="py-3.5 px-4 font-mono text-slate-500">
                          {sub.gmail_message_id ? (
                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                              {sub.gmail_message_id.substring(0, 16)}...
                            </span>
                          ) : (
                            <span className="text-slate-400">N/A</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500">
                          {new Date(sub.submission_timestamp).toLocaleString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3.5 px-4">
                          {renderSubmissionBadge(sub.submission_status)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedSubmission(sub)}
                          >
                            View Details
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Incident Audit Detail Modal */}
      <Dialog
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title={`Audit Record: ${selectedReport?.reference_id}`}
      >
        {selectedReport && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="font-mono text-slate-500">ID: {selectedReport.id}</span>
              <StatusBadge status={selectedReport.status} />
            </div>

            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-900">{selectedReport.title}</h4>
              <p className="text-slate-600">{selectedReport.description}</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl space-y-2 border border-slate-200">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-700">Location:</span>
                <span className="text-slate-600">{selectedReport.location}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-700">Coordinates:</span>
                <span className="font-mono text-slate-600">{selectedReport.coordinates || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-700">Target Authority:</span>
                <span className="font-bold text-brand-700">{selectedReport.target_authority_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-700">Authority Email:</span>
                <span className="text-slate-600 font-mono">{selectedReport.target_authority_email}</span>
              </div>
            </div>

            {selectedReport.statutory_justification && (
              <div className="p-3 bg-brand-50/70 border border-brand-200 rounded-xl text-brand-900">
                <span className="font-bold block mb-1">Statutory Verification Rationale:</span>
                <p>{selectedReport.statutory_justification}</p>
              </div>
            )}

            <div className="pt-2 text-[11px] text-slate-400 flex justify-between">
              <span>Created: {selectedReport.created_at}</span>
              <span>Updated: {selectedReport.updated_at}</span>
            </div>
          </div>
        )}
      </Dialog>

      {/* Complaint Submission Detail Modal (Phase 5) */}
      <Dialog
        isOpen={Boolean(selectedSubmission)}
        onClose={() => setSelectedSubmission(null)}
        title={`Submission Audit: ${selectedSubmission?.submission_id}`}
      >
        {selectedSubmission && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="font-mono text-slate-500">Submission ID: {selectedSubmission.submission_id}</span>
              {renderSubmissionBadge(selectedSubmission.submission_status)}
            </div>

            {/* Accurate Status Notice Banner */}
            {selectedSubmission.submission_status === 'sent' ? (
              <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-950 space-y-1.5">
                <div className="flex items-center space-x-2 font-bold text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Email Sent Successfully</span>
                </div>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  The complaint was transmitted to the verified departmental inbox via the Google Gmail API.
                </p>
                <div className="p-2 bg-white/80 rounded border border-emerald-200 font-mono text-[11px] text-emerald-900 break-all">
                  Gmail Message ID: {selectedSubmission.gmail_message_id}
                </div>
                <p className="text-[10px] text-emerald-700 italic">
                  Note: Delivery confirmed by Gmail API; this does not imply the department has read, acknowledged, or resolved the complaint.
                </p>
              </div>
            ) : selectedSubmission.submission_status === 'failed' ? (
              <div className="p-3.5 bg-red-50 border border-red-300 rounded-xl text-red-950 space-y-1.5">
                <div className="flex items-center space-x-2 font-bold text-red-900">
                  <AlertCircle className="w-4 h-4 text-red-600" />
                  <span>Email Sending Failed</span>
                </div>
                <p className="text-[11px] text-red-800">
                  The message could not be sent through the provider.
                </p>
                {selectedSubmission.error_details && (
                  <div className="p-2 bg-white/80 rounded border border-red-200 font-mono text-[11px] text-red-800">
                    {selectedSubmission.error_details}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800">
                <div className="flex items-center space-x-2 font-bold text-slate-900">
                  <Clock className="w-4 h-4 text-slate-600" />
                  <span>Status: {selectedSubmission.submission_status.toUpperCase()}</span>
                </div>
              </div>
            )}

            {/* Detailed Properties */}
            <div className="p-3 bg-slate-50 rounded-xl space-y-2.5 border border-slate-200">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-700">Complaint ID:</span>
                <span className="font-mono text-slate-900 font-bold">{selectedSubmission.complaint_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-700">Authorizing Citizen:</span>
                <span className="font-mono text-slate-600">{selectedSubmission.user_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-700">Target Department:</span>
                <span className="font-bold text-slate-800 uppercase">{selectedSubmission.department_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-700">Verified Recipient Email:</span>
                <span className="font-mono text-sky-800 font-semibold">{selectedSubmission.recipient_email}</span>
              </div>
              {selectedSubmission.idempotency_key && (
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-700">Idempotency Key:</span>
                  <span className="font-mono text-slate-500 text-[10px]">{selectedSubmission.idempotency_key}</span>
                </div>
              )}
            </div>

            <div className="pt-2 text-[11px] text-slate-400 flex justify-between">
              <span>Submitted: {new Date(selectedSubmission.submission_timestamp).toLocaleString()}</span>
              <span>Statutory Civic Ledger</span>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
