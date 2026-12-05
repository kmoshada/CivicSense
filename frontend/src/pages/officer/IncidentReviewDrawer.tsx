import React, { useState } from 'react';
import {
  X,
  ShieldAlert,
  Building2,
  Calendar,
  Clock,
  User,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  Scale,
  FileText,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { StatusBadge, SeverityBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { useOfficerAuth } from '../../contexts/OfficerAuthContext';
import { useToast } from '../../contexts/ToastContext';
import axios from 'axios';

interface IncidentReviewDrawerProps {
  incident: any | null;
  onClose: () => void;
  onStatusUpdated: () => void;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const IncidentReviewDrawer: React.FC<IncidentReviewDrawerProps> = ({
  incident,
  onClose,
  onStatusUpdated,
}) => {
  const { toast } = useToast();
  const { officer, hasPermission, token } = useOfficerAuth();
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState(false);

  React.useEffect(() => {
    if (incident) {
      setSelectedStatus(incident.status);
    }
  }, [incident]);

  if (!incident) return null;

  const handleUpdateStatus = async () => {
    if (!selectedStatus || selectedStatus === incident.status) return;

    setIsUpdating(true);
    try {
      await axios.patch(
        `${API_BASE_URL}/incidents/${incident.id}/status?new_status=${encodeURIComponent(selectedStatus)}`,
        {},
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      toast.success(`Incident status updated to "${selectedStatus}"`, {
        title: 'Status Updated',
      });
      onStatusUpdated();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || err.message || 'Failed to update incident status.', {
        title: 'Update Error',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const statusOptions = ['Submitted', 'In Review', 'Investigating', 'Resolved', 'Private Case (Closed)'];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden font-sans">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-xl bg-white border-l border-slate-200 text-slate-900 flex flex-col shadow-2xl">
          {/* Drawer Header */}
          <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs font-bold text-sky-600">{incident.reference_id}</span>
                <StatusBadge status={incident.status} />
                <SeverityBadge severity={incident.severity} />
              </div>
              <h2 className="text-lg font-bold text-slate-900 leading-tight">{incident.title}</h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
              aria-label="Close review drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Status Change Action Card */}
            <Card className="border-sky-200 bg-sky-50/60 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs uppercase tracking-wider text-sky-700 flex items-center justify-between">
                  <span>Officer Statutory Status Transition</span>
                  <span className="text-[10px] text-slate-500 font-mono">RBAC Officer Action</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center space-x-2">
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    disabled={!hasPermission('incidents:status_update')}
                    className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500 disabled:opacity-50"
                  >
                    {statusOptions.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <Button
                    onClick={handleUpdateStatus}
                    isLoading={isUpdating}
                    disabled={selectedStatus === incident.status || !hasPermission('incidents:status_update')}
                    className="bg-sky-600 hover:bg-sky-500 text-white text-xs px-4"
                  >
                    Update
                  </Button>
                </div>
                {!hasPermission('incidents:status_update') && (
                  <p className="text-[11px] text-amber-600">
                    Your officer role does not have permission to transition incident statuses.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* AI Statutory Demarcation Card */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-amber-600">
                <Scale className="w-4 h-4" />
                <span>Statutory Authority & Demarcation Finding</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block text-[11px]">Assigned Authority</span>
                  <span className="font-bold text-slate-900">{incident.target_authority_name || 'Unassigned'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Boundary Demarcation</span>
                  <span className="font-bold text-sky-600 capitalize">{incident.case_type || 'Public Asset'}</span>
                </div>
              </div>
              {incident.statutory_justification && (
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700">
                  <span className="text-[10px] text-slate-500 block font-mono mb-1">STATUTORY LEGISLATIVE BASIS</span>
                  <p className="italic leading-relaxed">{incident.statutory_justification}</p>
                </div>
              )}
            </div>

            {/* Incident Description */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Citizen Narrative & Description</h3>
              <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed">
                {incident.description || 'No description provided by citizen.'}
              </p>
            </div>

            {/* Location & Metadata */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Incident Metadata</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start space-x-2">
                  <MapPin className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 text-[11px] block">Location</span>
                    <span className="text-slate-900 font-medium">{incident.location}</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start space-x-2">
                  <Calendar className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 text-[11px] block">Reported Timestamp</span>
                    <span className="text-slate-900 font-mono text-[11px]">{incident.created_at}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Citizen Details (Protected) */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-700">
                <User className="w-3.5 h-3.5 text-sky-600" />
                <span>Reporting Citizen Information</span>
              </div>
              <div className="text-xs space-y-1 text-slate-700">
                <p>Name: <span className="text-slate-900 font-medium">{incident.citizen_name || 'Anonymous Citizen'}</span></p>
                {incident.citizen_phone && <p>Phone: <span className="text-slate-900 font-mono">{incident.citizen_phone}</span></p>}
                {incident.citizen_email && <p>Email: <span className="text-slate-900 font-mono">{incident.citizen_email}</span></p>}
              </div>
            </div>
          </div>

          {/* Drawer Footer */}
          <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
            <Button variant="outline" size="sm" onClick={onClose} className="border-slate-300 text-slate-700 hover:bg-slate-100">
              Close Inspection
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
