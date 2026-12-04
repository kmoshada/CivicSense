import React, { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle, Clock, AlertTriangle, RefreshCw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { StatusBadge, SeverityBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CivicApi, IncidentReport } from '../services/api';

export const AdminDashboardPage: React.FC = () => {
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadData = () => {
    setIsLoading(true);
    CivicApi.getIncidents()
      .then(setIncidents)
      .catch((err) => console.error('Fetch admin incidents error:', err))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatusChange = async (incidentId: string, newStatus: string) => {
    setUpdatingId(incidentId);
    try {
      await CivicApi.updateIncidentStatus(incidentId, newStatus);
      await loadData();
    } catch (err) {
      console.error('Update status error:', err);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Authority Triage Console</h1>
            <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-slate-900 text-teal-300">
              Admin Access
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Review incoming verified citizen dispatches, update remediation status, and manage the civic ledger.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadData} isLoading={isLoading}>
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          <span>Refresh Queue</span>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Departmental Incident Dispatch Queue</CardTitle>
          <CardDescription>All incidents routed according to Sri Lanka statutory mandates</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Ref Code</th>
                  <th className="py-3 px-4">Incident & Description</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Routed Authority</th>
                  <th className="py-3 px-4">Current Status</th>
                  <th className="py-3 px-4 text-right">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {incidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{inc.reference_id}</td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <span className="font-semibold text-slate-900 block">{inc.title}</span>
                      <p className="text-[11px] text-slate-500 truncate">{inc.description}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">{inc.location}</td>
                    <td className="py-3.5 px-4 font-medium text-brand-700">{inc.target_authority_name}</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={inc.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <select
                        disabled={updatingId === inc.id}
                        value={inc.status}
                        onChange={(e) => handleStatusChange(inc.id, e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm focus:border-brand-500 focus:outline-none"
                      >
                        <option value="Submitted">Submitted</option>
                        <option value="Routed">Routed</option>
                        <option value="Investigating">Investigating</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Private Case (Closed)">Private Case (Closed)</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
