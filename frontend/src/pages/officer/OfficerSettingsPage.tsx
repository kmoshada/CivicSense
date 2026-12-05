import React from 'react';
import { User, Shield, KeyRound, Building2, Scale, ExternalLink } from 'lucide-react';
import { useOfficerAuth } from '../../contexts/OfficerAuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export const OfficerSettingsPage: React.FC = () => {
  const { officer, logout } = useOfficerAuth();

  return (
    <div className="space-y-6 max-w-4xl mx-auto font-sans">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Officer Profile & Statutory RBAC</h1>
        <p className="text-xs text-slate-500 mt-1">
          Review authenticated officer permissions, parliamentary act mandates, and session security parameters.
        </p>
      </div>

      {/* Profile Card */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <User className="w-4 h-4 text-sky-600" />
            <CardTitle className="text-base text-slate-900">Authenticated Officer Mandate</CardTitle>
          </div>
          <CardDescription className="text-xs text-slate-500">
            Cryptographically verified statutory session token details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500">Officer Name</span>
              <p className="text-sm font-bold text-slate-900">{officer?.name}</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500">Official Government Email</span>
              <p className="text-sm font-bold text-slate-900 font-mono">{officer?.email}</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500">Statutory RBAC Role</span>
              <p className="text-sm font-bold text-sky-600 uppercase font-mono">{officer?.role}</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500">Assigned Department Jurisdiction</span>
              <p className="text-sm font-bold text-slate-900">
                {officer?.department_name || 'All Sri Lankan Public Authorities'}
              </p>
            </div>
          </div>

          <div className="pt-2">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Active RBAC Permissions
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {officer?.permissions?.map((perm) => (
                <span
                  key={perm}
                  className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[11px]"
                >
                  {perm}
                </span>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Statutory Legal Precedence */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Scale className="w-4 h-4 text-amber-600" />
            <CardTitle className="text-base text-slate-900">Legal Accountability & Public Mandate</CardTitle>
          </div>
          <CardDescription className="text-xs text-slate-500">
            Statutory framework governing public asset repairs and citizen notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs text-slate-600">
          <p className="leading-relaxed">
            As an authenticated public authority officer, your status updates, investigations, and formal resolutions are logged with timestamped legislative accountability.
          </p>
          <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200 space-y-1 font-mono text-[11px]">
            <span className="text-amber-800 block font-bold">Right to Information (RTI) Compliance:</span>
            <p className="text-amber-700">
              All formal case records are subject to the Right to Information Act No. 12 of 2016 for citizen transparency.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
