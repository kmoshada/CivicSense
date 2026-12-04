import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Landmark,
  Phone,
  Mail,
  ExternalLink,
  Clock,
  ShieldCheck,
  ChevronRight,
  Filter,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { AdminApi, Department } from '../services/adminApi';
import { useAdminAuth } from '../contexts/AdminAuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export const AdminDepartmentsPage: React.FC = () => {
  const navigate = useNavigate();
  const { setActiveDepartmentFilter } = useAdminAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDepartments = () => {
    setIsLoading(true);
    setError(null);
    AdminApi.getDepartments()
      .then(setDepartments)
      .catch((err: any) => {
        setError(err?.message || 'Failed to load statutory departments directory.');
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const handleFilterDepartment = (deptId: string) => {
    setActiveDepartmentFilter(deptId);
    navigate('/');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Public Authorities & Statutory Mandates</h1>
          <p className="text-xs text-slate-400 mt-1">
            Registered Sri Lankan ministries, provincial councils, and statutory agencies authorized for public incident remediation.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadDepartments} isLoading={isLoading}>
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          <span>Refresh Directory</span>
        </Button>
      </div>

      {error && (
        <div className="p-4 bg-rose-950/60 border border-rose-800 rounded-xl text-xs text-rose-300 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Department Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.map((dept) => (
          <Card key={dept.id} className="flex flex-col justify-between hover:border-slate-700 transition">
            <CardHeader className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-slate-800 text-sky-400 font-bold border border-slate-700">
                  {dept.id.toUpperCase()}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 flex items-center space-x-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Verified Mandate</span>
                </span>
              </div>

              <div>
                <CardTitle className="text-base">{dept.name}</CardTitle>
                {dept.name_si && <p className="text-xs font-sinhala text-slate-400 mt-0.5">{dept.name_si}</p>}
                {dept.ministry && <p className="text-[10px] text-slate-500 uppercase tracking-wider mt-1">{dept.ministry}</p>}
              </div>

              <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">
                {dept.description}
              </p>
            </CardHeader>

            <CardContent className="space-y-4 pt-0">
              {/* Statutory Jurisdiction Box */}
              <div className="p-2.5 bg-slate-950/60 rounded-lg border border-slate-800 text-xs space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-500">Legal Jurisdiction</span>
                <p className="text-[11px] text-slate-300 font-mono line-clamp-2">{dept.jurisdiction}</p>
              </div>

              {/* Contact Information & SLA */}
              <div className="space-y-1.5 text-xs">
                {(dept.official_phone || dept.hotline) && (
                  <div className="flex items-center space-x-2 text-slate-300">
                    <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>{dept.hotline || dept.official_phone}</span>
                  </div>
                )}
                {(dept.official_email || dept.contact_email) && (
                  <div className="flex items-center space-x-2 text-slate-300">
                    <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="font-mono text-[11px] truncate">{dept.official_email || dept.contact_email}</span>
                  </div>
                )}
                <div className="flex items-center space-x-2 text-slate-400">
                  <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>Response SLA: {dept.response_sla_hours || 48} hours</span>
                </div>
              </div>

              {/* Action Button */}
              <Button
                variant="outline"
                size="sm"
                className="w-full text-sky-400 hover:text-white hover:bg-sky-950/40 border-sky-800/60"
                onClick={() => handleFilterDepartment(dept.id)}
              >
                <Filter className="w-3.5 h-3.5 mr-1.5" />
                <span>Filter Triage Queue</span>
                <ChevronRight className="w-3.5 h-3.5 ml-auto" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
