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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full max-w-2xl bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-6 border-b border-slate-800 flex items-start justify-between bg-slate-950/60">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2">
              <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-slate-800 text-sky-400 font-bold border border-slate-700">
                {incident.reference_id}
              </span>
              <StatusBadge status={incident.status} />
              <SeverityBadge severity={incident.severity} />
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight">{incident.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3 bg-rose-950/60 border border-rose-800/80 rounded-lg text-xs text-rose-300 flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Statutory Authority Mandate Card */}
          <div className="p-4 bg-slate-800/60 rounded-xl border border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                <Scale className="w-4 h-4 text-amber-400" />
                <span>Statutory Mandate & Jurisdictional Basis</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 text-amber-300 border border-amber-500/30">
                Official Routing
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-400">Responsible Authority: </span>
                <strong className="text-white">{incident.target_authority_name || 'Unassigned'}</strong>
              </div>
              {incident.target_authority_email && (
                <div>
                  <span className="text-slate-400">Dispatch Email: </span>
                  <span className="font-mono text-slate-300">{incident.target_authority_email}</span>
                </div>
              )}
              {incident.statutory_justification && (
                <div className="p-2.5 bg-slate-900/80 rounded-lg border border-slate-700 text-slate-300 leading-relaxed font-mono text-[11px]">
                  {incident.statutory_justification}
                </div>
              )}
            </div>
          </div>

          {/* Location & Coordinates */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Location & Coordinates</h3>
            <div className="p-3.5 bg-slate-950/40 rounded-xl border border-slate-800 space-y-2 text-xs">
              <div className="flex items-start space-x-2">
                <MapPin className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span className="text-slate-200">{incident.location}</span>
              </div>
              {incident.coordinates && (
                <div className="flex items-center space-x-2 text-slate-400 font-mono text-[11px] pl-6">
                  <Navigation className="w-3 h-3 text-slate-500" />
                  <span>{incident.coordinates}</span>
                </div>
              )}
            </div>
          </div>

          {/* Detailed Incident Description */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Incident Evidence & Description</h3>
            <div className="p-4 bg-slate-950/40 rounded-xl border border-slate-800 text-xs text-slate-300 leading-relaxed space-y-3">
              <p>{incident.description}</p>
              {incident.image_url && (
                <div className="pt-2">
                  <span className="text-[11px] text-slate-400 block mb-1">Attached Photographic Evidence:</span>
                  <img
                    src={incident.image_url}
                    alt="Incident photographic evidence"
                    className="max-h-56 rounded-lg border border-slate-700 object-cover"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Citizen Reporter Details */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Citizen Reporter Demographics</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800 text-xs space-y-1">
                <span className="text-slate-400 flex items-center space-x-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>Submitting Citizen</span>
                </span>
                <p className="font-semibold text-white">{incident.citizen_name || 'Anonymous Citizen'}</p>
              </div>

              <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800 text-xs space-y-1">
                <span className="text-slate-400 flex items-center space-x-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>Contact Phone</span>
                </span>
                <p className="font-semibold text-white">{incident.citizen_phone || 'Not Provided'}</p>
              </div>

              {incident.citizen_email && (
                <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800 text-xs space-y-1 sm:col-span-2">
                  <span className="text-slate-400 flex items-center space-x-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>Citizen Email</span>
                  </span>
                  <p className="font-semibold text-white font-mono">{incident.citizen_email}</p>
                </div>
              )}
            </div>
          </div>

          {/* Submission Timestamps */}
          <div className="flex items-center space-x-4 text-[11px] text-slate-500 pt-2 border-t border-slate-800">
            <span className="flex items-center space-x-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Reported: {incident.created_at}</span>
            </span>
            <span>•</span>
            <span>Last Updated: {incident.updated_at}</span>
          </div>
        </div>

        {/* Drawer Action Controls Footer */}
        <div className="p-5 border-t border-slate-800 bg-slate-950/80 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Remediation Workflow Transition:</span>
            <span className="font-mono text-slate-300">Status: {incident.status}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Button
              size="xs"
              variant="outline"
              disabled={updating || incident.status === 'In Review'}
              onClick={() => handleUpdateStatus('In Review')}
              className="text-sky-300 hover:text-white hover:bg-sky-950/40 border-sky-800/60"
            >
              <Clock className="w-3.5 h-3.5 mr-1" />
              In Review
            </Button>

            <Button
              size="xs"
              variant="outline"
              disabled={updating || incident.status === 'Investigating'}
              onClick={() => handleUpdateStatus('Investigating')}
              className="text-amber-300 hover:text-white hover:bg-amber-950/40 border-amber-800/60"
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
