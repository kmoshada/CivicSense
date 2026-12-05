import React, { useState, useRef } from 'react';
import {
  FileText,
  Sparkles,
  CheckCircle2,
  Copy,
  Save,
  AlertTriangle,
  Languages,
  ShieldCheck,
  Building2,
  Check,
  Loader2,
  Info,
  RefreshCw,
  Edit3,
  MapPin,
  ClipboardList,
} from 'lucide-react';
import {
  CivicApi,
  ComplaintData,
  ComplaintLanguage,
  ApprovalStatus,
  ComplaintRecord,
  Department,
  IncidentLocation,
  formatApiError
} from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { EmailReviewCard } from './EmailReviewCard';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/Card';
import { Button } from './ui/Button';
import { useAuth } from '../contexts/AuthContext';

interface ComplaintEditorProps {
  incidentId?: string;
  incidentCategory: string;
  caseType?: 'public' | 'personal' | 'uncertain';
  aiDescription?: string;
  incidentDetails?: string;
  visibleEvidence?: string[];
  severity?: string;
  location?: IncidentLocation | null;
  department?: Department | null;
  routingReason?: string;
  requiresManualReview?: boolean;
  routingVerificationStatus?: string;
  onComplaintApproved?: (complaint: ComplaintRecord) => void;
}

