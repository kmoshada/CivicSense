import React, { useEffect, useState } from 'react';
import { X, Calendar, User, MapPin, Scale } from 'lucide-react';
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
  const { hasPermission, token } = useOfficerAuth();
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (incident) {
      setSelectedStatus(incident.status);
    }
  }, [incident]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (incident) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [incident, onClose]);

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
    <div className="fixed inset-0 z-50 overflow-hidden font-sans" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-xs transition-opacity" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <div className="w-screen max-w-xl bg-white border-l border-slate-200 text-slate-900 flex flex-col shadow-civic-lg">
          {/* Header */}
          <div className="p-6 border-b border-slate-200/80 flex items-start justify-between gap-4 bg-slate-50/80">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-brand-800 bg-brand-50 px-2.5 py-0.5 rounded-md border border-brand-200/80">
                  {incident.reference_id}
                </span>
                <StatusBadge status={incident.status} />
                <SeverityBadge severity={incident.severity} />
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                {incident.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-200/60 transition-colors shrink-0"
              aria-label="Close review drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Status Action */}
            <Card className="border-brand-200/90 bg-brand-50/50 p-5">
              <CardHeader className="pb-3">
                <CardTitle className="text-xs uppercase tracking-wider text-brand-800 flex items-center justify-between">
                  <span>Update Case Status</span>
                  <span className="text-[11px] text-slate-500 font-mono">Officer Action</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    disabled={!hasPermission('incidents:status_update')}
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-500/15 disabled:opacity-50"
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
                    className="px-5"
                  >
                    Save Status
                  </Button>
                </div>
                {!hasPermission('incidents:status_update') && (
                  <p className="text-xs text-amber-700 font-medium">
                    Your officer role does not have permission to change incident statuses.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Statutory Demarcation */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-800">
                <Scale className="w-4 h-4 text-teal-600" />
                <span>Statutory Authority &amp; Demarcation</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="bg-white p-3 rounded-xl border border-slate-200/70">
                  <span className="text-slate-500 block text-xs">Assigned Authority</span>
                  <span className="font-bold text-slate-900">{incident.target_authority_name || 'Unassigned'}</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200/70">
                  <span className="text-slate-500 block text-xs">Boundary Type</span>
                  <span className="font-bold text-brand-700 capitalize">{incident.case_type || 'Public Asset'}</span>
                </div>
              </div>
              {incident.statutory_justification && (
                <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 text-xs sm:text-sm text-slate-700">
                  <span className="text-[11px] text-slate-500 block font-bold uppercase tracking-wider mb-1">
                    Legislative Basis
                  </span>
                  <p className="leading-relaxed">{incident.statutory_justification}</p>
                </div>
              )}
            </div>

            {/* Narrative */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Citizen Description
              </h3>
              <p className="text-sm text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-200/80 leading-relaxed">
                {incident.description || 'No description provided by citizen.'}
              </p>
            </div>

            {/* Metadata */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Location &amp; Timestamp</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 text-xs block">Location</span>
                    <span className="text-slate-900 font-semibold">{incident.location}</span>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 text-xs block">Reported At</span>
                    <span className="text-slate-900 font-mono text-xs">{incident.created_at}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Citizen Details */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                <User className="w-4 h-4 text-brand-700" />
                <span>Reporting Citizen</span>
              </div>
              <div className="text-xs sm:text-sm space-y-1 text-slate-700">
                <p>
                  Name: <span className="text-slate-900 font-semibold">{incident.citizen_name || 'Anonymous Citizen'}</span>
                </p>
                {incident.citizen_phone && (
                  <p>
                    Phone: <span className="text-slate-900 font-mono">{incident.citizen_phone}</span>
                  </p>
                )}
                {incident.citizen_email && (
                  <p>
                    Email: <span className="text-slate-900 font-mono">{incident.citizen_email}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-slate-200/80 bg-slate-50/80 flex justify-end">
            <Button variant="outline" size="md" onClick={onClose}>
              Close Inspection
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
