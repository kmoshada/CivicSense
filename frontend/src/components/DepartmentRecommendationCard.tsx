import React from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  Building2,
  Mail,
  Phone,
  Globe,
  ExternalLink,
  Info,
  Clock,
  ArrowRight,
  UserCheck,
  AlertOctagon,
  Wrench,
  CheckCircle2
} from 'lucide-react';
import { RouteIncidentResponse, Department } from '../services/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/Card';
import { Button } from './ui/Button';

interface DepartmentRecommendationCardProps {
  routing: RouteIncidentResponse;
  onSelectAlternative?: (dept: Department) => void;
  onProceedToComplaint?: () => void;
}

export const DepartmentRecommendationCard: React.FC<DepartmentRecommendationCardProps> = ({
  routing,
  onSelectAlternative,
  onProceedToComplaint,
}) => {
  const {
    routing_status,
    recommended_department,
    alternative_departments,
    routing_reason,
    confidence,
    verification_status,
    requires_manual_review,
    missing_information,
  } = routing;

  // 1. Personal / Private Case Card
  if (routing_status === 'personal_case') {
    return (
      <Card className="border-2 border-purple-500 shadow-md bg-purple-50/20">
        <CardHeader className="border-b border-purple-100 pb-3 bg-purple-50/50">
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-300 flex items-center space-x-1">
              <Wrench className="w-3.5 h-3.5" />
              <span>Private Property / Domestic Asset</span>
            </span>
            <span className="text-xs font-mono text-purple-700 font-semibold">
              Public Dispatch Blocked
            </span>
          </div>
          <CardTitle className="text-lg text-purple-950 mt-2">
            Non-Government Resolution Mandate
          </CardTitle>
          <CardDescription className="text-purple-800 text-xs">
            Demarcation analysis confirms this issue lies on private property.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-4 text-xs">
          <div className="p-3.5 bg-white rounded-xl border border-purple-200 space-y-2 shadow-sm">
            <div className="font-bold text-slate-800 flex items-center space-x-1.5">
              <Info className="w-4 h-4 text-purple-600" />
              <span>Statutory Demarcation Explanation:</span>
            </div>
            <p className="text-slate-700 leading-relaxed">{routing_reason}</p>
          </div>

          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-amber-900">
            <p className="font-bold flex items-center space-x-1.5 text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Why Was Government Dispatch Blocked?</span>
            </p>
            <p className="text-[11px] leading-relaxed">
              Public utilities such as NWSDB and municipal councils operate exclusively on public road reserves
              and mainline infrastructure up to the consumer demarcation point (e.g., customer water meter).
              Dispatching municipal crews to private plumbing wastes civic resources and will be rejected at inspection.
            </p>
            <div className="p-2.5 bg-white rounded-lg border border-amber-300 font-semibold text-slate-800 text-[11px]">
              Recommended Citizen Next Step: Immediately close the main domestic stopcock / isolation valve and engage a certified private plumber.
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // 2. Insufficient Location Card
  if (routing_status === 'insufficient_location') {
    return (
      <Card className="border-2 border-amber-400 bg-amber-50/20 shadow-sm">
        <CardHeader className="border-b border-amber-100 pb-3 bg-amber-50/60">
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center space-x-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Location Confirmation Required</span>
            </span>
            <span className="text-xs text-amber-700 font-mono">Action Required</span>
          </div>
          <CardTitle className="text-base text-amber-950 mt-1">
            Statutory Routing Paused
          </CardTitle>
          <CardDescription className="text-amber-800 text-xs">
            {routing_reason}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-3 text-xs">
          <p className="text-slate-700">
            Under Sri Lankan public works regulations, tickets cannot be dispatched to the Road Development
            Authority (RDA) or local councils without verified physical road classification and citizen confirmation.
          </p>
          {missing_information.length > 0 && (
            <div className="p-3 bg-white rounded-lg border border-amber-200">
              <span className="font-semibold text-amber-900 block mb-1">Required Citizen Inputs:</span>
              <ul className="list-disc list-inside text-[11px] text-slate-600 space-y-0.5">
                {missing_information.map((item, idx) => (
                  <li key={idx} className="font-mono text-slate-700">
                    {item.replace(/_/g, ' ')}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  // 3. Manual Review Required (Uncertain boundary, unknown jurisdiction, or unverified authority)
  const isUnverified = verification_status === 'unverified';

  return (
    <Card
      className={
        isUnverified
          ? 'border-2 border-amber-500 shadow-md bg-amber-50/10'
          : 'border-2 border-teal-600 shadow-md'
      }
    >
      <CardHeader className="border-b border-slate-100 pb-3 bg-slate-50/50">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center space-x-2">
            {isUnverified ? (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 flex items-center space-x-1">
                <AlertOctagon className="w-3.5 h-3.5 text-amber-700" />
                <span>DEMO UNVERIFIED AUTHORITY</span>
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-100 text-teal-900 border border-teal-300 flex items-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
                <span>VERIFIED STATUTORY AUTHORITY</span>
              </span>
            )}

            {requires_manual_review && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                Manual Review Required
              </span>
            )}
          </div>

          <span className="text-xs font-semibold text-slate-600 font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
            Confidence: {(confidence * 100).toFixed(0)}%
          </span>
        </div>

        {recommended_department ? (
          <div className="mt-2">
            <CardTitle className="text-lg text-slate-900">
              {recommended_department.name}
            </CardTitle>
            <CardDescription className="text-xs text-slate-600 mt-0.5">
              {recommended_department.jurisdiction}
            </CardDescription>
          </div>
        ) : (
          <div className="mt-2">
            <CardTitle className="text-lg text-slate-900">
              Jurisdiction Requires Manual Triage
            </CardTitle>
            <CardDescription className="text-xs text-slate-600 mt-0.5">
              Responsible authority could not be deterministically determined from available gazette records.
            </CardDescription>
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4 pt-4 text-xs">
        {/* Statutory Routing Explanation */}
        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
          <div className="font-bold text-slate-800 flex items-center space-x-1.5">
            <ShieldCheck className="w-4 h-4 text-teal-600 flex-shrink-0" />
            <span>Statutory Mandate & Legislative Reference:</span>
          </div>
          <p className="text-slate-700 leading-relaxed text-xs">{routing_reason}</p>
        </div>

        {/* Warning If Department Contact Is Unverified */}
        {isUnverified && recommended_department && (
          <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl space-y-1.5 text-amber-950">
            <div className="font-bold flex items-center space-x-1.5 text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>Safeguard: Contact Details Withheld</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              This department record is marked as <strong>UNVERIFIED</strong> in the system directory.
              In accordance with statutory governance protocols, complaints cannot be automatically
              dispatched to unverified emails or telephone numbers to prevent misdirection. A civic
              triage officer will verify the contact channels before transmission.
            </p>
          </div>
        )}

        {/* Official Contact Details (ONLY IF VERIFIED) */}
        {!isUnverified && recommended_department && (
          <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                <Building2 className="w-4 h-4 text-brand-600" />
                <span>Verified Official Directory Details</span>
              </span>
              <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Verified Mandate
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="flex items-center space-x-2 text-slate-700">
                <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <span className="truncate">
                  {recommended_department.official_email || recommended_department.contact_email}
                </span>
              </div>
              <div className="flex items-center space-x-2 text-slate-700">
                <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <span>
                  Hotline:{' '}
                  <strong className="font-mono text-brand-700">
                    {recommended_department.official_phone || recommended_department.hotline}
                  </strong>
                </span>
              </div>
              {recommended_department.official_website && (
                <div className="flex items-center space-x-2 text-slate-700 sm:col-span-2">
                  <Globe className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                  <a
                    href={recommended_department.official_website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-600 hover:text-brand-700 underline truncate flex items-center space-x-1"
                  >
                    <span>{recommended_department.official_website}</span>
                    <ExternalLink className="w-3 h-3 ml-0.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Alternative Authorities */}
        {alternative_departments.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Alternative Statutory Authorities:
            </span>
            <div className="grid grid-cols-1 gap-1.5">
              {alternative_departments.map((alt) => (
                <div
                  key={alt.id}
                  className="p-2 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between hover:bg-slate-100 transition"
                >
                  <div className="truncate pr-2">
                    <p className="font-semibold text-slate-800 text-xs truncate">{alt.name}</p>
                    <p className="text-[10px] text-slate-500 truncate">{alt.jurisdiction}</p>
                  </div>
                  {onSelectAlternative && (
                    <button
                      type="button"
                      onClick={() => onSelectAlternative(alt)}
                      className="text-[11px] font-semibold text-brand-600 hover:text-brand-700 flex items-center space-x-1 flex-shrink-0"
                    >
                      <span>Inspect</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Proceed to Complaint Button (Only for verified authorities) */}
        {!isUnverified && recommended_department && onProceedToComplaint && (
          <div className="pt-2">
            <Button
              type="button"
              variant="primary"
              onClick={onProceedToComplaint}
              className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              <span>Generate Statutory Complaint for {recommended_department.id.toUpperCase()}</span>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
