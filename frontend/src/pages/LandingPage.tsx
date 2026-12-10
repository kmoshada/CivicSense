import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Layers,
  Sparkles,
  RefreshCw,
  Search,
  ShieldCheck,
  Languages,
  CheckCircle2,
  Building2,
  Phone,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ContentSkeleton, SiteContentError } from '../components/SiteContentError';
import { CivicApi, Department, AnalyticsSummary, formatApiError } from '../services/api';
import { useSiteContent } from '../hooks/useSiteContent';

interface LandingCopy {
  hero_title: string;
  hero_highlight: string;
  hero_description: string;
  report_button: string;
  dashboard_button: string;
  metrics: Array<{ key: keyof AnalyticsSummary; label: string }>;
  why_title: string;
  examples_title: string;
  examples_description: string;
  examples: Array<{
    badge: string;
    title: string;
    context: string;
    common_mistake: string;
    guidance: string;
  }>;
  integration_label: string;
  authorities_title: string;
  authorities_description: string;
  no_authorities: string;
  department_contact_label: string;
  department_contact_unavailable: string;
  directory_button: string;
  call_to_action_title: string;
  call_to_action_description: string;
  call_to_action_button: string;
}

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [isLoadingDepts, setIsLoadingDepts] = useState(true);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quickTrackRef, setQuickTrackRef] = useState('');
  const { content: pageCopy, loading: copyLoading, error: copyError, retry: retryCopy } =
    useSiteContent<LandingCopy>('landing_examples');

  const loadData = async () => {
    setIsLoadingDepts(true);
    setIsLoadingAnalytics(true);
    setError(null);
    try {
      const [departmentsResult, analyticsResult] = await Promise.allSettled([
        CivicApi.getDepartments(),
        CivicApi.getAnalyticsSummary(),
      ]);
      const failures: string[] = [];

      if (departmentsResult.status === 'fulfilled') {
        setDepartments(departmentsResult.value);
      } else {
        setDepartments([]);
        failures.push(`Department directory: ${formatApiError(departmentsResult.reason)}`);
      }

      if (analyticsResult.status === 'fulfilled') {
        setAnalytics(analyticsResult.value);
      } else {
        setAnalytics(null);
        failures.push(`Live metrics: ${formatApiError(analyticsResult.reason)}`);
      }

      setError(failures.length ? failures.join(' ') : null);
    } catch (err: any) {
      console.error('Landing page load error:', err);
      setError('Unable to load live platform statistics. Please check your connection.');
    } finally {
      setIsLoadingDepts(false);
      setIsLoadingAnalytics(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const retryPage = () => {
    retryCopy();
    loadData();
  };

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickTrackRef.trim();
    if (!cleaned) {
      navigate('/track');
      return;
    }
    navigate(`/track?ref=${encodeURIComponent(cleaned)}`);
  };

  if (copyLoading) {
    return (
      <div className="space-y-12 pb-20" aria-busy="true" aria-live="polite">
        <section className="border-b border-slate-200/80 civic-hero-bg px-4 py-16 sm:py-20">
          <div className="mx-auto max-w-4xl space-y-5 text-center">
            <ContentSkeleton className="mx-auto h-16 max-w-3xl" />
            <ContentSkeleton className="mx-auto h-10 max-w-2xl" />
            <div className="flex justify-center gap-3 pt-2">
              <div className="h-12 w-44 animate-pulse rounded-xl bg-slate-200" />
              <div className="h-12 w-44 animate-pulse rounded-xl bg-slate-100" />
            </div>
            <div className="grid grid-cols-2 gap-4 pt-8 md:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <ContentSkeleton key={item} className="h-24" />
              ))}
            </div>
          </div>
        </section>
        <section className="mx-auto grid max-w-7xl gap-6 px-4 md:grid-cols-2">
          {[1, 2].map((item) => (
            <ContentSkeleton key={item} className="h-56" />
          ))}
        </section>
        <section className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 md:grid-cols-3 lg:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <ContentSkeleton key={item} className="h-32" />
          ))}
        </section>
      </div>
    );
  }

  if (copyError || !pageCopy) {
    return (
      <div className="space-y-14 pb-20">
        <section className="border-b border-slate-200/80 civic-hero-bg px-4 py-16 sm:py-24">
          <div className="mx-auto max-w-4xl space-y-6 text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 border border-brand-200/80 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-brand-800">
              <Sparkles className="h-3.5 w-3.5 text-teal-600" />
              CivicSense Sri Lanka
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl leading-[1.1]">
              Report public issues to the right authority, the first time.
            </h1>
            <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Upload photo evidence, confirm the location, and review a ready-to-send English and Sinhala complaint before dispatching.
            </p>
            <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
              <Link to="/report" className="w-full sm:w-auto">
                <Button size="lg" variant="primary" className="w-full sm:w-auto px-6">
                  <span>Start a Report</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/app" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="w-full sm:w-auto px-6">
                  <span>Open Dashboard</span>
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-5 px-4 sm:grid-cols-3">
          {[
            { title: '1. Share Evidence', description: 'Upload a photo and describe the hazard clearly.' },
            { title: '2. Confirm Location', description: 'Pin the exact spot so we verify the right authority.' },
            { title: '3. Approve & Send', description: 'Review the bilingual draft before submitting.' },
          ].map((step) => (
            <Card key={step.title} className="bg-white">
              <h2 className="text-base font-bold text-slate-900">{step.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.description}</p>
            </Card>
          ))}
        </section>

        <div className="mx-auto max-w-4xl px-4">
          <SiteContentError
            title="Some home page details could not be loaded"
            error={copyError || 'The home page content document is missing from the database.'}
            onRetry={retryPage}
          />
        </div>
      </div>
    );
  }

  const getMetricValue = (key: keyof AnalyticsSummary): string => {
    if (!analytics) return '--';
    const value = analytics[key];
    if (typeof value !== 'number') return '--';
    if (key === 'average_triage_seconds') return value > 0 ? `${value.toFixed(1)}s` : '--';
    return value.toLocaleString();
  };

  const metricAccents = [
    'text-brand-700 bg-brand-50 border-brand-200/70',
    'text-teal-700 bg-teal-50 border-teal-200/70',
    'text-indigo-700 bg-indigo-50 border-indigo-200/70',
    'text-emerald-700 bg-emerald-50 border-emerald-200/70',
  ];

  return (
    <div className="space-y-20 pb-20">
      {error && (
        <div
          role="alert"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs sm:text-sm text-amber-900">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>{error}</span>
            </div>
            <Button variant="outline" size="sm" onClick={retryPage} className="bg-white shrink-0">
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </Button>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 sm:pt-20 pb-16 sm:pb-20 civic-hero-bg border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-2xs text-xs font-semibold text-slate-700 animate-text-reveal">
              <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
              <span>Statutory Jurisdiction Verification for Sri Lanka</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.18] animate-text-reveal animate-delay-75">
              {pageCopy.hero_title}
              <span className="block mt-1 pb-2 bg-gradient-to-r from-brand-700 via-brand-600 to-teal-600 bg-clip-text text-transparent">
                {pageCopy.hero_highlight}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed animate-text-reveal animate-delay-150">
              {pageCopy.hero_description}
            </p>

            {/* Primary Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 animate-card-rise animate-delay-225">
              <Link to="/report" className="w-full sm:w-auto">
                <Button size="lg" variant="primary" className="w-full sm:w-auto px-7">
                  <span>{pageCopy.report_button}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/app" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="w-full sm:w-auto px-7">
                  <span>{pageCopy.dashboard_button}</span>
                </Button>
              </Link>
            </div>

            {/* Section Divider before Quick Track */}
            <div className="max-w-3xl mx-auto pt-6">
              <div className="flex items-center gap-4">
                <div className="flex-1 border-t border-slate-200/90" />
                <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Track an Existing Report
                </span>
                <div className="flex-1 border-t border-slate-200/90" />
              </div>
            </div>

            {/* Instant Quick Track Bar */}
            <form
              onSubmit={handleQuickTrack}
              className="max-w-xl mx-auto pt-1 animate-card-rise animate-delay-300"
              aria-label="Quick track an existing report"
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl bg-white border border-slate-200/90 shadow-civic">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={quickTrackRef}
                    onChange={(e) => setQuickTrackRef(e.target.value)}
                    placeholder="Already filed? Enter tracking code (e.g. CS-LK-...)"
                    className="w-full pl-10 pr-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 bg-transparent focus:outline-none"
                  />
                </div>
                <Button type="submit" variant="secondary" size="sm" className="px-4 py-2.5 shrink-0">
                  <span>Track Status</span>
                </Button>
              </div>
            </form>
          </div>

          {/* Trust Highlights */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs sm:text-sm text-slate-600 font-medium">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
              <span>Verified against Sri Lankan Parliamentary Acts</span>
            </div>
            <div className="flex items-center gap-2">
              <Languages className="w-4 h-4 text-brand-600 shrink-0" />
              <span>English &amp; සිංහල Complaint Drafting</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Zero Automatic Dispatch Without Your Approval</span>
            </div>
          </div>

          {/* Live Metrics Bar */}
          <div className="pt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
            {isLoadingAnalytics
              ? [1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-civic animate-pulse space-y-2.5"
                  >
                    <div className="h-8 bg-slate-200 rounded-lg w-20" />
                    <div className="h-3.5 bg-slate-100 rounded w-28" />
                  </div>
                ))
              : pageCopy.metrics.map((metric, index) => (
                <div
                    key={metric.key}
                    className="bg-white p-5 rounded-2xl border border-slate-200/85 shadow-civic hover:shadow-civic-lg hover:-translate-y-0.5 transition-all duration-200 text-left animate-card-rise"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`font-display text-2xl sm:text-3xl font-extrabold tracking-tight ${
                          ['text-brand-700', 'text-teal-700', 'text-indigo-700', 'text-emerald-700'][index % 4]
                        }`}
                      >
                        {getMetricValue(metric.key)}
                      </p>
                      <span
                        className={`w-2.5 h-2.5 rounded-full border ${metricAccents[index % 4]}`}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-slate-600 mt-1.5">
                      {metric.label}
                    </p>
                  </div>
                ))}
          </div>
        </div>
      </section>

      {/* Real-world Dilemmas Solved */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-brand-700 bg-brand-50 px-3 py-1 rounded-full border border-brand-200/80">
            {pageCopy.why_title}
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            {pageCopy.examples_title}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {pageCopy.examples_description}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {pageCopy.examples.map((example, index) => (
            <Card
              key={example.title}
              className="relative overflow-hidden bg-white hover:shadow-civic-lg transition-all duration-200 flex flex-col justify-between"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`w-12 h-12 rounded-2xl ${
                      index % 2
                        ? 'bg-gradient-to-br from-teal-600 to-emerald-600'
                        : 'bg-gradient-to-br from-brand-700 to-brand-500'
                    } text-white flex items-center justify-center shadow-sm`}
                  >
                    {index % 2 ? <Layers className="w-6 h-6" /> : <Compass className="w-6 h-6" />}
                  </div>
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-bold border ${
                      index % 2
                        ? 'bg-teal-50 text-teal-800 border-teal-200/80'
                        : 'bg-brand-50 text-brand-800 border-brand-200/80'
                    }`}
                  >
                    {example.badge}
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-slate-900">{example.title}</h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{example.context}</p>
                </div>

                <div className="space-y-2.5 pt-1">
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-200/80 bg-rose-50/60 p-3.5 text-sm text-slate-700">
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong className="text-rose-900">Common misroute:</strong> {example.common_mistake}
                    </p>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong className="text-emerald-900">CivicSense review:</strong> {example.guidance}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Supported Authorities */}
      <section className="bg-white border-y border-slate-200/80 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                {pageCopy.integration_label}
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {pageCopy.authorities_title}
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                {pageCopy.authorities_description}
              </p>
            </div>
            <Link
              to="/departments"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800 shrink-0"
            >
              <span>{pageCopy.directory_button}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {isLoadingDepts ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 animate-pulse h-32 space-y-2.5"
                >
                  <div className="h-5 bg-slate-200 rounded w-16" />
                  <div className="h-4 bg-slate-200/70 rounded w-3/4" />
                  <div className="h-3.5 bg-slate-200/50 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : departments.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-500 bg-slate-50 rounded-2xl border border-slate-200/80">
              <p>{pageCopy.no_authorities}</p>
              <Button variant="outline" size="sm" onClick={loadData} className="mt-4">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {departments.slice(0, 6).map((d) => (
                <Link
                  key={d.id}
                  to="/departments"
                  className="group p-5 rounded-2xl bg-slate-50/70 hover:bg-white border border-slate-200/85 hover:border-brand-300 hover:shadow-civic transition-all flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-brand-50 text-brand-800 border border-brand-200/70 font-display text-xs font-extrabold tracking-wide">
                        {d.id.toUpperCase()}
                      </span>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-2 group-hover:text-brand-800 transition-colors">
                        {d.name}
                      </h3>
                    </div>
                    <Building2 className="w-5 h-5 text-slate-300 group-hover:text-brand-600 transition-colors shrink-0" />
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-600 pt-2 border-t border-slate-200/60">
                    <Phone className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    <span className="font-mono font-medium">
                      {pageCopy.department_contact_label}:{' '}
                      {d.hotline || d.official_phone || d.phone || pageCopy.department_contact_unavailable}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 bg-gradient-to-br from-slate-900 via-brand-900 to-teal-900 px-6 py-12 sm:px-12 sm:py-16 text-center text-white shadow-civic-lg">
          <div className="relative z-10 max-w-2xl mx-auto space-y-5">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              {pageCopy.call_to_action_title}
            </h2>
            <p className="text-sm sm:text-base text-brand-100/90 leading-relaxed">
              {pageCopy.call_to_action_description}
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link to="/report" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="w-full sm:w-auto bg-white text-brand-900 hover:bg-brand-50 px-7 shadow-md"
                >
                  <span>{pageCopy.call_to_action_button}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/how-it-works" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  variant="ghost"
                  className="w-full sm:w-auto text-white hover:bg-white/10 hover:text-white border border-white/20 px-6"
                >
                  <span>See How It Works</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
