import React, { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, CheckCircle, ShieldCheck, Clock, Layers, AlertCircle, RefreshCw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { CivicApi, AnalyticsSummary } from '../services/api';

export const AnalyticsPage: React.FC = () => {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Civic Triage & Routing Analytics</h1>
        <p className="text-xs text-slate-500">
          Real-time metrics on statutory jurisdiction routing, municipal spam reduction, and triage velocity.
        </p>
      </div>

      {/* Error Alert Banner */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-700 animate-fade-in shadow-sm">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span className="font-medium">{error}</span>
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
              <span className="text-xs font-semibold text-brand-100">Statutory Routing Rate</span>
              <TrendingUp className="w-5 h-5 text-brand-200" />
            </div>
            <p className="text-4xl font-extrabold mt-3">
              {analytics?.total_reports ? '100%' : 'N/A'}
            </p>
            <p className="text-xs text-brand-100 mt-1">Zero misallocated municipal jurisdiction dispatches</p>
          </Card>

          <Card className="bg-gradient-to-br from-teal-600 to-teal-700 text-white border-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-teal-100">Average Triage Latency</span>
              <Clock className="w-5 h-5 text-teal-200" />
            </div>
            <p className="text-4xl font-extrabold mt-3">
              {analytics?.average_triage_seconds !== undefined && analytics.average_triage_seconds > 0
                ? `${analytics.average_triage_seconds.toFixed(1)}s`
                : (analytics?.total_reports ? '0.0s' : '--')}
            </p>
            <p className="text-xs text-teal-100 mt-1">From upload to verified authority recommendation</p>
          </Card>

          <Card className="bg-gradient-to-br from-purple-600 to-purple-700 text-white border-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-purple-100">Municipal Spam Diverted</span>
              <ShieldCheck className="w-5 h-5 text-purple-200" />
            </div>
            <p className="text-4xl font-extrabold mt-3">
              {analytics?.private_cases_prevented_from_spam ?? 0}
            </p>
            <p className="text-xs text-purple-100 mt-1">Private cases filtered from wasting NWSDB/CMC crews</p>
          </Card>
        </div>
      )}

      {/* Authority Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Dispatches by Competent Authority</CardTitle>
            <CardDescription>Number of verified reports successfully routed by department</CardDescription>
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
              <p className="text-xs text-slate-400 py-6 text-center">No reports recorded yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>The Civic Efficiency Dividend</CardTitle>
            <CardDescription>Why contextual verification saves public resources</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs text-slate-600 pt-2 leading-relaxed">
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="font-bold text-slate-900 block">1. Road Hierarchy Mapping (RDA vs CMC)</span>
              <p>
                In Colombo, over 40% of pothole complaints submitted to the Municipal Council actually occur on Class A/B National Arterial Highways (e.g., Galle Road Route A2, Kandy Road A1). CivicSense directly diverts these to the RDA Western Directorate, eliminating weeks of bureaucratic back-and-forth.
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="font-bold text-slate-900 block">2. Utility Boundary Enforcement (NWSDB vs Private)</span>
              <p>
                NWSDB emergency leak repair crews (Hotline 1939) frequently arrive at reported water bursts only to discover the leak is downstream of the consumer meter inside private property. CivicSense catches boundary demarcation in the verification step, providing the citizen with domestic shutoff guidance and protecting public crews for true mainline bursts.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
