import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Layers,
  Sparkles,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CivicApi, Department, AnalyticsSummary } from '../services/api';
import { useSiteContent } from '../hooks/useSiteContent';

interface LandingCopy {
  hero_title: string;
  hero_description: string;
  report_button: string;
  dashboard_button: string;
  metrics: Array<{ key: keyof AnalyticsSummary; label: string }>;
  examples_title: string;
  examples_description: string;
  examples: Array<{ title: string; context: string; guidance: string }>;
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
  const [departments, setDepartments] = useState<Department[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [isLoadingDepts, setIsLoadingDepts] = useState(true);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { content: pageCopy, loading: copyLoading, error: copyError } =
    useSiteContent<LandingCopy>('landing_examples');

  const loadData = async () => {
    setIsLoadingDepts(true);
    setIsLoadingAnalytics(true);
    setError(null);
    try {
      const [deptsRes, analyticsRes] = await Promise.all([
        CivicApi.getDepartments(),
        CivicApi.getAnalyticsSummary(),
      ]);
      setDepartments(deptsRes);
      setAnalytics(analyticsRes);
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

  const getMetricValue = (key: keyof AnalyticsSummary): string => {
    if (!analytics) return '--';
    const value = analytics[key];
    if (typeof value !== 'number') return '--';
    if (key === 'average_triage_seconds') return value > 0 ? `${value.toFixed(1)}s` : '--';
    return value.toLocaleString();
  };

  return (
    <div className="space-y-20 pb-20">
      {(error || copyError) && (
        <p role="alert" className="mx-auto max-w-7xl px-4 pt-4 text-sm text-red-700">
          {error || copyError}
        </p>
      )}
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 sm:pt-20 pb-16 bg-gradient-to-b from-white via-brand-50/30 to-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight">
            {pageCopy?.hero_title}
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            {pageCopy?.hero_description}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <Link to="/report">
              <Button size="lg" variant="primary" className="w-full sm:w-auto shadow-lg shadow-brand-500/25">
                <span>{pageCopy?.report_button}</span>
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link to="/app">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                <span>{pageCopy?.dashboard_button}</span>
              </Button>
            </Link>
          </div>

          {/* Quick Metrics Bar */}
          <div className="pt-10 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto text-left">
            {isLoadingAnalytics || copyLoading ? (
              [1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm animate-pulse space-y-2">
                  <div className="h-8 bg-slate-200 rounded w-16"></div>
                  <div className="h-3 bg-slate-100 rounded w-24"></div>
                </div>
              ))
            ) : (
              (pageCopy?.metrics ?? []).map((metric, index) => (
                <div key={metric.key} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <p className={`text-2xl font-black ${['text-brand-600', 'text-teal-600', 'text-purple-600', 'text-emerald-600'][index % 4]}`}>
                    {getMetricValue(metric.key)}
                  </p>
                  <p className="text-xs font-medium text-slate-500">{metric.label}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* The Innovation: Two Real-world Dilemmas Solved */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold text-slate-900 tracking-tight">
            {pageCopy?.examples_title}
          </h2>
          <p className="text-sm text-slate-500 max-w-xl mx-auto">
            {pageCopy?.examples_description}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {(pageCopy?.examples ?? []).map((example, index) => (
            <Card key={example.title} className="border border-slate-200 relative overflow-hidden bg-white">
              <div className="space-y-4">
                <div className={`w-12 h-12 rounded-xl ${index % 2 ? 'bg-purple-600' : 'bg-brand-600'} text-white flex items-center justify-center font-bold`}>
                  {index % 2 ? <Layers className="w-6 h-6" /> : <Compass className="w-6 h-6" />}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{example.title}</h3>
                  <p className="text-xs text-slate-600 mt-1">{example.context}</p>
                </div>
                <p className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700">
                  {example.guidance}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Supported Authorities */}
      <section className="bg-slate-50 text-slate-900 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">{pageCopy?.integration_label}</span>
            <h2 className="text-3xl font-bold tracking-tight">{pageCopy?.authorities_title}</h2>
            <p className="text-xs text-slate-600 max-w-lg mx-auto">
              {pageCopy?.authorities_description}
            </p>
          </div>

          {isLoadingDepts ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="p-4 rounded-xl bg-white border border-slate-200 animate-pulse h-28 space-y-2">
                  <div className="h-5 bg-slate-200 rounded w-12"></div>
                  <div className="h-3 bg-slate-200/70 rounded w-20"></div>
                  <div className="h-3 bg-slate-200/50 rounded w-16 mt-2"></div>
                </div>
              ))}
            </div>
          ) : departments.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500">
              <p>{pageCopy?.no_authorities}</p>
              <Button variant="outline" size="sm" onClick={loadData} className="mt-3 text-xs border-slate-200 text-slate-700">
                <RefreshCw className="w-3.5 h-3.5 mr-1" />
                <span>Retry</span>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {departments.slice(0, 6).map((d) => (
                <div key={d.id} className="p-4 rounded-xl bg-white border border-slate-200 hover:border-teal-300 transition shadow-sm">
                  <span className="text-lg font-black text-teal-700">{d.id.toUpperCase()}</span>
                  <p className="text-[11px] text-slate-700 font-medium truncate mt-1" title={d.name}>{d.name}</p>
                  <p className="text-[10px] text-slate-500 mt-2 font-mono">
                    {pageCopy?.department_contact_label}: {d.hotline || d.official_phone || d.phone || pageCopy?.department_contact_unavailable}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="text-center pt-2">
            <Link
              to="/departments"
              className="text-xs text-teal-700 hover:text-teal-800 font-medium inline-flex items-center space-x-1"
            >
              <span>{pageCopy?.directory_button}</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <h2 className="text-3xl font-bold text-slate-900">{pageCopy?.call_to_action_title}</h2>
        <p className="text-sm text-slate-600 max-w-xl mx-auto">
          {pageCopy?.call_to_action_description}
        </p>
        <Link to="/report">
          <Button size="lg" variant="primary" className="shadow-lg shadow-brand-500/20">
            <span>{pageCopy?.call_to_action_button}</span>
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
      </section>
    </div>
  );
};
