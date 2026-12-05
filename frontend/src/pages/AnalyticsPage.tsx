import React, { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, CheckCircle, ShieldCheck, Clock, Layers, AlertCircle, RefreshCw } from 'lucide-react';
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
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{guidance?.title}</h1>
        <p className="text-xs text-slate-500">
          {guidance?.description}
        </p>
      </div>

      {/* Error Alert Banner */}
      {(error || guidanceError) && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-700 animate-fade-in shadow-sm">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span className="font-medium">{error || guidanceError}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            className="text-xs bg-white text-red-700 border-red-300 hover:bg-red-50 w-full sm:w-auto"
          >
            <span>Retry</span>
          </Button>
        </div>
      )}

      {/* Top 3 High Level KPIs */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-6 border border-slate-200 bg-white animate-pulse space-y-4">
              <div className="flex justify-between items-center">
                <div className="h-4 bg-slate-200 rounded w-28"></div>
                <div className="h-5 w-5 bg-slate-200 rounded"></div>
              </div>
              <div className="h-10 bg-slate-200 rounded w-20"></div>
              <div className="h-3 bg-slate-100 rounded w-48"></div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-gradient-to-br from-brand-600 to-brand-700 text-white border-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-brand-100">{guidance?.routing_rate_label}</span>
              <TrendingUp className="w-5 h-5 text-brand-200" />
            </div>
            <p className="text-4xl font-extrabold mt-3">
              {analytics?.total_reports
                ? `${Math.round((analytics.routed_to_authorities / analytics.total_reports) * 100)}%`
                : 'N/A'}
            </p>
            <p className="text-xs text-brand-100 mt-1">{guidance?.routing_rate_description}</p>
          </Card>

          <Card className="bg-gradient-to-br from-teal-600 to-teal-700 text-white border-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-teal-100">{guidance?.triage_latency_label}</span>
              <Clock className="w-5 h-5 text-teal-200" />
            </div>
            <p className="text-4xl font-extrabold mt-3">
              {analytics?.average_triage_seconds !== undefined && analytics.average_triage_seconds > 0
                ? `${analytics.average_triage_seconds.toFixed(1)}s`
                : (analytics?.total_reports ? '0.0s' : '--')}
            </p>
            <p className="text-xs text-teal-100 mt-1">{guidance?.triage_latency_description}</p>
          </Card>

          <Card className="bg-gradient-to-br from-purple-600 to-purple-700 text-white border-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-purple-100">{guidance?.private_cases_label}</span>
              <ShieldCheck className="w-5 h-5 text-purple-200" />
            </div>
            <p className="text-4xl font-extrabold mt-3">
              {analytics?.private_cases_prevented_from_spam ?? '--'}
            </p>
            <p className="text-xs text-purple-100 mt-1">{guidance?.private_cases_description}</p>
          </Card>
        </div>
      )}

      {/* Authority Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{guidance?.authority_breakdown_title}</CardTitle>
            <CardDescription>{guidance?.authority_breakdown_description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-2">
            {isLoading ? (
              <div className="space-y-3 py-2 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="space-y-1">
                    <div className="h-3 bg-slate-200 rounded w-1/3"></div>
                    <div className="h-2.5 bg-slate-100 rounded-full w-full"></div>
                  </div>
                ))}
              </div>
            ) : analytics?.breakdown_by_authority && Object.keys(analytics.breakdown_by_authority).length > 0 ? (
              Object.entries(analytics.breakdown_by_authority).map(([dept, count]) => {
                const total = analytics.total_reports || 1;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={dept} className="space-y-1 text-xs">
                    <div className="flex justify-between font-medium">
                      <span className="text-slate-800">{dept}</span>
                      <span className="text-slate-500 font-mono">{count} reports ({pct}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-brand-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400 py-6 text-center">{guidance?.no_reports}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{guidance?.details_title}</CardTitle>
            <CardDescription>{guidance?.details_description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs text-slate-600 pt-2 leading-relaxed">
            <p>{guidance?.private_water_case}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
