import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  Clock,
  Send,
  AlertTriangle,
  Building2,
  MapPin,
  Calendar,
  ShieldCheck,
  FileText,
  Mail,
  Phone,
  ArrowRight,
  Eye,
  RefreshCw,
  Info,
  Scale
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CivicApi, IncidentReport } from '../services/api';

export const PublicTrackPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('ref') || '';
  const [query, setQuery] = useState(initialQuery);
  const [incident, setIncident] = useState<IncidentReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [allIncidents, setAllIncidents] = useState<IncidentReport[]>([]);

  useEffect(() => {
    // Load sample incidents for quick-test chips
    CivicApi.getIncidents()
      .then((data) => {
        setAllIncidents(data || []);
        if (initialQuery && data && data.length > 0) {
          handleSearchWithQuery(initialQuery, data);
        }
      })
      .catch((err) => {
        console.warn('Could not load incidents registry for tracker:', err);
      });
  }, []);

  const handleSearchWithQuery = async (refCode: string, dataset: IncidentReport[]) => {
    const cleanRef = refCode.trim().toLowerCase();
    if (!cleanRef) return;
    setIsLoading(true);
    setSearched(true);

    // 1. Try local cache from fetched incidents
    const match = dataset.find(
      (inc) =>
        (inc.reference_id && inc.reference_id.toLowerCase() === cleanRef) ||
        (inc.id && inc.id.toLowerCase() === cleanRef) ||
        (inc.title && inc.title.toLowerCase().includes(cleanRef))
    );

    if (match) {
      setIncident(match);
      setIsLoading(false);
      return;
    }

    // 2. Query civic database directly if not in cached batch
    try {
      const direct = await CivicApi.getIncident(cleanRef);
      setIncident(direct || null);
    } catch {
      setIncident(null);
    } finally {
      setIsLoading(false);
    }
  };

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchParams({ ref: query.trim() });
    handleSearchWithQuery(query.trim(), allIncidents);
  };

  const selectSample = (refCode: string) => {
    setQuery(refCode);
    setSearchParams({ ref: refCode });
    handleSearchWithQuery(refCode, allIncidents);
  };

  // Mask citizen contact info for public view
  const maskEmail = (email?: string) => {
    if (!email) return 'N/A';
    const [name, domain] = email.split('@');
    if (!domain) return '***@***.com';
    return `${name.slice(0, 2)}***@${domain}`;
  };

  const maskPhone = (phone?: string) => {
    if (!phone) return 'N/A';
    return `${phone.slice(0, 3)}****${phone.slice(-3)}`;
  };

  const getTimelineSteps = (status: string) => {
    const isResolved = status === 'Resolved';
    const isInReview = status === 'In Review' || status === 'Investigating' || isResolved;
    const isRouted = status === 'Routed' || isInReview;

    return [
      {
        title: 'Incident Submitted',
        desc: 'Citizen uploaded visual evidence & confirmed GPS pin',
        completed: true,
      },
      {
        title: 'Statutory Routing Verified',
        desc: 'AI verified jurisdiction against Parliamentary Acts',
        completed: true,
      },
      {
        title: 'Official Dispatch',
        desc: 'Dispatched to responsible public authority',
        completed: isRouted,
      },
      {
        title: 'Authority Review & Investigation',
        desc: 'Engineer / field officer assigned on site',
        completed: isInReview,
      },
      {
        title: 'Remediation & Closure',
        desc: 'Hazard resolved and verified',
        completed: isResolved,
      },
    ];
  };

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Track Incident Status
        </h1>
        <p className="text-xs sm:text-sm text-slate-600">
          Enter your Sri Lankan Tracking Reference Code (e.g.,{' '}
          <span className="font-mono font-semibold text-slate-800">CS-LK-...</span>) to inspect real-time statutory routing, authority acknowledgement, and remediation progress.
        </p>
      </div>

      {/* Search Input Box */}
      <Card className="border border-slate-200 shadow-sm">
        <CardContent className="p-5 sm:p-6 space-y-4">
          <form onSubmit={onSearchSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter Reference ID (e.g. CS-LK-... or inc_...)"
                className="w-full pl-10 pr-4 py-2.5 text-xs font-medium border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50/50"
              />
            </div>
            <Button type="submit" variant="primary" disabled={isLoading || !query.trim()} className="text-xs py-2 px-5">
              {isLoading ? (
                <span className="flex items-center space-x-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Tracking...</span>
                </span>
              ) : (
                <span>Track Report</span>
              )}
            </Button>
          </form>

          {/* Quick sample buttons if available */}
          {allIncidents.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px] text-slate-500">
              <span className="font-medium text-slate-700">Recent Incident Reports:</span>
              {allIncidents.slice(0, 3).map((item) => (
                <button
                  key={item.id}
                  onClick={() => selectSample(item.reference_id || item.id)}
                  className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-[10px] transition"
                >
                  {item.reference_id || item.id}
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results View */}
      {searched && (
        <div className="space-y-6 animate-fade-in">
          {incident ? (
            <Card className="border border-slate-200 shadow-md overflow-hidden">
              {/* Header Banner */}
              <div className="bg-sky-50 text-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sky-100">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs text-teal-700 font-bold tracking-wider">
                      {incident.reference_id || incident.id}
                    </span>
                    <Badge variant="default" className="text-[10px] bg-white text-slate-700 border-slate-200">
                      {incident.category}
                    </Badge>
                  </div>
                  <h2 className="text-xl font-bold tracking-tight">{incident.title}</h2>
                  <div className="flex items-center space-x-2 text-xs text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>{incident.location}</span>
                  </div>
                </div>

                <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2">
                  <span className="text-[11px] text-slate-500">Current Status:</span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      incident.status === 'Resolved'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : incident.status === 'Investigating' || incident.status === 'In Review'
                        ? 'bg-sky-50 text-sky-700 border border-sky-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {incident.status}
                  </span>
                </div>
              </div>

              <CardContent className="p-6 sm:p-8 space-y-8">
                {/* Statutory Routing Summary */}
                <div className="grid md:grid-cols-2 gap-6 bg-slate-50 p-5 rounded-xl border border-slate-200">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2 text-slate-900 font-bold text-xs">
                      <Building2 className="w-4 h-4 text-brand-600" />
                      <span>Assigned Statutory Authority</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-800">
                      {incident.target_authority_name || 'Designated Public Authority'}
                    </p>
                    {incident.target_authority_email && (
                      <p className="text-xs text-slate-500 flex items-center space-x-1">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{incident.target_authority_email}</span>
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center space-x-2 text-slate-900 font-bold text-xs">
                      <Scale className="w-4 h-4 text-brand-600" />
                      <span>Statutory Justification</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {incident.statutory_justification ||
                        'Verified against Sri Lankan statutory mandates and demarcation rules.'}
                    </p>
                  </div>
                </div>

                {/* Audit Timeline */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-slate-600" />
                    <span>Statutory Dispatch & Remediation Timeline</span>
                  </h3>

                  <div className="space-y-4 pl-2 border-l-2 border-slate-200">
                    {getTimelineSteps(incident.status).map((step, idx) => (
                      <div key={idx} className="relative pl-6">
                        <div
                          className={`absolute -left-[17px] top-0.5 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                            step.completed
                              ? 'bg-teal-600 text-white shadow-xs'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {step.completed ? '✓' : idx + 1}
                        </div>
                        <div>
                          <p className={`text-xs font-bold ${step.completed ? 'text-slate-900' : 'text-slate-500'}`}>
                            {step.title}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{step.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Citizen Privacy Disclaimer */}
                <div className="p-4 rounded-xl bg-sky-50/60 border border-sky-100 flex items-start space-x-3 text-xs text-sky-900">
                  <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold">Citizen Privacy & Safety Protection</p>
                    <p className="text-[11px] text-sky-800">
                      Reporting citizen identity ({maskEmail(incident.citizen_email)}, {maskPhone(incident.citizen_phone)}) is masked on this public tracker to protect whistleblower privacy under Sri Lanka administrative guidelines.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border border-red-200 bg-red-50/50 p-8 text-center space-y-3">
              <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
              <h3 className="text-base font-bold text-red-900">Report Not Found</h3>
              <p className="text-xs text-red-700 max-w-md mx-auto">
                No active incident report was found matching reference "{query}". Please double-check your tracking code or ensure your report was approved and submitted.
              </p>
              <div className="pt-2">
                <Link to="/report">
                  <Button variant="primary" size="sm" className="text-xs">
                    <span>File a New Incident</span>
                  </Button>
                </Link>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
