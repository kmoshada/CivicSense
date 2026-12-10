import React, { useEffect, useState } from 'react';
import { TrendingUp, ShieldCheck, Clock, AlertCircle, BarChart3 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { CivicApi, AnalyticsSummary } from '../services/api';
import { useSiteContent } from '../hooks/useSiteContent';

interface AnalyticsGuidance {
  title: string;
  description: string;
  routing_rate_label: string;
  routing_rate_description: string;
  triage_latency_label: string;
  triage_latency_description: string;
  private_cases_label: string;
  private_cases_description: string;
  authority_breakdown_title: string;
  authority_breakdown_description: string;
  no_reports: string;
  details_title: string;
  details_description: string;
  private_water_case: string;
}

export const AnalyticsPage: React.FC = () => {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { content: guidance, error: guidanceError } =
    useSiteContent<AnalyticsGuidance>('analytics_guidance');

  const loadData = () => {
    setIsLoading(true);
    setError(null);
    CivicApi.getAnalyticsSummary()
      .then(setAnalytics)
      .catch((err: any) => {
        console.error('Fetch analytics error:', err);
        setError(err?.message || 'Failed to fetch analytics summary from the server.');
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="py-8 sm:py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-7">
      <div className="space-y-2 max-w-2xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-700 bg-brand-50 px-3 py-1 rounded-full border border-brand-200/80">
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Public Transparency</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {guidance?.title || 'Civic Efficiency Analytics'}
        </h1>
        <p className="text-sm sm:text-base text-slate-600">{guidance?.description}</p>
      </div>

      {(error || guidanceError) && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-rose-800">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-medium">{error || guidanceError}</span>
          </div>
          <Button variant="outline" size="sm" onClick={loadData} className="bg-white border-rose-300 text-rose-800">
            Retry
          </Button>
        </div>
      )}

      {/* KPIs */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse space-y-4">
              <div className="h-4 bg-slate-200 rounded w-32" />
              <div className="h-10 bg-slate-200 rounded w-24" />
              <div className="h-3.5 bg-slate-100 rounded w-48" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Card className="bg-gradient-to-br from-brand-800 to-brand-700 text-white border-0 shadow-civic-lg">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-100">
                {guidance?.routing_rate_label || 'Statutory Routing Rate'}
              </span>
              <TrendingUp className="w-5 h-5 text-brand-200" />
            </div>
            <p className="font-display text-4xl font-extrabold mt-3">
              {analytics?.total_reports
                ? `${Math.round((analytics.routed_to_authorities / analytics.total_reports) * 100)}%`
                : 'N/A'}
            </p>
            <p className="text-xs sm:text-sm text-brand-100/90 mt-2">{guidance?.routing_rate_description}</p>
          </Card>

          <Card className="bg-gradient-to-br from-teal-700 to-teal-600 text-white border-0 shadow-civic-lg">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-100">
                {guidance?.triage_latency_label || 'Average Triage Time'}
              </span>
              <Clock className="w-5 h-5 text-teal-200" />
            </div>
            <p className="font-display text-4xl font-extrabold mt-3">
              {analytics?.average_triage_seconds !== undefined && analytics.average_triage_seconds > 0
                ? `${analytics.average_triage_seconds.toFixed(1)}s`
                : analytics?.total_reports
                ? '0.0s'
                : '--'}
            </p>
            <p className="text-xs sm:text-sm text-teal-100/90 mt-2">{guidance?.triage_latency_description}</p>
          </Card>

          <Card className="bg-gradient-to-br from-slate-800 to-slate-900 text-white border-0 shadow-civic-lg">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                {guidance?.private_cases_label || 'Private Cases Filtered'}
              </span>
              <ShieldCheck className="w-5 h-5 text-teal-300" />
            </div>
            <p className="font-display text-4xl font-extrabold mt-3">
              {analytics?.private_cases_prevented_from_spam ?? '--'}
            </p>
            <p className="text-xs sm:text-sm text-slate-300 mt-2">{guidance?.private_cases_description}</p>
          </Card>
        </div>
      )}

      {/* Breakdown & Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{guidance?.authority_breakdown_title || 'Authority Distribution'}</CardTitle>
            <CardDescription>{guidance?.authority_breakdown_description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-2">
            {isLoading ? (
              <div className="space-y-4 py-2 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="h-3.5 bg-slate-200 rounded w-1/3" />
                    <div className="h-3 bg-slate-100 rounded-full w-full" />
                  </div>
                ))}
              </div>
            ) : analytics?.breakdown_by_authority && Object.keys(analytics.breakdown_by_authority).length > 0 ? (
              Object.entries(analytics.breakdown_by_authority).map(([dept, count]) => {
                const total = analytics.total_reports || 1;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={dept} className="space-y-1.5 text-sm">
                    <div className="flex justify-between font-semibold">
                      <span className="text-slate-800">{dept}</span>
                      <span className="text-slate-500 font-mono text-xs">
                        {count} reports ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-brand-700 to-teal-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-slate-400 py-8 text-center">{guidance?.no_reports}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{guidance?.details_title || 'Demarcation Accountability'}</CardTitle>
            <CardDescription>{guidance?.details_description}</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-slate-600 pt-2 leading-relaxed">
            <p>{guidance?.private_water_case}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
