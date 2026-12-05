import React, { useState } from 'react';
import {
  X,
  MapPin,
  Calendar,
  User,
  Phone,
  Mail,
  ShieldCheck,
  Scale,
  ExternalLink,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  Navigation,
  Ban
} from 'lucide-react';
import { IncidentReport, AdminApi, formatAdminApiError } from '../services/adminApi';
import { StatusBadge, SeverityBadge } from './ui/Badge';
import { Button } from './ui/Button';
import { useToast } from '../contexts/ToastContext';

interface IncidentDetailDrawerProps {
  incident: IncidentReport | null;
  onClose: () => void;
  onStatusUpdated: (updated: IncidentReport) => void;
}

export const IncidentDetailDrawer: React.FC<IncidentDetailDrawerProps> = ({
  incident,
  onClose,
  onStatusUpdated,
}) => {
  const toast = useToast();
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!incident) return null;

  const handleUpdateStatus = async (newStatus: string) => {
    setUpdating(true);
    setError(null);
    try {
      const updated = await AdminApi.updateIncidentStatus(incident.id, newStatus);
      toast.success(`Reference #${incident.id.slice(0, 8)} status updated to "${newStatus}"`, {
        title: 'Status Updated'
      });
      onStatusUpdated(updated);
    } catch (err: any) {
      const errMsg = formatAdminApiError(err);
      setError(errMsg);
      toast.error(errMsg, { title: 'Status Update Failed' });
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full max-w-2xl bg-white border-l border-slate-200 h-full flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-6 border-b border-slate-200 flex items-start justify-between bg-slate-50">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2">
              <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-slate-100 text-sky-700 font-bold border border-slate-200">
                {incident.reference_id}
              </span>
              <StatusBadge status={incident.status} />
              <SeverityBadge severity={incident.severity} />
            </div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">{incident.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Statutory Authority Mandate Card */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 flex items-center space-x-1.5">
                <Scale className="w-4 h-4 text-amber-600" />
                <span>Statutory Mandate & Jurisdictional Basis</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                Official Routing
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-500">Responsible Authority: </span>
                <strong className="text-slate-900">{incident.target_authority_name || 'Unassigned'}</strong>
              </div>
              {incident.target_authority_email && (
                <div>
                  <span className="text-slate-500">Dispatch Email: </span>
                  <span className="font-mono text-slate-700">{incident.target_authority_email}</span>
                </div>
              )}
              {incident.statutory_justification && (
                <div className="p-2.5 bg-white rounded-lg border border-slate-200 text-slate-700 leading-relaxed font-mono text-[11px]">
                  {incident.statutory_justification}
                </div>
              )}
            </div>
          </div>

          {/* Location & Coordinates */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Location & Coordinates</h3>
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="flex items-start space-x-2">
                <MapPin className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span className="text-slate-800">{incident.location}</span>
              </div>
              {incident.coordinates && (
                <div className="flex items-center space-x-2 text-slate-500 font-mono text-[11px] pl-6">
                  <Navigation className="w-3 h-3 text-slate-400" />
                  <span>{incident.coordinates}</span>
                </div>
              )}
            </div>
          </div>

          {/* Detailed Incident Description */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Incident Evidence & Description</h3>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed space-y-3">
              <p>{incident.description}</p>
              {incident.image_url && (
                <div className="pt-2">
                  <span className="text-[11px] text-slate-500 block mb-1">Attached Photographic Evidence:</span>
                  <img
                    src={incident.image_url}
                    alt="Incident photographic evidence"
                    className="max-h-56 rounded-lg border border-slate-200 object-cover"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Citizen Reporter Details */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Citizen Reporter Demographics</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <span className="text-slate-500 flex items-center space-x-1.5">
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  <span>Submitting Citizen</span>
                </span>
                <p className="font-semibold text-slate-900">{incident.citizen_name || 'Anonymous Citizen'}</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <span className="text-slate-500 flex items-center space-x-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-500" />
                  <span>Contact Phone</span>
                </span>
                <p className="font-semibold text-slate-900">{incident.citizen_phone || 'Not Provided'}</p>
              </div>

              {incident.citizen_email && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1 sm:col-span-2">
                  <span className="text-slate-500 flex items-center space-x-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-500" />
                    <span>Citizen Email</span>
                  </span>
                  <p className="font-semibold text-slate-900 font-mono">{incident.citizen_email}</p>
                </div>
              )}
            </div>
          </div>

          {/* Submission Timestamps */}
          <div className="flex items-center space-x-4 text-[11px] text-slate-500 pt-2 border-t border-slate-200">
            <span className="flex items-center space-x-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Reported: {incident.created_at}</span>
            </span>
            <span>•</span>
            <span>Last Updated: {incident.updated_at}</span>
          </div>
        </div>

        {/* Drawer Action Controls Footer */}
        <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Remediation Workflow Transition:</span>
            <span className="font-mono text-slate-700">Status: {incident.status}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Button
              size="xs"
              variant="outline"
              disabled={updating || incident.status === 'In Review'}
              onClick={() => handleUpdateStatus('In Review')}
              className="text-sky-700 hover:text-sky-900 hover:bg-sky-50 border-sky-200"
            >
              <Clock className="w-3.5 h-3.5 mr-1" />
              In Review
            </Button>

            <Button
              size="xs"
              variant="outline"
              disabled={updating || incident.status === 'Investigating'}
              onClick={() => handleUpdateStatus('Investigating')}
              className="text-amber-700 hover:text-amber-900 hover:bg-amber-50 border-amber-200"
            >
              <AlertTriangle className="w-3.5 h-3.5 mr-1" />
              Investigate
            </Button>

            <Button
              size="xs"
              variant="success"
              disabled={updating || incident.status === 'Resolved'}
              onClick={() => handleUpdateStatus('Resolved')}
            >
              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
              Resolve
            </Button>

            <Button
              size="xs"
              variant="danger"
              disabled={updating || incident.status === 'Private Case (Closed)'}
              onClick={() => handleUpdateStatus('Private Case (Closed)')}
            >
              <Ban className="w-3.5 h-3.5 mr-1" />
              Private Case
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
