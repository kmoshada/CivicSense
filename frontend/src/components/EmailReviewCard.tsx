import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail,
  Send,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Eye,
  Edit3,
  AlertTriangle,
  Check,
  Loader2,
  HelpCircle,
  LogOut,
  Building2,
  Languages,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  CivicApi,
  GmailConnectionStatus,
  Department,
  ApprovalStatus,
  ComplaintLanguage,
  ComplaintSubmissionRecord,
  formatApiError
} from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/Card';
import { Button } from './ui/Button';
import { Dialog } from './ui/Dialog';
import { useAuth } from '../contexts/AuthContext';

interface EmailReviewCardProps {
  complaintId: string | null;
  department?: Department | null;
  subject: string;
  body: string;
  language: ComplaintLanguage;
  approvalStatus: ApprovalStatus;
  routingVerificationStatus?: string;
  requiresManualReview?: boolean;
  onBackToEdit: () => void;
  onStatusChange?: (newStatus: ApprovalStatus, submission?: ComplaintSubmissionRecord) => void;
}

export const EmailReviewCard: React.FC<EmailReviewCardProps> = ({
  complaintId,
  department,
  subject,
  body,
  language,
  approvalStatus,
  routingVerificationStatus = 'verified',
  requiresManualReview = false,
  onBackToEdit,
  onStatusChange,
}) => {
  const { user } = useAuth();
  const currentUserId = user?.uid || 'citizen_default';

  // Gmail connection state
  const [gmailStatus, setGmailStatus] = useState<GmailConnectionStatus | null>(null);
  const [isCheckingGmail, setIsCheckingGmail] = useState<boolean>(true);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [isDisconnecting, setIsDisconnecting] = useState<boolean>(false);

  // Email preview & send state
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState<boolean>(false);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState<boolean>(false);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState<boolean>(false);

  const [isSending, setIsSending] = useState<boolean>(false);
  const [sendSuccess, setSendSuccess] = useState<boolean>(approvalStatus === 'sent');
  const [sendError, setSendError] = useState<string | null>(null);
  const [gmailMessageId, setGmailMessageId] = useState<string | null>(null);
  const [sentTimestamp, setSentTimestamp] = useState<string | null>(null);
  const { toast } = useToast();

  // Check Gmail connection status
  const checkGmailStatus = useCallback(async () => {
    setIsCheckingGmail(true);
    try {
      const status = await CivicApi.getGmailConnectionStatus(currentUserId);
      setGmailStatus(status);
    } catch (err) {
      console.error('Failed to retrieve Gmail status:', err);
      setGmailStatus({
        connected: false,
        configured: false,
        message: 'Could not connect to backend email service.',
      });
    } finally {
      setIsCheckingGmail(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    checkGmailStatus();

    // Listen for postMessage from OAuth callback window
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'GMAIL_CONNECTED') {
        checkGmailStatus();
        toast.success('Google Gmail account authorized successfully!', { title: 'Gmail Connected' });
      }
    };
    window.addEventListener('message', handleMessage);

    // Refresh status when window regains focus
    const handleFocus = () => {
      checkGmailStatus();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('focus', handleFocus);
    };
  }, [checkGmailStatus]);

  // Recipient details
  const recipientEmail = department?.official_email || department?.contact_email || '';
  const isRecipientVerified = department?.verification_status === 'verified' && Boolean(recipientEmail);
  const isManualReview = requiresManualReview || routingVerificationStatus === 'manual_review' || !department;

  // Determine if Send button should be disabled
  const isGmailConnected = Boolean(gmailStatus?.connected);
  const isApproved = approvalStatus === 'approved';
  const isAlreadySent = approvalStatus === 'sent' || sendSuccess;

  // Collect specific blocking reasons for transparency
  const blockingReasons: string[] = [];
  if (!isGmailConnected) blockingReasons.push('Gmail account is not connected');
  if (!isApproved && !isAlreadySent) blockingReasons.push(`Complaint is not approved (status: ${approvalStatus})`);
  if (!isRecipientVerified) blockingReasons.push('Recipient department address is unverified');
  if (isManualReview) blockingReasons.push('Incident requires manual administrative triage');
  if (isAlreadySent) blockingReasons.push('Complaint has already been successfully sent');

  const canSend = blockingReasons.length === 0;

  // Connect Gmail handler
  const handleConnectGmail = async () => {
    setIsConnecting(true);
    setSendError(null);
    try {
      const res = await CivicApi.getGmailConnectUrl(currentUserId);
      if (res.authorization_url) {
        // Open OAuth popup window
        const width = 520;
        const height = 640;
        const left = window.screen.width / 2 - width / 2;
        const top = window.screen.height / 2 - height / 2;
        window.open(
          res.authorization_url,
          'CivicSense_Gmail_OAuth',
          `width=${width},height=${height},top=${top},left=${left},status=no,resizable=yes`
        );
      }
    } catch (err: any) {
      console.error('Failed to initiate OAuth flow:', err);
      // In dev mode or unconfigured OAuth, show friendly setup instructions
      setIsConfigModalOpen(true);
    } finally {
      setIsConnecting(false);
    }
  };

  // Disconnect handler
  const handleDisconnectGmail = async () => {
    setIsDisconnecting(true);
    try {
      await CivicApi.disconnectGmail(currentUserId);
      await checkGmailStatus();
    } catch (err) {
      console.error('Failed to disconnect Gmail:', err);
    } finally {
      setIsDisconnecting(false);
    }
  };

  // Send Complaint execution after confirmation
  const handleExecuteSend = async () => {
    if (!complaintId) {
      setSendError('No active complaint draft ID found.');
      return;
    }

    setIsConfirmDialogOpen(false);
    setIsSending(true);
    setSendError(null);

    const idempotencyKey = `send_${complaintId}_${Date.now()}`;

    try {
      const res = await CivicApi.sendComplaintEmail(complaintId, {
        user_id: currentUserId,
        confirm_send: true,
        idempotency_key: idempotencyKey,
      });

      if (res.success && res.status === 'sent') {
        setSendSuccess(true);
        setGmailMessageId(res.gmail_message_id || null);
        setSentTimestamp(res.sent_at || new Date().toISOString());

        const subRecord: ComplaintSubmissionRecord = {
          submission_id: res.submission_id,
          complaint_id: complaintId,
          user_id: currentUserId,
          department_id: department?.id || 'unknown',
          recipient_email: res.recipient_email,
          gmail_message_id: res.gmail_message_id,
          submission_timestamp: res.sent_at,
          submission_status: 'sent',
        };

        if (onStatusChange) {
          onStatusChange('sent', subRecord);
        }

        toast.success(
          `Official complaint dispatched to ${res.recipient_email}! Gmail ID: ${res.gmail_message_id?.substring(0, 16)}...`,
          { title: 'Email Dispatched' }
        );
      } else {
        const errorMsg = res.message || 'Email sending failed.';
        setSendError(errorMsg);
        toast.error(errorMsg, { title: 'Dispatch Failed' });
        if (onStatusChange) {
          onStatusChange('failed');
        }
      }
    } catch (err: any) {
      console.error('Failed to send complaint:', err);
      const msg = formatApiError(err);
      setSendError(msg);
      toast.error(msg, { title: 'Dispatch Failed' });
      if (onStatusChange) {
        onStatusChange('failed');
      }
    } finally {
      setIsSending(false);
    }
  };

  const getLanguageLabel = (code: ComplaintLanguage): string => {
    switch (code) {
      case 'si':
        return 'Sinhala (සිංහල)';
      case 'ta':
        return 'Tamil (தமிழ்)';
      case 'en':
      default:
        return 'English';
    }
  };

  return (
    <Card className="border-brand-200/80 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <CardHeader className="bg-slate-50/70 border-b border-slate-100 py-3.5 px-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 rounded-lg bg-brand-100 text-brand-700">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-bold text-slate-900">
                Official Department Email Dispatch
              </CardTitle>
              <CardDescription className="text-[11px] text-slate-500">
                Citizen-controlled email submission via authenticated Google Gmail API.
              </CardDescription>
            </div>
          </div>

          {/* Real-time Gmail Connection Pill */}
          <div className="flex items-center space-x-2">
            {isCheckingGmail ? (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100 text-slate-500">
                <Loader2 className="w-3 h-3 animate-spin mr-1.5" />
                Checking Gmail...
              </span>
            ) : isGmailConnected ? (
              <div className="flex items-center space-x-1.5">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Check className="w-3 h-3 mr-1 text-emerald-600" />
                  <span>{gmailStatus?.email || 'Gmail Connected'}</span>
                </span>
                <button
                  onClick={handleDisconnectGmail}
                  disabled={isDisconnecting}
                  title="Disconnect Gmail Account"
                  className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-100 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                <AlertTriangle className="w-3 h-3 mr-1 text-amber-600" />
                Gmail Disconnected
              </span>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 space-y-4">
        {/* Recipient & Metadata Summary Box */}
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-2.5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70">
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Recipient Authority
              </span>
              <div className="flex items-center space-x-1.5">
                <Building2 className="w-3.5 h-3.5 text-brand-600" />
                <span className="font-bold text-slate-900">
                  {department?.name || 'Statutory Authority Unassigned'}
                </span>
              </div>
            </div>

            <div className="space-y-0.5 sm:text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Verified Address
              </span>
              <div className="font-mono text-slate-800 font-semibold flex items-center sm:justify-end space-x-1">
                <span>{recipientEmail || 'No official email on file'}</span>
                {isRecipientVerified ? (
                  <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] bg-emerald-100 text-emerald-800 font-bold">
                    ✓ Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] bg-rose-100 text-rose-800 font-bold">
                    ✕ Unverified
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-[11px]">
            <div>
              <span className="text-slate-500 block">Selected Language</span>
              <span className="font-semibold text-slate-800 flex items-center space-x-1 mt-0.5">
                <Languages className="w-3 h-3 text-slate-400" />
                <span>{getLanguageLabel(language)}</span>
              </span>
            </div>

            <div>
              <span className="text-slate-500 block">Complaint Status</span>
              <span className="mt-0.5 inline-flex items-center font-bold capitalize">
                {approvalStatus === 'approved' ? (
                  <span className="text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full text-[10px] flex items-center">
                    <ShieldCheck className="w-3 h-3 mr-1" /> Approved
                  </span>
                ) : approvalStatus === 'sent' ? (
                  <span className="text-sky-700 bg-sky-100/70 px-2 py-0.5 rounded-full text-[10px] flex items-center">
                    <CheckCircle2 className="w-3 h-3 mr-1" /> Sent
                  </span>
                ) : (
                  <span className="text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded-full text-[10px] flex items-center">
                    <Clock className="w-3 h-3 mr-1" /> {approvalStatus}
                  </span>
                )}
              </span>
            </div>

            <div>
              <span className="text-slate-500 block">Authenticated Sender</span>
              <span className="font-semibold text-slate-700 font-mono truncate block mt-0.5">
                {isGmailConnected ? gmailStatus?.email : 'Requires Gmail OAuth'}
              </span>
            </div>
          </div>
        </div>

        {/* Success Confirmation Alert */}
        {sendSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl space-y-2 text-emerald-950">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <h5 className="font-bold text-sm text-emerald-900">Email sent successfully</h5>
            </div>
            <p className="text-xs text-emerald-800">
              The approved complaint message has been created and transmitted via your authorized Gmail account to{' '}
              <strong className="font-semibold">{department?.name}</strong> at{' '}
              <strong className="font-mono">{recipientEmail}</strong>.
            </p>
            {gmailMessageId && (
              <p className="text-[11px] text-emerald-700 font-mono bg-emerald-100/60 p-2 rounded-lg">
                Gmail Message ID: <strong>{gmailMessageId}</strong>
                {sentTimestamp && <span className="block mt-0.5">Timestamp: {sentTimestamp}</span>}
              </p>
            )}
            <p className="text-[11px] text-emerald-700 italic border-t border-emerald-200/80 pt-1.5">
              Notice: This confirms successful dispatch via Google Gmail API. CivicSense records the audit log in the civic ledger, but does not claim that the department has read, acknowledged, or resolved the issue.
            </p>
          </div>
        )}

        {/* Error Alert */}
        {sendError && (
          <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-xl flex items-start space-x-2.5 text-xs text-rose-900">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-rose-800">Email sending failed</p>
              <p className="text-rose-700">{sendError}</p>
            </div>
          </div>
        )}

        {/* Blocking reasons explanation if Send is disabled and not yet sent */}
        {!canSend && !sendSuccess && (
          <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-xs space-y-1 text-amber-900">
            <span className="font-bold flex items-center space-x-1.5 text-amber-800">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>Prerequisites for Statutory Email Dispatch:</span>
            </span>
            <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-800 pl-1">
              {blockingReasons.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Four Required Action Buttons */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            {/* 1. Connect Gmail Button */}
            {!isGmailConnected ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handleConnectGmail}
                disabled={isConnecting}
                className="text-xs bg-white text-slate-800 border-slate-300 hover:bg-slate-50 space-x-1.5 font-semibold"
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <Mail className="w-3.5 h-3.5 text-brand-600" />
                    <span>Connect Gmail</span>
                  </>
                )}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={checkGmailStatus}
                disabled={isCheckingGmail}
                className="text-xs text-slate-600 hover:text-slate-900 space-x-1.5"
              >
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Connected</span>
              </Button>
            )}

            {/* 2. Preview Email Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPreviewModalOpen(true)}
              className="text-xs text-slate-700 hover:text-slate-900 space-x-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-slate-500" />
              <span>Preview Email</span>
            </Button>

            {/* 3. Back to Edit Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={onBackToEdit}
              className="text-xs text-slate-600 hover:text-slate-900 space-x-1.5"
            >
              <Edit3 className="w-3.5 h-3.5 text-slate-500" />
              <span>Back to Edit</span>
            </Button>
          </div>

          <div>
            {/* 4. Send Complaint Button */}
            <Button
              onClick={() => setIsConfirmDialogOpen(true)}
              disabled={!canSend || isSending}
              className={`text-xs font-bold shadow-sm space-x-1.5 ${
                !canSend || isSending
                  ? 'bg-slate-200 text-slate-400 border border-slate-200 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {isSending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Sending via Gmail...</span>
                </>
              ) : sendSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Complaint Sent</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Complaint</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </CardContent>

      {/* Confirmation Dialog (Mandatory user confirmation requirement) */}
      <Dialog
        isOpen={isConfirmDialogOpen}
        onClose={() => setIsConfirmDialogOpen(false)}
        title="Confirm Official Email Dispatch"
      >
        <div className="space-y-4 text-xs text-slate-600">
          <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl text-amber-950 space-y-2">
            <div className="flex items-center space-x-2 font-bold text-sm text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
              <span>Explicit Confirmation Required</span>
            </div>
            <p className="text-xs leading-relaxed font-medium">
              You are about to send this complaint to{' '}
              <strong className="text-amber-950 font-bold">{department?.name}</strong> at{' '}
              <strong className="font-mono text-amber-950 font-bold">{recipientEmail}</strong>. Do you want to continue?
            </p>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-slate-700">From (Your Gmail):</span>
              <span className="font-mono text-slate-900">{gmailStatus?.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-slate-700">Subject:</span>
              <span className="font-medium text-slate-900 max-w-xs truncate">{subject}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-slate-700">Language:</span>
              <span className="text-slate-900">{getLanguageLabel(language)}</span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500">
            By clicking <strong>Confirm & Send</strong>, an email will be dispatched using your authenticated Gmail credentials. CivicSense logs the transmission reference code in the public incident ledger.
          </p>

          <div className="pt-2 flex justify-end space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsConfirmDialogOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleExecuteSend}
              className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold space-x-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Confirm & Send Email</span>
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Email Preview Modal */}
      <Dialog
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        title="Email Inspection & Verification Preview"
        className="max-w-2xl"
      >
        <div className="space-y-4 text-xs">
          {/* Email Headers Inspection Table */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2 font-mono text-[11px]">
            <div className="flex items-start">
              <span className="w-20 font-bold text-slate-500">FROM:</span>
              <span className="text-slate-800 font-semibold">
                {gmailStatus?.email || '(Connected citizen Gmail account)'}
              </span>
            </div>
            <div className="flex items-start">
              <span className="w-20 font-bold text-slate-500">TO:</span>
              <span className="text-brand-800 font-semibold">
                {department?.name} &lt;{recipientEmail}&gt;
              </span>
            </div>
            <div className="flex items-start">
              <span className="w-20 font-bold text-slate-500">SUBJECT:</span>
              <span className="text-slate-900 font-semibold">{subject}</span>
            </div>
            <div className="flex items-start">
              <span className="w-20 font-bold text-slate-500">MIME-TYPE:</span>
              <span className="text-slate-600">text/plain; charset=UTF-8</span>
            </div>
          </div>

          {/* Formatted Body */}
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Message Content (Preserved Unicode)
            </span>
            <div className="p-4 bg-white border border-slate-200 rounded-xl font-sans text-xs text-slate-800 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto shadow-inner">
              {body}
            </div>
          </div>

          <div className="pt-2 flex justify-between items-center text-[11px] text-slate-500 border-t border-slate-100">
            <span>Encoding: UTF-8 Unicode verified</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPreviewModalOpen(false)}
              className="text-xs"
            >
              Close Preview
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Development Mode Configuration Guide Modal */}
      <Dialog
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        title="Google Cloud OAuth Configuration Required"
        className="max-w-xl"
      >
        <div className="space-y-3.5 text-xs text-slate-700">
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 space-y-1">
            <h5 className="font-bold text-sm text-amber-900 flex items-center space-x-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Development Mode Setup</span>
            </h5>
            <p className="text-xs text-amber-800">
              Google OAuth client credentials are not configured in your backend environment. To enable real Gmail API email dispatch, set up an OAuth 2.0 Client in Google Cloud Console.
            </p>
          </div>

          <div className="space-y-2">
            <h6 className="font-bold text-slate-900">Setup Steps:</h6>
            <ol className="list-decimal list-inside space-y-1.5 text-slate-600 pl-1">
              <li>Open <strong>Google Cloud Console</strong> &gt; <strong>APIs & Services</strong>.</li>
              <li>Enable the <strong>Gmail API</strong> for your Google Cloud project.</li>
              <li>Configure the <strong>OAuth Consent Screen</strong> (External user type, add scope <code>https://www.googleapis.com/auth/gmail.send</code>).</li>
              <li>Create an <strong>OAuth 2.0 Client ID</strong> (Web application).</li>
              <li>Set Authorized redirect URI to: <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[11px]">http://localhost:8000/api/v1/email/oauth/callback</code></li>
              <li>Copy credentials into <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[11px]">backend/.env</code>:
                <pre className="mt-1.5 p-2.5 bg-slate-900 text-slate-100 rounded-lg font-mono text-[11px] overflow-x-auto">
{`GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REDIRECT_URI=http://localhost:8000/api/v1/email/oauth/callback
GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY=3ILFdz9g5Psv74XLRWBV2krfpEXSBBV8XMWlMeCEu8I=`}
                </pre>
              </li>
              <li>Restart backend and click <strong>Connect Gmail</strong> again.</li>
            </ol>
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              size="sm"
              onClick={() => setIsConfigModalOpen(false)}
              className="text-xs"
            >
              Understood
            </Button>
          </div>
        </div>
      </Dialog>
    </Card>
  );
};
