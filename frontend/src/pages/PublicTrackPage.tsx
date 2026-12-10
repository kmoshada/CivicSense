import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import {
  Search,
  Clock,
  AlertTriangle,
  Building2,
  MapPin,
  Mail,
  RefreshCw,
  Info,
  Scale,
  Check,
  Copy,
  X,
  ArrowRight,
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CivicApi, IncidentReport, formatApiError } from '../services/api';

export const PublicTrackPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('ref') || '';
  const [query, setQuery] = useState(initialQuery);
  const [incident, setIncident] = useState<IncidentReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSearchWithQuery = useCallback(async (refCode: string) => {
    const cleanRef = refCode.trim().toLowerCase();
    if (!cleanRef) return;
    setIsLoading(true);
    setSearched(true);
    setSearchError(null);
    setIncident(null);

    try {
      setIncident(await CivicApi.getIncident(cleanRef));
    } catch (error: unknown) {
      if (!axios.isAxiosError(error) || error.response?.status !== 404) {
        setSearchError(formatApiError(error));
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialQuery.trim()) {
      setQuery(initialQuery);
      void handleSearchWithQuery(initialQuery);
    }
  }, [initialQuery, handleSearchWithQuery]);

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchParams({ ref: query.trim() });
    void handleSearchWithQuery(query.trim());
  };

  const handleCopyRef = (refCode: string) => {
    navigator.clipboard.writeText(refCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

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
        desc: 'Citizen uploaded evidence and confirmed the location',
        completed: true,
      },
      {
        title: 'Statutory Jurisdiction Verified',
        desc: 'Matched against Sri Lankan parliamentary acts and demarcation boundaries',
        completed: true,
      },
      {
        title: 'Official Authority Dispatch',
        desc: 'Complaint routed to the designated public authority',
        completed: isRouted,
      },
      {
        title: 'Authority Review & Investigation',
        desc: 'Field officer or engineer assigned for site inspection',
        completed: isInReview,
      },
      {
        title: 'Remediation & Closure',
        desc: 'Issue resolved and closed in the civic ledger',
        completed: isResolved,
      },
    ];
  };

  return (
    <div className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="inline-block text-xs font-bold uppercase tracking-wider text-brand-700 bg-brand-50 px-3 py-1 rounded-full border border-brand-200/80">
          Public Status Tracker
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Track Your Incident Report
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          Enter your reference code (e.g.,{' '}
          <span className="font-mono font-semibold text-slate-800">CS-LK-...</span>) to check statutory routing, authority acknowledgement, and repair progress.
        </p>
      </div>

      {/* Search Bar */}
      <Card className="p-4 sm:p-5">
        <form onSubmit={onSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Reference ID (e.g. CS-LK-89421)"
              className="w-full pl-10 pr-9 py-3 text-sm font-medium border border-slate-300/90 rounded-xl focus:outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-500/15 bg-slate-50/40"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSearched(false);
                  setIncident(null);
                  setSearchError(null);
                  setSearchParams({});
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <Button type="submit" variant="primary" size="lg" disabled={isLoading || !query.trim()} className="px-6">
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Tracking...</span>
              </>
            ) : (
              <span>Track Report</span>
            )}
          </Button>
        </form>
      </Card>

      {/* Results View */}
      {searched && (
        <div className="space-y-6 animate-fade-in">
          {searchError ? (
            <Card role="alert" className="border-rose-200 bg-rose-50/60 p-8 text-center space-y-3">
              <AlertTriangle className="w-9 h-9 text-rose-500 mx-auto" />
              <h3 className="text-lg font-bold text-rose-950">Unable to Track Report</h3>
              <p className="text-sm text-rose-800 max-w-md mx-auto">{searchError}</p>
            </Card>
          ) : incident ? (
            <Card className="p-0 overflow-hidden shadow-civic-lg">
              {/* Top Summary Header */}
              <div className="bg-gradient-to-r from-brand-50/90 via-white to-teal-50/70 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200/80">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyRef(incident.reference_id || incident.id)}
                      className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-brand-800 bg-white px-2.5 py-1 rounded-lg border border-brand-200/80 hover:bg-brand-50 transition-colors"
                      title="Copy reference code"
                    >
                      <span>{incident.reference_id || incident.id}</span>
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                    </button>
                    <Badge variant="default">{incident.category}</Badge>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                    {incident.title}
                  </h2>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <MapPin className="w-4 h-4 text-brand-600 shrink-0" />
                    <span>{incident.location}</span>
                  </div>
                </div>

                <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500">Current Status</span>
                  <StatusBadge status={incident.status} />
                </div>
              </div>

              <CardContent className="p-6 sm:p-8 space-y-8">
                {/* Authority & Legal Justification */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <div className="flex items-center gap-2 text-slate-900 font-bold text-xs uppercase tracking-wider">
                      <Building2 className="w-4 h-4 text-brand-700" />
                      <span>Assigned Authority</span>
                    </div>
                    <p className="text-base font-bold text-slate-900">
                      {incident.target_authority_name || 'Designated Public Authority'}
                    </p>
                    {incident.target_authority_email && (
                      <p className="text-xs text-slate-600 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{incident.target_authority_email}</span>
                      </p>
                    )}
                  </div>

                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <div className="flex items-center gap-2 text-slate-900 font-bold text-xs uppercase tracking-wider">
                      <Scale className="w-4 h-4 text-teal-700" />
                      <span>Statutory Basis</span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {incident.statutory_justification ||
                        'Verified against Sri Lankan statutory mandates and demarcation rules.'}
                    </p>
                  </div>
                </div>

                {/* Progress Timeline */}
                <div className="space-y-5">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-brand-700" />
                    <span>Progress Timeline</span>
                  </h3>

                  <div className="space-y-5 pl-3 border-l-2 border-slate-200 ml-3">
                    {getTimelineSteps(incident.status).map((step, idx) => (
                      <div key={idx} className="relative pl-7">
                        <div
                          className={`absolute -left-[21px] top-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 border-white shadow-xs ${
                            step.completed
                              ? 'bg-teal-600 text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {step.completed ? <Check className="w-4 h-4" /> : idx + 1}
                        </div>
                        <div className="pt-0.5">
                          <p className={`text-sm font-bold ${step.completed ? 'text-slate-900' : 'text-slate-500'}`}>
                            {step.title}
                          </p>
                          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{step.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Privacy Notice */}
                <div className="p-4 rounded-2xl bg-brand-50/60 border border-brand-200/70 flex items-start gap-3 text-xs sm:text-sm text-brand-900">
                  <Info className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-bold">Citizen Privacy Protected</p>
                    <p className="text-xs text-brand-900/85 leading-relaxed">
                      Reporter contact details ({maskEmail(incident.citizen_email)}, {maskPhone(incident.citizen_phone)}) are masked on this public page to protect citizen privacy.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-amber-200 bg-amber-50/50 p-8 sm:p-10 text-center space-y-3">
              <AlertTriangle className="w-9 h-9 text-amber-600 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900">Report Not Found</h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                We couldn&apos;t find a report matching <span className="font-mono font-semibold text-slate-800">&ldquo;{query}&rdquo;</span>. Double-check your code or file a new incident report below.
              </p>
              <div className="pt-2">
                <Link to="/report">
                  <Button variant="primary" size="md">
                    <span>File a New Report</span>
                    <ArrowRight className="w-4 h-4" />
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
