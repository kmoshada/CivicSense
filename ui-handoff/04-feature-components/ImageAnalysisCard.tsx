import React, { useState } from 'react';
import {
  Sparkles,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Check,
  Edit2,
  Info,
  ArrowRight,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from './ui/Card';
import { Button } from './ui/Button';
import {
  ImageAnalysisData,
  IncidentCategory,
  CaseType,
  ImageSeverity
} from '../services/imageAnalysis';

interface ImageAnalysisCardProps {
  analysis: ImageAnalysisData;
  onApply: (params: {
    category: string;
    isPrivate: boolean;
    description: string;
    severity: string;
  }) => void;
  onClear: () => void;
  isApplied: boolean;
}

// Mapping from AI snake_case categories to CivicSense standard form categories
const CATEGORY_MAP: Record<IncidentCategory, string> = {
  road_damage: 'Road Infrastructure',
  water_leak: 'Water & Sanitation',
  garbage: 'Municipal Waste & Sanitation',
  streetlight: 'Energy & Power',
  drainage: 'Drainage & Flood Mitigation',
  pollution: 'Environmental Pollution',
  infrastructure_damage: 'Public Infrastructure',
  other: 'General Public Hazard',
  unknown: 'Unclassified Incident',
};

export const ImageAnalysisCard: React.FC<ImageAnalysisCardProps> = ({
  analysis,
  onApply,
  onClear,
  isApplied,
}) => {
  // Citizen correction state
  const [selectedCategory, setSelectedCategory] = useState<string>(
    CATEGORY_MAP[analysis.incident_category] || 'Road Infrastructure'
  );
  const [selectedCaseType, setSelectedCaseType] = useState<CaseType>(analysis.case_type);
  const [isEditing, setIsEditing] = useState(false);

  const confidencePct = Math.round((analysis.confidence || 0) * 100);

  const getCaseTypeBadge = (caseType: CaseType) => {
    switch (caseType) {
      case 'public':
        return {
          bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          dot: 'bg-emerald-500',
          label: 'Public Infrastructure',
          icon: ShieldCheck,
        };
      case 'personal':
        return {
          bg: 'bg-purple-50 text-purple-800 border-purple-200',
          dot: 'bg-purple-500',
          label: 'Personal Property (Private Case)',
          icon: ShieldAlert,
        };
      case 'uncertain':
      default:
        return {
          bg: 'bg-amber-50 text-amber-800 border-amber-200',
          dot: 'bg-amber-500',
          label: 'Boundary Uncertain (Requires Inspection)',
          icon: AlertTriangle,
        };
    }
  };

  const getSeverityBadge = (severity: ImageSeverity) => {
    switch (severity) {
      case 'high':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'medium':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'low':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const caseBadge = getCaseTypeBadge(selectedCaseType);
  const CaseIcon = caseBadge.icon;

  const handleApplyClick = () => {
    const isPrivate = selectedCaseType === 'personal';
    onApply({
      category: selectedCategory,
      isPrivate,
      description: analysis.description,
      severity: analysis.severity === 'high' ? 'High' : analysis.severity === 'low' ? 'Low' : 'Moderate',
    });
  };

  return (
    <Card className="border border-brand-200 shadow-md bg-gradient-to-b from-white to-brand-50/20 overflow-hidden transition-all">
      {/* Top Banner: Mandatory AI Transparency Label */}
      <div className="bg-gradient-to-r from-brand-900 to-slate-900 px-4 py-2.5 text-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-brand-300 animate-pulse" />
          <span className="text-xs font-bold tracking-wide">Gemini Vision AI Analysis</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-400/20 text-amber-300 border border-amber-400/40">
            <Info className="w-3 h-3" />
            <span>AI Evidence — Citizen Confirmation Required</span>
          </span>
          <span className="text-[11px] font-mono text-brand-200 bg-brand-800/60 px-2 py-0.5 rounded">
            {confidencePct}% Confidence
          </span>
        </div>
      </div>

      <CardContent className="p-4 space-y-4">
        {/* Visual Description */}
        <div>
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1 flex items-center space-x-1.5">
            <Eye className="w-3.5 h-3.5 text-brand-600" />
            <span>Visible Evidence Description</span>
          </h4>
          <p className="text-xs text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
            {analysis.description}
          </p>
        </div>

        {/* Classification Badges & Citizen Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Category */}
          <div className="p-2.5 bg-white rounded-lg border border-slate-200">
            <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Incident Category</div>
            <div className="text-xs font-bold text-slate-900 truncate">
              {selectedCategory}
            </div>
          </div>

          {/* Case Type */}
          <div className={`p-2.5 rounded-lg border ${caseBadge.bg}`}>
            <div className="text-[10px] uppercase font-bold opacity-75 mb-1">Jurisdiction Boundary</div>
            <div className="text-xs font-bold flex items-center space-x-1.5 truncate">
              <CaseIcon className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{caseBadge.label}</span>
            </div>
          </div>

          {/* Severity */}
          <div className={`p-2.5 rounded-lg border ${getSeverityBadge(analysis.severity)}`}>
            <div className="text-[10px] uppercase font-bold opacity-75 mb-1">Visual Severity</div>
            <div className="text-xs font-bold uppercase tracking-wider">
              {analysis.severity}
            </div>
          </div>
        </div>

        {/* Visible Evidence Tags */}
        {analysis.visible_evidence && analysis.visible_evidence.length > 0 && (
          <div>
            <div className="text-[11px] font-bold text-slate-600 mb-1.5">Detected Visual Indicators:</div>
            <div className="flex flex-wrap gap-1.5">
              {analysis.visible_evidence.map((item, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center space-x-1 text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200"
                >
                  <Check className="w-3 h-3 text-brand-600" />
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Warnings Alert */}
        {analysis.warnings && analysis.warnings.length > 0 && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-1">
            <div className="text-xs font-bold text-amber-900 flex items-center space-x-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
              <span>Boundary & Location Cautions</span>
            </div>
            <ul className="text-xs text-amber-800 list-disc list-inside space-y-0.5 pl-1">
              {analysis.warnings.map((warn, idx) => (
                <li key={idx}>{warn}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Recommended Next Step Callout */}
        <div className="p-3 bg-brand-50/80 border border-brand-200 rounded-lg">
          <div className="text-xs font-bold text-brand-900 flex items-center space-x-1.5 mb-1">
            <ArrowRight className="w-3.5 h-3.5 text-brand-700" />
            <span>Recommended Next Step</span>
          </div>
          <p className="text-xs text-brand-800 leading-normal">
            {analysis.recommended_next_step}
          </p>
        </div>

        {/* Citizen Correction Panel (Expandable) */}
        {isEditing && (
          <div className="p-3 bg-slate-50 border border-slate-300 rounded-lg space-y-3 animate-fade-in">
            <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
              <span>Citizen Correction & Calibration</span>
              <span className="text-[11px] text-slate-500 font-normal">Override AI suggestion if incorrect</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  Adjust Category
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full text-xs p-2 rounded-md border border-slate-300 bg-white"
                >
                  <option value="Road Infrastructure">Road Infrastructure</option>
                  <option value="Water & Sanitation">Water & Sanitation</option>
                  <option value="Energy & Power">Energy & Power</option>
                  <option value="Municipal Waste & Sanitation">Municipal Waste & Sanitation</option>
                  <option value="Drainage & Flood Mitigation">Drainage & Flood Mitigation</option>
                  <option value="Environmental Pollution">Environmental Pollution</option>
                  <option value="Public Infrastructure">Public Infrastructure</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  Confirm Ownership / Boundary
                </label>
                <select
                  value={selectedCaseType}
                  onChange={(e) => setSelectedCaseType(e.target.value as CaseType)}
                  className="w-full text-xs p-2 rounded-md border border-slate-300 bg-white"
                >
                  <option value="public">Public Infrastructure (Road, Pole, Municipal Drain)</option>
                  <option value="personal">Personal Property (Inside Compound / Post-Meter)</option>
                  <option value="uncertain">Boundary Uncertain (Requires Field Officer)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Actions Row */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100">
          <div className="flex items-center space-x-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(!isEditing)}
              className="text-xs"
            >
              <Edit2 className="w-3.5 h-3.5 mr-1" />
              <span>{isEditing ? 'Done Editing' : 'Correct / Review AI'}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClear}
              className="text-xs text-slate-500 hover:text-red-600"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              <span>Dismiss</span>
            </Button>
          </div>

          <Button
            type="button"
            variant={isApplied ? 'secondary' : 'primary'}
            size="sm"
            onClick={handleApplyClick}
            className="text-xs"
          >
            {isApplied ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
                <span>AI Suggestions Applied</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                <span>Confirm & Apply to Report</span>
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
