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
  ArrowRight,
  Compass,
  CheckSquare
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Input, Textarea, Select } from '../components/ui/Input';
import {
  CivicApi,
  AuthorityRoutingResult,
  ComplaintResponse,
  ImageAnalysisData,
  IncidentLocation,
  RouteIncidentResponse,
  Department,
  analyzeIncidentImage,
  validateImageFile,
  formatApiError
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

interface ReportPreset {
  id: string;
  label: string;
  category: string;
  case_type: 'public' | 'personal' | 'uncertain';
  notes: string;
  location: {
    latitude: number;
    longitude: number;
    road_name: string;
    landmark: string;
  };
}

interface ReportPresetsContent {
  default_location: {
    latitude: number;
    longitude: number;
    road_name: string;
    landmark: string;
  };
  items: ReportPreset[];
}

export const ReportIncidentPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [category, setCategory] = useState('');
  const [notes, setNotes] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const {
    content: categoryContent,
    loading: categoriesLoading,
    error: categoriesError,
  } =
    useSiteContent<{ items: IncidentCategoryOption[] }>('incident_categories');
  const {
    content: reportPresets,
    loading: reportPresetsLoading,
    error: reportPresetsError,
  } = useSiteContent<ReportPresetsContent>('report_presets');
  const {
    content: reportGuidance,
    loading: reportGuidanceLoading,
    error: reportGuidanceError,
  } = useSiteContent<{ private_case_label: string }>('report_guidance');

  // Phase 3 Location State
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

  // Gemini AI Analysis State (Phase 2)
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<ImageAnalysisData | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isAiApplied, setIsAiApplied] = useState(false);

  // Phase 3 Deterministic Routing State
  const [routingResult, setRoutingResult] = useState<RouteIncidentResponse | null>(null);
  const [complaint, setComplaint] = useState<ComplaintResponse | null>(null);
  const [activeLang, setActiveLang] = useState<'en' | 'si'>('en');
  const [isEvaluatingJurisdiction, setIsEvaluatingJurisdiction] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [handoffSuccess, setHandoffSuccess] = useState(false);
  const [handoffRef, setHandoffRef] = useState<string>('');
  const { toast } = useToast();

  const categoryLabel = categoryContent?.items.find((item) => item.id === category)?.label ?? category;

  useEffect(() => {
    const defaultLocation = reportPresets?.default_location;
    if (defaultLocation && incidentLocation.latitude === 0 && incidentLocation.longitude === 0) {
      setIncidentLocation({
        ...defaultLocation,
        citizen_confirmed: false,
      });
    }
  }, [reportPresets, incidentLocation.latitude, incidentLocation.longitude]);

  useEffect(() => {
    if (!category && categoryContent?.items.length) {
      setCategory(categoryContent.items[0].id);
    }
  }, [category, categoryContent]);

  const applyPreset = (preset: ReportPreset) => {
    setHandoffSuccess(false);
    setAiAnalysis(null);
    setAiError(null);
    setIsAiApplied(false);
    setSelectedImage(null);
    setPreviewUrl(null);

    setCategory(preset.category);
    setIsPrivate(preset.case_type === 'personal');
    setNotes(preset.notes);
    setIncidentLocation({
      ...preset.location,
      citizen_confirmed: true,
      confirmation_timestamp: new Date().toISOString(),
    });

    // Trigger statutory routing evaluation
    const confirmedLocation = {
      ...preset.location,
      citizen_confirmed: true,
      confirmation_timestamp: new Date().toISOString(),
    };
    handleEvaluateWithParams(preset.category, preset.case_type === 'personal', confirmedLocation, preset.notes);
  };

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

  // Trigger Backend Gemini Multimodal Vision Inference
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
          `AI Visual Evidence Verified: ${response.analysis.incident_category.replace('_', ' ')} (${Math.round(response.analysis.confidence * 100)}% confidence).`,
          { title: 'Gemini Vision Verified' }
        );
      } else {
        const err = 'Unexpected response format received from image analyzer.';
        setAiError(err);
        toast.error(err, { title: 'Analysis Error' });
      }
    } catch (err: any) {
      const msg = formatApiError(err);
      setAiError(msg);
      toast.error(msg, { title: 'Gemini Analysis Failed' });
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  // Citizen Confirmation: Apply AI suggestions to form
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
    toast.info('Applied AI classification, category, and visual notes to report form.', {
      title: 'AI Calibration Applied'
    });
  };

  // Deterministic Statutory Routing Execution
  const handleEvaluateWithParams = async (
    targetCategory: string,
    targetIsPrivate: boolean,
    targetLocation: IncidentLocation,
    targetNotes = notes
  ) => {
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
          `Statutory Routing: Handled by ${response.recommended_department.name} (${response.routing_reason || 'Statutory Mandate'}).`,
          { title: 'Jurisdiction Determined' }
        );
      }

      // If routed to a verified authority, draft formal complaint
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

  // Citizen Approves Dispatch to Civic Ledger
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
        ...((dept?.official_email || dept?.contact_email)
          ? { target_authority_email: dept.official_email || dept.contact_email }
          : {}),
        citizen_name: citizenName,
        ...(user?.phoneNumber ? { citizen_phone: user.phoneNumber } : {}),
        ...(user?.email ? { citizen_email: user.email } : {}),
      });

      setHandoffRef(record.reference_id);
      setHandoffSuccess(true);
      toast.success(
        `Incident report recorded in civic ledger! Reference ID: ${record.reference_id}`,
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
    ).split(',')[0].trim();
    const subject = encodeURIComponent(
      `URGENT STATUTORY NOTICE: ${categoryLabel} - ${incidentLocation.road_name || 'Location'} [${complaint.reference_id}]`
    );
    const body = encodeURIComponent(activeLang === 'en' ? complaint.complaint_en : complaint.complaint_si);
    return `mailto:${email}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Page Title & Status */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Report Public Incident</h1>
        <p className="text-xs text-slate-500">
          Upload photo evidence, calibrate location coordinates, and run deterministic statutory department routing.
        </p>
      </div>

      {/* Database-Configured Report Presets */}
      <Card className="bg-sky-50 text-slate-800 border border-sky-100 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-teal-700 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Saved report presets</span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Choose a configured preset to prefill the incident form.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {reportPresetsLoading && <span className="text-xs text-slate-500">Loading presets...</span>}
            {reportPresetsError && <span role="alert" className="text-xs text-red-700">{reportPresetsError}</span>}
            {(reportPresets?.items ?? []).map((preset) => (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset)}
                className="text-xs px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold transition flex items-center space-x-1.5 shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5 text-brand-200" />
                <span>{preset.label}</span>
              </button>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Image Upload, Location Picker & Form (6 cols) */}
        <div className="lg:col-span-6 space-y-5">
          {/* Section 1: Visual Evidence & Gemini Analysis */}
          <Card className="border border-slate-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold flex items-center space-x-2">
                  <Camera className="w-4 h-4 text-brand-600" />
                  <span>1. Photo Evidence & Gemini AI</span>
                </CardTitle>
                <span className="text-[11px] font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full border border-brand-200">
                  Multimodal Vision
                </span>
              </div>
              <CardDescription className="text-xs">
                Upload photo evidence (JPG, PNG, WEBP max 10MB) to analyze damage and boundary context.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              {/* Drag and Drop Zone / File Input */}
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                className={`relative border-2 border-dashed rounded-xl p-4 text-center transition-all ${
                  isDragOver
                    ? 'border-brand-500 bg-brand-50/50 scale-[1.01]'
                    : previewUrl
                    ? 'border-slate-200 bg-slate-50/50'
                    : 'border-slate-300 hover:border-brand-400 hover:bg-slate-50/50'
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
                        className="max-h-44 rounded-lg object-contain mx-auto shadow-sm border border-slate-200"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs px-2 py-1.5 bg-white rounded-lg border border-slate-200">
                      <div className="flex items-center space-x-2 truncate">
                        <FileImage className="w-4 h-4 text-brand-600 flex-shrink-0" />
                        <span className="truncate font-medium text-slate-700">
                          {selectedImage?.name}
                        </span>
                        <span className="text-slate-400 font-mono text-[11px]">
                          ({((selectedImage?.size || 0) / (1024 * 1024)).toFixed(2)} MB)
                        </span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="p-1 text-slate-500 hover:text-brand-600 transition"
                          title="Replace Image"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="p-1 text-slate-500 hover:text-red-600 transition"
                          title="Remove Image"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-3 space-y-1.5">
                    <div className="w-10 h-10 mx-auto rounded-full bg-brand-50 flex items-center justify-center text-brand-600">
                      <UploadCloud className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        Drag & drop photo evidence here, or{' '}
                        <label
                          htmlFor="incident-file-input"
                          className="text-brand-600 hover:text-brand-700 underline cursor-pointer"
                        >
                          browse files
                        </label>
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Supports JPG, JPEG, PNG, WEBP (Max 10 MB)
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Validation or Server Error Message */}
              {aiError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 space-y-1">
                  <div className="flex items-center space-x-1.5 font-bold text-red-800">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
                    <span>Analysis Error</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">{aiError}</p>
                </div>
              )}

              {/* Analyze Image Button */}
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
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      <span>Analyzing Visual Evidence with Gemini...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      <span>Analyze Image with Gemini</span>
                    </>
                  )}
                </Button>
              )}

              {/* Analysis Results Display */}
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

          {/* Section 2: Phase 3 Interactive Location Confirmation */}
          <Card className="border border-slate-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-teal-600" />
                  <span>2. Location Confirmation & Road Classification</span>
                </CardTitle>
                <span className="text-[11px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                  Interactive Map
                </span>
              </div>
              <CardDescription className="text-xs">
                Pick precise coordinates, declare road hierarchy, and confirm location before statutory routing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              {reportPresetsLoading ? (
                <p className="text-sm text-slate-500">Loading default location settings...</p>
              ) : reportPresetsError ? (
                <p role="alert" className="text-sm text-red-700">{reportPresetsError}</p>
              ) : incidentLocation.latitude === 0 && incidentLocation.longitude === 0 ? (
                <p className="text-sm text-slate-500">Loading the configured default location...</p>
              ) : (
                <LocationPicker value={incidentLocation} onChange={setIncidentLocation} />
              )}
            </CardContent>
          </Card>

          {/* Section 3: Context & Statutory Evaluation Trigger */}
          <Card className="border border-slate-200 shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold flex items-center space-x-2">
                <CheckSquare className="w-4 h-4 text-brand-600" />
                <span>3. Citizen Review & Statutory Verification</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Review calibrated parameters and trigger deterministic statutory routing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Incident Category
                </label>
                <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {(categoryContent?.items ?? []).map((item) => (
                    <option key={item.id} value={item.id}>{item.label}</option>
                  ))}
                </Select>
                {categoriesLoading && <p className="text-xs text-slate-500 mt-1">Loading incident categories...</p>}
                {categoriesError && <p role="alert" className="text-xs text-red-700 mt-1">{categoriesError}</p>}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Citizen Observation Notes
                </label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Describe damage, traffic impact, and boundary observations..."
                />
              </div>

              {/* Private Property Demarcation Checkbox */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                {reportGuidance ? (
                  <label className="flex items-center space-x-2.5 cursor-pointer text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={isPrivate}
                      onChange={(e) => setIsPrivate(e.target.checked)}
                      className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 border-slate-300"
                    />
                    <span>{reportGuidance.private_case_label}</span>
                  </label>
                ) : reportGuidanceError ? (
                  <p role="alert" className="text-xs text-red-700">{reportGuidanceError}</p>
                ) : (
                  <p className="text-xs text-slate-500">Loading report guidance...</p>
                )}
              </div>

              <Button
                variant="primary"
                className="w-full bg-teal-600 hover:bg-teal-700"
                onClick={handleEvaluate}
                disabled={isEvaluatingJurisdiction || reportGuidanceLoading || !reportGuidance}
              >
                {isEvaluatingJurisdiction ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    <span>Evaluating Statutory Jurisdiction...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 mr-1.5" />
                    <span>Verify Statutory Department Routing</span>
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right Output Column: Authority Jurisdiction, Legal Basis & Complaint (6 cols) */}
        <div className="lg:col-span-6 space-y-5">
          {routingResult ? (
            <div className="space-y-4">
              {/* Department Recommendation Card */}
              <DepartmentRecommendationCard
                routing={routingResult}
                onSelectAlternative={(alt) => {
                  // Switch recommended department if citizen inspects alternative
                  setRoutingResult({
                    ...routingResult,
                    recommended_department: alt,
                  });
                }}
              />

              {/* Phase 4: AI-Powered Multilingual Complaint Editor */}
              {routingResult.routing_status !== 'personal_case' && (
                <ComplaintEditor
                  incidentCategory={category}
                  caseType={isPrivate ? 'personal' : (aiAnalysis?.case_type || 'public')}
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

              {/* Handoff Success Confirmation */}
              {handoffSuccess && (
                <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-950 space-y-2 animate-fade-in shadow-sm">
                  <p className="text-sm font-bold text-emerald-900 flex items-center space-x-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>Report Approved & Logged in Civic Ledger!</span>
                  </p>
                  <p className="text-xs text-emerald-800">
                    Statutory Tracking Reference: <strong className="font-mono bg-emerald-100/80 px-2 py-0.5 rounded text-emerald-950 font-bold">{handoffRef}</strong>.
                  </p>
                  <div className="pt-1 flex items-center space-x-2">
                    <Button variant="outline" size="sm" onClick={() => navigate('/my-reports')} className="text-xs">
                      <span>View in My Reports</span>
                    </Button>
                    <a
                      href={getMailtoLink()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-xs text-white font-medium transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5 mr-1" />
                      <span>Open in Mail Client</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Card className="p-12 text-center space-y-3 text-slate-400 border-dashed">
              <Compass className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-semibold text-slate-700">Awaiting Incident Evaluation</h3>
              <p className="text-xs max-w-sm mx-auto">
                Calibrate incident location and photo evidence on the left, or click one of the benchmark scenarios above to trigger statutory authority routing.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
