import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
  Copy,
  RefreshCw,
  PlusCircle,
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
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

  const [activeTab, setActiveTab] = useState<'reports' | 'submissions'>('reports');
  const [reports, setReports] = useState<IncidentReport[]>([]);
  const [submissions, setSubmissions] = useState<ComplaintSubmissionRecord[]>([]);
  const [, setComplaints] = useState<ComplaintRecord[]>([]);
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
    toast.info(`Copied ${label}: ${text}`, { title: 'Copied' });
  };

  const handleManualRefresh = async () => {
    await loadData();
    toast.success('Reports and dispatch records refreshed.', { title: 'Updated' });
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
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Email Sent</span>
          </span>
        );
      case 'sending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600" />
            <span>Sending</span>
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
            <span>Approved</span>
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>Failed</span>
          </span>
        );
      case 'draft':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            <span>Draft</span>
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            My Reports &amp; Dispatches
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Review every filed incident, statutory authority assignment, and approved email dispatch.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={handleManualRefresh} disabled={isLoading}>
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-brand-700' : ''}`} />
            <span>Refresh</span>
          </Button>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setActiveTab('reports');
                setStatusFilter('ALL');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'reports'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Incident Ledger ({reports.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('submissions');
                setStatusFilter('ALL');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'submissions'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-brand-600" />
              <span>Email Dispatches ({submissions.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-rose-800">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={loadData} className="bg-white border-rose-300 text-rose-800">
            Retry
          </Button>
        </div>
      )}

      {/* Search & Filter */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={
                activeTab === 'reports'
                  ? 'Search by Ref ID, title, location, or authority...'
                  : 'Search by Submission ID, Complaint ID, email, or Gmail Message ID...'
              }
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 shrink-0">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-xs sm:text-sm font-semibold text-slate-700 focus:outline-none cursor-pointer"
              aria-label="Filter by status"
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
      </Card>

      {/* Tab 1: Incident Ledger */}
      {activeTab === 'reports' && (
        <Card className="p-0 overflow-hidden">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="py-14 text-center text-sm text-slate-500 flex items-center justify-center gap-2.5">
                <Loader2 className="w-5 h-5 animate-spin text-brand-700" />
                <span>Loading incident reports...</span>
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="py-14 px-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <FolderOpen className="w-6 h-6" />
                </div>
                <p className="text-base font-bold text-slate-800">No matching reports found</p>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  Try clearing your filters or file a new public infrastructure incident.
                </p>
                <Link to="/report" className="inline-block pt-1">
                  <Button variant="primary" size="sm">
                    <PlusCircle className="w-4 h-4" />
                    <span>Report an Incident</span>
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/90 text-slate-500 text-xs font-bold uppercase tracking-wider">
                      <th className="py-3.5 px-5">Ref ID</th>
                      <th className="py-3.5 px-5">Incident</th>
                      <th className="py-3.5 px-5">Location</th>
                      <th className="py-3.5 px-5">Authority</th>
                      <th className="py-3.5 px-5">Severity</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredReports.map((report) => (
                      <tr
                        key={report.id}
                        onClick={() => setSelectedReport(report)}
                        className="hover:bg-brand-50/30 cursor-pointer transition-colors"
                      >
                        <td className="py-4 px-5 font-mono text-xs font-bold text-brand-800 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(report.reference_id, 'Reference ID');
                            }}
                            className="inline-flex items-center gap-1.5 hover:text-brand-600 group"
                            title="Copy Reference ID"
                          >
                            <span>{report.reference_id}</span>
                            <Copy className="w-3.5 h-3.5 text-slate-300 group-hover:text-brand-600 transition-colors" />
                          </button>
                        </td>
                        <td className="py-4 px-5">
                          <span className="font-semibold text-slate-900 block">{report.title}</span>
                          <span className="text-xs text-slate-500">{report.category}</span>
                        </td>
                        <td className="py-4 px-5 text-xs sm:text-sm text-slate-600 max-w-xs truncate">
                          {report.location}
                        </td>
                        <td className="py-4 px-5 text-xs sm:text-sm font-semibold text-brand-800">
                          {report.target_authority_name || 'N/A'}
                        </td>
                        <td className="py-4 px-5">
                          <SeverityBadge severity={report.severity} />
                        </td>
                        <td className="py-4 px-5">
                          <StatusBadge status={report.status} />
                        </td>
                        <td className="py-4 px-5 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedReport(report);
                            }}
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

      {/* Tab 2: Email Submissions */}
      {activeTab === 'submissions' && (
        <Card className="p-0 overflow-hidden">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="py-14 text-center text-sm text-slate-500 flex items-center justify-center gap-2.5">
                <Loader2 className="w-5 h-5 animate-spin text-brand-700" />
                <span>Loading email dispatches...</span>
              </div>
            ) : filteredSubmissions.length === 0 ? (
              <div className="py-14 px-6 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <Mail className="w-6 h-6" />
                </div>
                <p className="text-base font-bold text-slate-800">No email dispatches logged yet</p>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  Approved complaints sent via Gmail will appear here with their full verification audit trail.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/90 text-slate-500 text-xs font-bold uppercase tracking-wider">
                      <th className="py-3.5 px-5">Submission ID</th>
                      <th className="py-3.5 px-5">Complaint ID</th>
                      <th className="py-3.5 px-5">Department</th>
                      <th className="py-3.5 px-5">Recipient</th>
                      <th className="py-3.5 px-5">Gmail Message</th>
                      <th className="py-3.5 px-5">Date</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSubmissions.map((sub) => (
                      <tr
                        key={sub.submission_id}
                        onClick={() => setSelectedSubmission(sub)}
                        className="hover:bg-brand-50/30 cursor-pointer transition-colors"
                      >
                        <td className="py-4 px-5 font-mono text-xs font-bold text-slate-900">
                          {sub.submission_id}
                        </td>
                        <td className="py-4 px-5 font-mono text-xs text-slate-600">{sub.complaint_id}</td>
                        <td className="py-4 px-5 text-xs font-bold text-slate-800 uppercase">
                          {sub.department_id}
                        </td>
                        <td className="py-4 px-5 font-mono text-xs text-slate-600">{sub.recipient_email}</td>
                        <td className="py-4 px-5 font-mono text-xs text-slate-500">
                          {sub.gmail_message_id ? (
                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 font-semibold">
                              {sub.gmail_message_id.substring(0, 14)}...
                            </span>
                          ) : (
                            <span className="text-slate-400">N/A</span>
                          )}
                        </td>
                        <td className="py-4 px-5 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(sub.submission_timestamp).toLocaleString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-4 px-5">{renderSubmissionBadge(sub.submission_status)}</td>
                        <td className="py-4 px-5 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSubmission(sub);
                            }}
                          >
                            Inspect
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

      {/* Incident Audit Dialog */}
      <Dialog
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title={`Incident Record · ${selectedReport?.reference_id}`}
      >
        {selectedReport && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="font-mono text-xs text-slate-500">ID: {selectedReport.id}</span>
              <StatusBadge status={selectedReport.status} />
            </div>

            <div className="space-y-1.5">
              <h4 className="text-base font-bold text-slate-900">{selectedReport.title}</h4>
              <p className="text-slate-600 leading-relaxed">{selectedReport.description}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl space-y-2.5 border border-slate-200/80 text-xs sm:text-sm">
              <div className="flex justify-between gap-4">
                <span className="font-semibold text-slate-600">Location</span>
                <span className="text-slate-900 text-right">{selectedReport.location}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="font-semibold text-slate-600">Coordinates</span>
                <span className="font-mono text-slate-700">{selectedReport.coordinates || 'N/A'}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="font-semibold text-slate-600">Target Authority</span>
                <span className="font-bold text-brand-800 text-right">{selectedReport.target_authority_name}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="font-semibold text-slate-600">Authority Email</span>
                <span className="font-mono text-slate-700 text-right">{selectedReport.target_authority_email}</span>
              </div>
            </div>

            {selectedReport.statutory_justification && (
              <div className="p-4 bg-brand-50/70 border border-brand-200/80 rounded-xl text-brand-900 text-xs sm:text-sm">
                <span className="font-bold block mb-1">Statutory Verification Rationale</span>
                <p className="leading-relaxed">{selectedReport.statutory_justification}</p>
              </div>
            )}

            <div className="pt-2 text-xs text-slate-400 flex flex-wrap justify-between gap-2">
              <span>Created: {selectedReport.created_at}</span>
              <span>Updated: {selectedReport.updated_at}</span>
            </div>
          </div>
        )}
      </Dialog>

      {/* Submission Audit Dialog */}
      <Dialog
        isOpen={Boolean(selectedSubmission)}
        onClose={() => setSelectedSubmission(null)}
        title={`Dispatch Audit · ${selectedSubmission?.submission_id}`}
      >
        {selectedSubmission && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="font-mono text-xs text-slate-500">{selectedSubmission.submission_id}</span>
              {renderSubmissionBadge(selectedSubmission.submission_status)}
            </div>

            {selectedSubmission.submission_status === 'sent' ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-950 space-y-2">
                <div className="flex items-center gap-2 font-bold text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Email Sent Successfully</span>
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  The complaint was transmitted to the verified departmental inbox via the Gmail API.
                </p>
                <div className="p-2.5 bg-white rounded-lg border border-emerald-200 font-mono text-xs text-emerald-900 break-all">
                  Gmail Message ID: {selectedSubmission.gmail_message_id}
                </div>
                <p className="text-[11px] text-emerald-700 italic">
                  Note: Delivery confirmed by Gmail API; this does not confirm that the department has reviewed or resolved the issue.
                </p>
              </div>
            ) : selectedSubmission.submission_status === 'failed' ? (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-950 space-y-2">
                <div className="flex items-center gap-2 font-bold text-rose-900">
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  <span>Email Sending Failed</span>
                </div>
                {selectedSubmission.error_details && (
                  <div className="p-2.5 bg-white rounded-lg border border-rose-200 font-mono text-xs text-rose-800">
                    {selectedSubmission.error_details}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 flex items-center gap-2 font-semibold">
                <Clock className="w-4 h-4 text-slate-500" />
                <span>Status: {selectedSubmission.submission_status.toUpperCase()}</span>
              </div>
            )}

            <div className="p-4 bg-slate-50 rounded-xl space-y-2.5 border border-slate-200/80 text-xs sm:text-sm">
              <div className="flex justify-between gap-4">
                <span className="font-semibold text-slate-600">Complaint ID</span>
                <span className="font-mono font-bold text-slate-900">{selectedSubmission.complaint_id}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="font-semibold text-slate-600">Citizen Account</span>
                <span className="font-mono text-slate-700">{selectedSubmission.user_id}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="font-semibold text-slate-600">Department</span>
                <span className="font-bold text-slate-900 uppercase">{selectedSubmission.department_id}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="font-semibold text-slate-600">Verified Recipient</span>
                <span className="font-mono text-brand-800 font-semibold">{selectedSubmission.recipient_email}</span>
              </div>
              {selectedSubmission.idempotency_key && (
                <div className="flex justify-between gap-4">
                  <span className="font-semibold text-slate-600">Idempotency Key</span>
                  <span className="font-mono text-slate-500 text-xs">{selectedSubmission.idempotency_key}</span>
                </div>
              )}
            </div>

            <div className="pt-2 text-xs text-slate-400 flex justify-between">
              <span>Submitted: {new Date(selectedSubmission.submission_timestamp).toLocaleString()}</span>
              <span>Civic Ledger Audit</span>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
