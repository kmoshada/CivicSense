import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  MapPin,
  Sparkles,
  ShieldCheck,
  Copy,
  Check,
  ExternalLink,
  UploadCloud,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Loader2,
  AlertCircle,
  FileImage,
  Compass,
  CheckSquare,
  Circle,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Textarea, Select } from '../components/ui/Input';
import {
  CivicApi,
  ComplaintResponse,
  ImageAnalysisData,
  IncidentLocation,
  RouteIncidentResponse,
  analyzeIncidentImage,
  validateImageFile,
  formatApiError,
} from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { ImageAnalysisCard } from '../components/ImageAnalysisCard';
import { LocationPicker } from '../components/LocationPicker';
import { DepartmentRecommendationCard } from '../components/DepartmentRecommendationCard';
import { ComplaintEditor } from '../components/ComplaintEditor';
import { useSiteContent } from '../hooks/useSiteContent';

interface IncidentCategoryOption {
  id: string;
  label: string;
}

export const ReportIncidentPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Form State
  const [category, setCategory] = useState('');
  const [notes, setNotes] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const {
    content: categoryContent,
    loading: categoriesLoading,
    error: categoriesError,
  } = useSiteContent<{ items: IncidentCategoryOption[] }>('incident_categories');
  const {
    content: reportGuidance,
    loading: reportGuidanceLoading,
    error: reportGuidanceError,
  } = useSiteContent<{ private_case_label: string }>('report_guidance');

  // Location State
  const [incidentLocation, setIncidentLocation] = useState<IncidentLocation>({
    latitude: 0,
    longitude: 0,
    road_name: '',
    landmark: '',
    citizen_confirmed: false,
    confirmation_timestamp: undefined,
  });

  // Image Upload State
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Gemini AI Analysis State
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<ImageAnalysisData | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isAiApplied, setIsAiApplied] = useState(false);

  // Statutory Routing & Complaint State
  const [routingResult, setRoutingResult] = useState<RouteIncidentResponse | null>(null);
  const [complaint, setComplaint] = useState<ComplaintResponse | null>(null);
  const [activeLang] = useState<'en' | 'si'>('en');
  const [isEvaluatingJurisdiction, setIsEvaluatingJurisdiction] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [handoffSuccess, setHandoffSuccess] = useState(false);
  const [handoffRef, setHandoffRef] = useState<string>('');
  const { toast } = useToast();

  const categoryLabel = categoryContent?.items.find((item) => item.id === category)?.label ?? category;

  useEffect(() => {
    if (!category && categoryContent?.items.length) {
      setCategory(categoryContent.items[0].id);
    }
  }, [category, categoryContent]);

  // Image File Handling
  const handleFileSelection = (file: File) => {
    const err = validateImageFile(file);
    if (err) {
      setAiError(err);
      toast.error(err, { title: 'Invalid Image' });
      return;
    }
    setAiError(null);
    setSelectedImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    setAiAnalysis(null);
    setIsAiApplied(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelection(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setPreviewUrl(null);
    setAiAnalysis(null);
    setAiError(null);
    setIsAiApplied(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAnalyzeImage = async () => {
    if (!selectedImage) {
      const err = 'Please upload or select an image file first.';
      setAiError(err);
      toast.warning(err, { title: 'Image Required' });
      return;
    }

    setIsAiAnalyzing(true);
    setAiError(null);

    try {
      const response = await analyzeIncidentImage(selectedImage);
      if (response.success && response.analysis) {
        setAiAnalysis(response.analysis);
        toast.success(
          `AI Visual Evidence Verified: ${response.analysis.incident_category.replace('_', ' ')} (${Math.round(
            response.analysis.confidence * 100
          )}% confidence).`,
          { title: 'Photo Analyzed' }
        );
      } else {
        const err = 'Unexpected response format received from image analyzer.';
        setAiError(err);
        toast.error(err, { title: 'Analysis Error' });
      }
    } catch (err: any) {
      const msg = formatApiError(err);
      setAiError(msg);
      toast.error(msg, { title: 'Photo Analysis Failed' });
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  const handleApplyAiSuggestions = (params: {
    category: string;
    isPrivate: boolean;
    description: string;
    severity: string;
  }) => {
    setCategory(params.category);
    setIsPrivate(params.isPrivate);
    setNotes((prev) =>
      prev ? `${prev}\n\n[Visual Evidence]: ${params.description}` : params.description
    );
    setIsAiApplied(true);
    toast.info('Applied AI suggestions to your incident details.', {
      title: 'Details Updated',
    });
  };

  const handleEvaluateWithParams = async (
    targetCategory: string,
    targetIsPrivate: boolean,
    targetLocation: IncidentLocation,
    targetNotes = notes
  ) => {
    if (!targetLocation.citizen_confirmed) {
      toast.warning('Select and confirm the incident location before routing.', {
        title: 'Location Confirmation Required',
      });
      return;
    }

    setIsEvaluatingJurisdiction(true);
    setHandoffSuccess(false);

    try {
      const caseType = targetIsPrivate ? 'personal' : 'public';

      const response = await CivicApi.routeIncident({
        incident_category: targetCategory,
        case_type: caseType,
        location: targetLocation,
      });

      setRoutingResult(response);
      if (response.recommended_department) {
        toast.info(
          `Routed to ${response.recommended_department.name} (${response.routing_reason || 'Statutory Mandate'}).`,
          { title: 'Responsible Authority Found' }
        );
      }

      if (
        response.recommended_department &&
        response.verification_status === 'verified' &&
        response.routing_status === 'routed'
      ) {
        const authorityEmail =
          response.recommended_department.official_email ||
          response.recommended_department.contact_email;
        if (!authorityEmail) {
          setComplaint(null);
          toast.warning('The selected department has no verified complaint email configured.', {
            title: 'Department Contact Unavailable',
          });
          return;
        }
        const fullLocationText = `${targetLocation.road_name || 'Road'}${
          targetLocation.landmark ? ', ' + targetLocation.landmark : ''
        } (${targetLocation.latitude.toFixed(4)}°N, ${targetLocation.longitude.toFixed(4)}°E)`;

        const comp = await CivicApi.generateComplaint({
          incident_type: targetCategory,
          location: fullLocationText,
          authority_name: response.recommended_department.name,
          authority_email: authorityEmail,
          description: targetNotes,
          severity: 'High',
        });
        setComplaint(comp);
      } else {
        setComplaint(null);
      }

      // Smoothly scroll results into view on smaller viewports
      setTimeout(() => {
        if (window.innerWidth < 1024) {
          resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } catch (err) {
      console.error('Deterministic routing error:', err);
      toast.error(formatApiError(err), { title: 'Routing Error' });
    } finally {
      setIsEvaluatingJurisdiction(false);
    }
  };

  const handleEvaluate = () => {
    if (!reportGuidance) {
      toast.error(reportGuidanceError || 'Report guidance is unavailable. Try again after it loads.', {
        title: 'Report Guidance Unavailable',
      });
      return;
    }
    if (!category) {
      toast.warning('Select an incident category before routing.', { title: 'Category Required' });
      return;
    }
    handleEvaluateWithParams(category, isPrivate, incidentLocation);
  };

  const handleApproveHandoff = async () => {
    const citizenName = user?.displayName || user?.email;
    if (!citizenName) {
      toast.error('Your account profile must include a name or email before submitting a report.', {
        title: 'Account Details Required',
      });
      return;
    }

    try {
      const fullLocationText = `${incidentLocation.road_name || 'Road'}${
        incidentLocation.landmark ? ', ' + incidentLocation.landmark : ''
      }`;

      const dept = routingResult?.recommended_department;

      const record = await CivicApi.createIncident({
        title: `${categoryLabel} - ${incidentLocation.road_name || 'Incident'}`,
        category,
        description: notes,
        location: fullLocationText,
        coordinates: `${incidentLocation.latitude.toFixed(4)}° N, ${incidentLocation.longitude.toFixed(4)}° E`,
        severity: 'High',
        is_private_property: isPrivate,
        ...(dept?.id ? { target_authority_id: dept.id } : {}),
        ...(dept?.name ? { target_authority_name: dept.name } : {}),
        ...(dept?.official_email || dept?.contact_email
          ? { target_authority_email: dept.official_email || dept.contact_email }
          : {}),
        citizen_name: citizenName,
        ...(user?.phoneNumber ? { citizen_phone: user.phoneNumber } : {}),
        ...(user?.email ? { citizen_email: user.email } : {}),
      });

      setHandoffRef(record.reference_id);
      setHandoffSuccess(true);
      toast.success(
        `Incident report recorded! Reference ID: ${record.reference_id}`,
        { title: 'Report Submitted' }
      );
    } catch (err) {
      console.error('Handoff error:', err);
      toast.error(formatApiError(err), { title: 'Submission Failed' });
    }
  };

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    toast.info('Copied reference ID to clipboard.', { title: 'Clipboard' });
    setTimeout(() => setIsCopied(false), 2000);
  };

  const getMailtoLink = () => {
    if (!routingResult || !routingResult.recommended_department || !complaint) return '#';
    const email = (
      routingResult.recommended_department.official_email ||
      routingResult.recommended_department.contact_email ||
      ''
    )
      .split(',')[0]
      .trim();
    const subject = encodeURIComponent(
      `URGENT STATUTORY NOTICE: ${categoryLabel} - ${incidentLocation.road_name || 'Location'} [${complaint.reference_id}]`
    );
    const body = encodeURIComponent(activeLang === 'en' ? complaint.complaint_en : complaint.complaint_si);
    return `mailto:${email}?subject=${subject}&body=${body}`;
  };

  // Live step statuses
  const step1Done = Boolean(selectedImage && (isAiApplied || aiAnalysis));
  const step2Done = Boolean(incidentLocation.citizen_confirmed);
  const step3Done = Boolean(routingResult);
  const step4Done = Boolean(handoffSuccess);

  const steps = [
    { num: 1, label: 'Photo Evidence', sub: 'Optional AI help', done: step1Done, active: !step2Done },
    { num: 2, label: 'Confirm Location', sub: 'Pin & road type', done: step2Done, active: !step2Done },
    { num: 3, label: 'Verify Authority', sub: 'Statutory routing', done: step3Done, active: step2Done && !step3Done },
    { num: 4, label: 'Review & Send', sub: 'Citizen approval', done: step4Done, active: step3Done && !step4Done },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-8">
      {/* Header & Progress Stepper */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Report a Public Incident
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Follow the steps below to identify the responsible authority and draft an official complaint.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-teal-50 border border-teal-200/80 text-teal-800 text-xs font-semibold self-start sm:self-auto">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
            <span>Nothing is sent without your approval</span>
          </div>
        </div>

        {/* Guided 4-Step Progress Bar */}
        <div className="bg-white rounded-2xl border border-slate-200/85 shadow-civic p-3 sm:p-4">
          <ol className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {steps.map((s) => (
              <li
                key={s.num}
                className={`flex items-center gap-3 p-2.5 rounded-xl border transition-colors ${
                  s.done
                    ? 'bg-emerald-50/70 border-emerald-200/80'
                    : s.active
                    ? 'bg-brand-50/60 border-brand-200/80'
                    : 'bg-slate-50/60 border-slate-200/60'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    s.done
                      ? 'bg-emerald-600 text-white'
                      : s.active
                      ? 'bg-brand-700 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {s.done ? <Check className="w-4 h-4" /> : s.num}
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">{s.label}</p>
                  <p className="text-[11px] text-slate-500 truncate">{s.sub}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Guided Input Steps */}
        <div className="lg:col-span-6 space-y-5">
          {/* Step 1: Visual Evidence & AI Analysis */}
          <Card>
            <CardHeader className="pb-3.5 border-b border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-bold flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center text-xs font-extrabold">
                    1
                  </span>
                  <span>Photo Evidence &amp; AI Assist</span>
                </CardTitle>
                <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                  Optional
                </span>
              </div>
              <CardDescription>
                Add a photo (JPG, PNG, WEBP up to 10MB) to let Gemini describe visible damage and suggest a category.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                className={`relative border-2 border-dashed rounded-2xl p-5 text-center transition-all ${
                  isDragOver
                    ? 'border-brand-500 bg-brand-50/60 scale-[1.01]'
                    : previewUrl
                    ? 'border-slate-200 bg-slate-50/60'
                    : 'border-slate-300 hover:border-brand-400 hover:bg-brand-50/20'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileInputChange}
                  className="hidden"
                  id="incident-file-input"
                />

                {previewUrl ? (
                  <div className="space-y-3">
                    <div className="relative inline-block max-w-full">
                      <img
                        src={previewUrl}
                        alt="Incident Evidence Preview"
                        className="max-h-52 rounded-xl object-contain mx-auto shadow-sm border border-slate-200"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs px-3 py-2 bg-white rounded-xl border border-slate-200">
                      <div className="flex items-center gap-2 truncate">
                        <FileImage className="w-4 h-4 text-brand-600 shrink-0" />
                        <span className="truncate font-semibold text-slate-800">{selectedImage?.name}</span>
                        <span className="text-slate-400 font-mono text-[11px]">
                          ({((selectedImage?.size || 0) / (1024 * 1024)).toFixed(2)} MB)
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-brand-700 hover:bg-slate-100 transition-colors"
                          title="Replace Image"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Remove Image"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="incident-file-input"
                    className="block py-4 space-y-2.5 cursor-pointer"
                  >
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center">
                      <UploadCloud className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Drop a photo here, or{' '}
                        <span className="text-brand-700 underline underline-offset-2">browse files</span>
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Supports JPG, PNG, WEBP up to 10 MB
                      </p>
                    </div>
                  </label>
                )}
              </div>

              {aiError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs sm:text-sm text-rose-800 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-rose-900">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>Photo Analysis Error</span>
                  </div>
                  <p className="leading-relaxed">{aiError}</p>
                </div>
              )}

              {selectedImage && !aiAnalysis && (
                <Button
                  type="button"
                  variant="primary"
                  className="w-full"
                  onClick={handleAnalyzeImage}
                  disabled={isAiAnalyzing}
                >
                  {isAiAnalyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Analyzing photo with Gemini...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Analyze Photo with Gemini AI</span>
                    </>
                  )}
                </Button>
              )}

              {aiAnalysis && (
                <ImageAnalysisCard
                  analysis={aiAnalysis}
                  categories={categoryContent?.items ?? []}
                  onApply={handleApplyAiSuggestions}
                  onClear={() => {
                    setAiAnalysis(null);
                    setIsAiApplied(false);
                  }}
                  isApplied={isAiApplied}
                />
              )}
            </CardContent>
          </Card>

          {/* Step 2: Location Confirmation */}
          <Card>
            <CardHeader className="pb-3.5 border-b border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-bold flex items-center gap-2.5">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold ${
                      step2Done
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-teal-50 text-teal-700'
                    }`}
                  >
                    {step2Done ? <Check className="w-4 h-4" /> : '2'}
                  </span>
                  <span>Confirm Incident Location</span>
                </CardTitle>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                    step2Done
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-teal-50 text-teal-700 border-teal-200'
                  }`}
                >
                  {step2Done ? 'Confirmed' : 'Required'}
                </span>
              </div>
              <CardDescription>
                Pin the spot on the map, add the road or landmark, and confirm the location so we route accurately.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <LocationPicker value={incidentLocation} onChange={setIncidentLocation} />
            </CardContent>
          </Card>

          {/* Step 3: Details & Statutory Routing */}
          <Card>
            <CardHeader className="pb-3.5 border-b border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-bold flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center text-xs font-extrabold">
                    3
                  </span>
                  <span>Incident Details &amp; Authority Match</span>
                </CardTitle>
                <span className="text-xs font-semibold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full border border-brand-200">
                  Required
                </span>
              </div>
              <CardDescription>
                Choose the issue type, add any helpful details, and find the responsible government department.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-semibold text-slate-800 block">
                  Incident Category
                </label>
                <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {(categoryContent?.items ?? []).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </Select>
                {categoriesLoading && (
                  <p className="text-xs text-slate-500">Loading incident categories...</p>
                )}
                {categoriesError && (
                  <p role="alert" className="text-xs text-rose-700">
                    {categoriesError}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-semibold text-slate-800 block">
                  Observation Notes
                </label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Describe the issue, safety risks, traffic impact, or nearby landmarks..."
                />
              </div>

              {/* Private Property Demarcation Checkbox */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/90">
                {reportGuidance ? (
                  <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={isPrivate}
                      onChange={(e) => setIsPrivate(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded text-brand-700 focus:ring-brand-600 border-slate-300"
                    />
                    <span className="leading-relaxed">{reportGuidance.private_case_label}</span>
                  </label>
                ) : reportGuidanceError ? (
                  <p role="alert" className="text-xs text-rose-700">
                    {reportGuidanceError}
                  </p>
                ) : (
                  <p className="text-xs text-slate-500">Loading report guidance...</p>
                )}
              </div>

              <Button
                variant="secondary"
                size="lg"
                className="w-full"
                onClick={handleEvaluate}
                disabled={isEvaluatingJurisdiction || reportGuidanceLoading || !reportGuidance}
              >
                {isEvaluatingJurisdiction ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Checking Statutory Jurisdiction...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Find Responsible Authority</span>
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Authority Recommendation & Complaint Draft */}
        <div ref={resultsRef} className="lg:col-span-6 space-y-5 lg:sticky lg:top-6">
          {routingResult ? (
            <div className="space-y-5 animate-fade-in">
              <DepartmentRecommendationCard
                routing={routingResult}
                onSelectAlternative={(alt) => {
                  setRoutingResult({
                    ...routingResult,
                    recommended_department: alt,
                  });
                }}
              />

              {routingResult.routing_status !== 'personal_case' && (
                <ComplaintEditor
                  incidentCategory={category}
                  caseType={isPrivate ? 'personal' : aiAnalysis?.case_type || 'public'}
                  aiDescription={aiAnalysis?.description || notes}
                  incidentDetails={notes}
                  visibleEvidence={aiAnalysis?.visible_evidence || []}
                  severity={aiAnalysis?.severity || 'medium'}
                  location={incidentLocation}
                  department={routingResult.recommended_department}
                  routingReason={routingResult.routing_reason}
                  requiresManualReview={routingResult.requires_manual_review}
                  routingVerificationStatus={routingResult.verification_status}
                  onComplaintApproved={(_approved) => {
                    handleApproveHandoff();
                  }}
                />
              )}

              {handoffSuccess && (
                <div className="p-5 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-950 space-y-3 animate-fade-in shadow-civic">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-base font-bold text-emerald-950">
                        Report Approved &amp; Recorded!
                      </p>
                      <p className="text-sm text-emerald-800">
                        Your tracking reference code is ready. Save it to follow progress anytime.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-emerald-200">
                    <span className="font-mono text-sm font-bold text-emerald-950">{handoffRef}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => copyText(handoffRef)}
                      className="border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Copied' : 'Copy Code'}</span>
                    </Button>
                  </div>

                  <div className="pt-1 flex flex-wrap items-center gap-2.5">
                    <Button variant="outline" size="sm" onClick={() => navigate('/my-reports')}>
                      <span>View in My Reports</span>
                    </Button>
                    <a
                      href={getMailtoLink()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-xs text-white font-semibold transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open in Mail Client</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Card className="p-6 sm:p-8 border-dashed border-2 border-slate-200/90 bg-white/80 space-y-6">
              <div className="text-center space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto">
                  <Compass className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  Authority Match &amp; Draft Preview
                </h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                  Complete the steps on the left and click <strong className="text-slate-700">Find Responsible Authority</strong> to see the legally mandated department and generate your bilingual complaint.
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Readiness Checklist
                </p>
                <ul className="space-y-2.5 text-sm">
                  <li className="flex items-center gap-2.5 text-slate-700">
                    {selectedImage ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                    )}
                    <span>
                      Photo uploaded{' '}
                      <span className="text-xs text-slate-400">(optional, recommended)</span>
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5 text-slate-700">
                    {step2Done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <span className={step2Done ? 'font-medium text-emerald-800' : 'font-medium text-slate-800'}>
                      Location pinned &amp; confirmed <span className="text-xs text-slate-400">(required)</span>
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5 text-slate-700">
                    {category ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <span>
                      Incident category selected{categoryLabel ? `: ${categoryLabel}` : ''}
                    </span>
                  </li>
                </ul>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
