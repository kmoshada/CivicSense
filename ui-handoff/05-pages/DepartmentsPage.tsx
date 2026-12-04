import React, { useEffect, useState } from 'react';
import { Landmark, Phone, Mail, Globe, Clock, ShieldCheck } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { CivicApi, Department } from '../services/api';

export const DepartmentsPage: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    CivicApi.getDepartments()
      .then(setDepartments)
      .catch((err) => console.error('Fetch departments error:', err))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Public Departments Directory</h1>
        <p className="text-xs text-slate-500">
          Sri Lankan statutory infrastructure authorities, official mandates, and escalation hotlines.
        </p>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading department registry...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((dept) => (
            <Card key={dept.id} className="flex flex-col justify-between hover:border-brand-500/50 transition">
              <div className="space-y-4">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {dept.category}
                    </span>
                    <Badge variant="success">SLA: {dept.response_sla_hours}h</Badge>
                  </div>
                  <CardTitle className="text-base mt-2">{dept.name}</CardTitle>
                  <p className="text-xs text-brand-700 font-medium sinhala-font">{dept.name_si}</p>
                  <CardDescription className="text-[11px]">{dept.ministry}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-3 pt-0 text-xs">
                  {/* Jurisdiction mandate box */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-slate-600 leading-relaxed text-[11px]">
                    <span className="font-semibold text-slate-800 block mb-1 flex items-center space-x-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
                      <span>Statutory Jurisdiction:</span>
                    </span>
                    <p>{dept.jurisdiction}</p>
                  </div>

                  {/* Contacts */}
                  <div className="space-y-1.5 pt-1 text-[11px] text-slate-600">
                    <div className="flex items-center space-x-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>Emergency Hotline: <strong className="text-slate-900 font-mono">{dept.hotline}</strong></span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{dept.contact_email}</span>
                    </div>
                    {dept.website && (
                      <div className="flex items-center space-x-2">
                        <Globe className="w-3.5 h-3.5 text-slate-400" />
                        <a href={dept.website} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline truncate">
                          {dept.website.replace('https://', '')}
                        </a>
                      </div>
                    )}
                  </div>
                </CardContent>
              </div>

              <div className="p-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 bg-slate-50/50 rounded-b-2xl">
                <span>Active Triage Cases:</span>
                <span className="font-bold text-slate-800 font-mono">{dept.active_cases}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
