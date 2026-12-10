import React from 'react';
import { User, Scale } from 'lucide-react';
import { useOfficerAuth } from '../../contexts/OfficerAuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';

export const OfficerSettingsPage: React.FC = () => {
  const { officer } = useOfficerAuth();

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Officer Profile &amp; Mandate
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Review your authenticated departmental permissions, statutory mandate, and RTI accountability terms.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div>
              <CardTitle>Authenticated Officer Credentials</CardTitle>
              <CardDescription>Verified departmental session scope and RBAC privileges</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
              <span className="text-xs text-slate-500">Officer Name</span>
              <p className="text-sm font-bold text-slate-900">{officer?.name}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
              <span className="text-xs text-slate-500">Government Email</span>
              <p className="text-sm font-bold text-slate-900 font-mono break-all">{officer?.email}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
              <span className="text-xs text-slate-500">Statutory RBAC Role</span>
              <p className="text-sm font-bold text-brand-700 uppercase font-mono">{officer?.role}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
              <span className="text-xs text-slate-500">Assigned Jurisdiction</span>
              <p className="text-sm font-bold text-slate-900">
                {officer?.department_name || 'All Sri Lankan Public Authorities'}
              </p>
            </div>
          </div>

          <div className="pt-1">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
              Active Permissions
            </h4>
            <div className="flex flex-wrap gap-2">
              {officer?.permissions?.map((perm) => (
                <span
                  key={perm}
                  className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-xs font-semibold"
                >
                  {perm}
                </span>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <CardTitle>Legal Accountability &amp; Transparency</CardTitle>
              <CardDescription>Statutory framework governing public asset repairs and status updates</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-600">
          <p className="leading-relaxed">
            As an authenticated public authority officer, your case reviews, investigations, and resolutions are logged with timestamped accountability in the civic ledger.
          </p>
          <div className="p-4 bg-amber-50/80 rounded-xl border border-amber-200 space-y-1">
            <span className="text-xs text-amber-950 block font-bold uppercase tracking-wider">
              Right to Information (RTI) Compliance
            </span>
            <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
              All formal case records are subject to the Right to Information Act No. 12 of 2016 for citizen transparency.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