export const ComplaintEditor: React.FC<ComplaintEditorProps> = ({
  incidentId,
  incidentCategory,
  caseType = 'public',
  aiDescription,
  incidentDetails,
  visibleEvidence = [],
  severity = 'medium',
  location,
  department,
  routingReason,
  requiresManualReview = false,
  routingVerificationStatus,
  onComplaintApproved,
}) => {
  const { user } = useAuth();
  const currentUserId = user?.uid || 'citizen_default';

  const isUnverifiedOrManual =
    requiresManualReview ||
    !department ||
    department.verification_status !== 'verified' ||
    (routingVerificationStatus !== undefined && routingVerificationStatus !== 'verified');
  const bodyInputRef = useRef<HTMLTextAreaElement | null>(null);
  const [language, setLanguage] = useState<ComplaintLanguage>('en');
  const [complaintId, setComplaintId] = useState<string | null>(null);
  const [complaint, setComplaint] = useState<ComplaintData | null>(null);
  const [subject, setSubject] = useState<string>('');
  const [body, setBody] = useState<string>('');
  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus>('draft');
  const [verificationStatus, setVerificationStatus] = useState<string>('verified');
  const [missingInfo, setMissingInfo] = useState<string[]>([]);

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isApproving, setIsApproving] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { toast } = useToast();

  const handleGenerate = async (targetLang?: ComplaintLanguage) => {
    const langToUse = targetLang || language;
    setIsGenerating(true);
    setErrorMessage(null);
    setSaveSuccess(false);

    try {
      const res = await CivicApi.generateComplaintV2({
        incident_id: incidentId,
        user_id: currentUserId,
        incident_category: incidentCategory,
        case_type: caseType,
        ai_description: aiDescription,
        incident_details: incidentDetails,
        visible_evidence: visibleEvidence,
        severity: severity,
        latitude: location?.latitude,
        longitude: location?.longitude,
        road_name: location?.road_name,
        landmark: location?.landmark,
        department_id: department?.id,
        routing_reason: routingReason,
        language: langToUse,
      });

      setComplaintId(res.complaint_id);
      setComplaint(res.complaint);
      setSubject(res.complaint.subject);
      setBody(res.complaint.body);
      setApprovalStatus(res.approval_status);
      setVerificationStatus(res.routing_verification_status);
      setMissingInfo(res.complaint.missing_information || []);
      toast.success(
        `Statutory complaint drafted in ${langToUse === 'si' ? 'Sinhala (සිංහල)' : langToUse === 'ta' ? 'Tamil (தமிழ்)' : 'English'}.`,
        { title: 'AI Draft Generated' }
      );
    } catch (err: any) {
      console.error('Failed to generate complaint:', err);
      const detail = formatApiError(err);
      setErrorMessage(detail);
      toast.error(detail, { title: 'Generation Failed' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLanguageChange = (newLang: ComplaintLanguage) => {
    setLanguage(newLang);
    if (complaint) {
      // Regenerate for the new language
      handleGenerate(newLang);
    }
  };

  const handleSaveDraft = async () => {
    if (!complaintId) return;
    setIsSaving(true);
    setErrorMessage(null);
    setSaveSuccess(false);

    try {
      const updated = await CivicApi.updateComplaint(complaintId, {
        user_id: currentUserId,
        subject: subject,
        body: body,
      });
      setApprovalStatus(updated.approval_status);
      setSaveSuccess(true);
      toast.success('Complaint draft changes saved successfully.', { title: 'Draft Saved' });
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      console.error('Failed to save draft:', err);
      const detail = formatApiError(err);
      setErrorMessage(detail);
      toast.error(detail, { title: 'Save Failed' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleApprove = async () => {
    if (!complaintId) return;
    setIsApproving(true);
    setErrorMessage(null);

    try {
      // If citizen edited the draft before approving, persist latest changes first
      await CivicApi.updateComplaint(complaintId, {
        user_id: currentUserId,
        subject: subject,
        body: body,
      });

      const approved = await CivicApi.approveComplaint(complaintId, currentUserId);
      setApprovalStatus(approved.approval_status);
      toast.success(
        'Complaint approved by citizen! Ready for official statutory dispatch via Gmail.',
        { title: 'Complaint Approved' }
      );
      if (onComplaintApproved) {
        onComplaintApproved(approved);
      }
    } catch (err: any) {
      console.error('Failed to approve complaint:', err);
      const detail = formatApiError(err);
      setErrorMessage(detail);
      toast.error(detail, { title: 'Approval Failed' });
    } finally {
      setIsApproving(false);
    }
  };

  const handleCopy = () => {
    const fullText = `SUBJECT: ${subject}\nRECIPIENT: ${complaint?.recipient_department || department?.name || 'Public Authority'}\n\n${body}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(fullText);
      setCopied(true);
      toast.info('Complaint letter copied to clipboard.', { title: 'Clipboard' });
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <>
      <Card className="border border-slate-200 shadow-md bg-white overflow-hidden">
      <CardHeader className="bg-gradient-to-r from-sky-50 via-white to-indigo-50 text-slate-900 p-5 border-b border-slate-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="p-1.5 bg-sky-100 text-sky-700 rounded-lg border border-sky-200">
                <FileText className="w-5 h-5" />
              </span>
              <CardTitle className="text-xl font-bold tracking-tight text-slate-900">
                Official Complaint Authoring
              </CardTitle>
            </div>
            <CardDescription className="text-slate-600 text-sm">
              AI-assisted statutory correspondence calibrated to Sri Lankan administrative standards.
            </CardDescription>
          </div>

          {/* Language Selector */}
          <div className="flex items-center bg-white p-1.5 rounded-lg border border-slate-200">
            <Languages className="w-4 h-4 text-slate-500 mr-2 ml-1" />
            <button
              type="button"
              onClick={() => handleLanguageChange('en')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                language === 'en'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => handleLanguageChange('si')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                language === 'si'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              සිංහල (Sinhala)
            </button>
            <button
              type="button"
              onClick={() => handleLanguageChange('ta')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                language === 'ta'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              தமிழ் (Tamil)
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Mandatory AI Banner */}
        <div className="p-4 bg-amber-50 border-l-4 border-amber-500 rounded-r-lg flex items-start space-x-3 text-amber-900 shadow-sm">
          <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm">
            <p className="font-bold text-amber-950">
              This complaint was generated with AI. Please check all details and make corrections before submitting.
            </p>
            <p className="mt-1 text-amber-800 text-xs">
              CivicSense never automatically sends emails or files complaints without your review and explicit approval.
            </p>
          </div>
        </div>

        {/* Unverified / Manual Review Notice */}
        {isUnverifiedOrManual && (
          <div className="p-3.5 bg-slate-100 border border-slate-300 rounded-lg flex items-start space-x-3 text-slate-800">
            <Info className="w-5 h-5 text-slate-600 mt-0.5 flex-shrink-0" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-slate-900">
                Manual Review Required — Neutral Triage Draft Mode
              </p>
              <p className="text-slate-600">
                The selected department is unverified or routing requires manual review. A neutral complaint draft will be generated without falsely addressing an official recipient.
              </p>
            </div>
          </div>
        )}

        {/* Error message */}
        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg flex items-center justify-between">
            <span>{errorMessage}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setErrorMessage(null)}
              className="text-xs h-7"
            >
              Dismiss
            </Button>
          </div>
        )}

        {/* Uninitialised State */}
        {!complaint && (
          <div className="text-center py-8 px-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-sky-100 flex items-center justify-center text-sky-600">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h4 className="text-base font-semibold text-slate-800">
                Ready to Generate Formal Complaint
              </h4>
              <p className="text-xs text-slate-500">
                Generate a formal complaint in <strong>{language === 'en' ? 'English' : language === 'si' ? 'Sinhala' : 'Tamil'}</strong> tailored to the confirmed incident evidence and verified statutory jurisdiction.
              </p>
            </div>
            <div>
              <Button
                onClick={() => handleGenerate()}
                disabled={isGenerating}
                className="bg-sky-600 hover:bg-sky-700 text-white font-medium shadow-sm space-x-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating Complaint with Gemini...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Official Complaint ({language.toUpperCase()})</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* Generated Complaint Form */}
        {complaint && (
          <div className="space-y-5">
            {/* Meta status bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <div className="flex items-center space-x-3">
                <span className="flex items-center space-x-1.5 font-semibold text-slate-700">
                  <Building2 className="w-4 h-4 text-sky-600" />
                  <span>Recipient:</span>
                  <span className="text-slate-900 font-bold">
                    {complaint.recipient_department}
                  </span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full font-medium ${
                    verificationStatus === 'verified'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                  }`}
                >
                  {verificationStatus === 'verified' ? 'Statutory Verified' : 'Triage / Unverified'}
                </span>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-slate-500 font-mono">Status:</span>
                {approvalStatus === 'approved' ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Citizen Approved</span>
                  </span>
                ) : approvalStatus === 'edited' ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 border border-sky-300">
                    Citizen Edited
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-700">
                    AI Draft
                  </span>
                )}
              </div>
            </div>

            {/* Structured Complaint Context Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 bg-sky-50/50 border border-sky-100 rounded-lg text-xs">
              <div className="space-y-1">
                <span className="font-bold text-slate-700 flex items-center space-x-1">
                  <ClipboardList className="w-3.5 h-3.5 text-sky-600" />
                  <span>Incident Summary</span>
                </span>
                <p className="text-slate-600 leading-relaxed">{complaint.incident_summary}</p>
              </div>
              <div className="space-y-1">
                <span className="font-bold text-slate-700 flex items-center space-x-1">
                  <MapPin className="w-3.5 h-3.5 text-sky-600" />
                  <span>Confirmed Location</span>
                </span>
                <p className="text-slate-600 leading-relaxed">{complaint.location_description}</p>
              </div>
              <div className="space-y-1">
                <span className="font-bold text-slate-700 flex items-center space-x-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
                  <span>Requested Action</span>
                </span>
                <p className="text-slate-600 leading-relaxed">{complaint.requested_action}</p>
              </div>
            </div>

            {/* Subject Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                <span>Complaint Subject (Editable)</span>
                <span className="text-slate-400 font-normal">Review for clarity</span>
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (approvalStatus === 'draft' || approvalStatus === 'approved') {
                    setApprovalStatus('edited');
                  }
                }}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 font-medium shadow-sm"
              />
            </div>

            {/* Body Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                <span>Formal Complaint Body (Editable)</span>
                <span className="text-slate-400 font-normal">Edit or add citizen observations</span>
              </label>
              <textarea
                ref={bodyInputRef}
                rows={11}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  if (approvalStatus === 'draft' || approvalStatus === 'approved') {
                    setApprovalStatus('edited');
                  }
                }}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 font-sans leading-relaxed shadow-sm"
              />
            </div>

            {/* Missing Info Warnings */}
            {missingInfo.length > 0 && (
              <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-lg text-xs space-y-1">
                <span className="font-semibold text-amber-900 flex items-center space-x-1">
                  <Info className="w-3.5 h-3.5 text-amber-600" />
                  <span>Noted Information Gaps:</span>
                </span>
                <ul className="list-disc list-inside text-amber-800 space-y-0.5 pl-1">
                  {missingInfo.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Approved Alert Banner */}
            {approvalStatus === 'approved' && (
              <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-lg flex items-center justify-between text-emerald-900">
                <div className="flex items-center space-x-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" />
                  <div>
                    <h5 className="font-bold text-sm">Complaint Formally Approved by Citizen</h5>
                    <p className="text-xs text-emerald-700">
                      Draft ID: <span className="font-mono font-semibold">{complaintId}</span>. This verified complaint is now ready for copy or official submission.
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopy}
                  className="border-emerald-300 bg-emerald-100/50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold space-x-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Text'}</span>
                </Button>
              </div>
            )}

            {/* Action Bar */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleGenerate()}
                  disabled={isGenerating}
                  className="text-slate-600 hover:text-slate-900 text-xs space-x-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                  <span>Regenerate ({language.toUpperCase()})</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (approvalStatus === 'approved') {
                      setApprovalStatus('edited');
                    }
                    bodyInputRef.current?.focus();
                  }}
                  className="text-slate-600 hover:text-slate-900 text-xs space-x-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Complaint</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopy}
                  className="text-slate-600 hover:text-slate-900 text-xs space-x-1.5"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Complaint'}</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSaveDraft}
                  disabled={isSaving}
                  className="text-slate-600 hover:text-slate-900 text-xs space-x-1.5"
                >
                  {saveSuccess ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700 font-semibold">Saved!</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>{isSaving ? 'Saving...' : 'Save Draft'}</span>
                    </>
                  )}
                </Button>
              </div>

              <div>
                <Button
                  onClick={handleApprove}
                  disabled={isApproving || approvalStatus === 'approved'}
                  className={`text-xs font-bold shadow-sm space-x-1.5 ${
                    approvalStatus === 'approved'
                      ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {isApproving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Approving...</span>
                    </>
                  ) : approvalStatus === 'approved' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Approved</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Approve Complaint</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>

    {/* Phase 5: Verified Recipient Review & Gmail Dispatch */}
    {complaintId && (
      <div className="mt-6">
        <EmailReviewCard
          complaintId={complaintId}
          department={department || null}
          subject={subject}
          body={body}
          language={language}
          approvalStatus={approvalStatus}
          routingVerificationStatus={verificationStatus}
          requiresManualReview={requiresManualReview}
          onBackToEdit={() => {
            bodyInputRef.current?.scrollIntoView({ behavior: 'smooth' });
            bodyInputRef.current?.focus();
          }}
          onStatusChange={(newStatus) => {
            setApprovalStatus(newStatus);
          }}
        />
      </div>
    )}
  </>
  );
};
