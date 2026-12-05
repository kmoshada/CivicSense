import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  Send,
  Scale,
  ShieldCheck,
  ArrowRight,
  Sliders,
  HelpCircle,
  AlertTriangle,
  Building2,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { ContentSkeleton, SiteContentError } from '../components/SiteContentError';
import { useSiteContent } from '../hooks/useSiteContent';

interface ProcessStep {
  step: string;
  icon: string;
  title: string;
  sinhala_title: string;
  description: string;
  tag: string;
  color: string;
  badge_color: string;
  highlights: string[];
}

interface HowItWorksContent {
  title: string;
  description: string;
  steps: ProcessStep[];
  comparison: {
    title: string;
    description: string;
    left_title: string;
    left_points: string[];
    right_title: string;
    right_points: string[];
  };
  call_to_action: {
    title: string;
    description: string;
    report_button: string;
    rules_button: string;
  };
}

const stepIcons: Record<string, LucideIcon> = {
  camera: Camera,
  scale: Scale,
  building: Building2,
  sliders: Sliders,
  send: Send,
};

export const HowItWorksPage: React.FC = () => {
  const { content, loading, error, retry } = useSiteContent<HowItWorksContent>('how_it_works');
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/app');
  const jurisdictionsPath = isDashboard ? '/app/jurisdictions' : '/jurisdictions';

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" aria-live="polite">
        <div className="mx-auto max-w-3xl space-y-3 pb-4 text-center">
          <ContentSkeleton className="mx-auto h-10 max-w-md" />
          <ContentSkeleton className="mx-auto h-8 max-w-2xl" />
        </div>
        {[1, 2, 3, 4, 5].map((item) => (
          <ContentSkeleton key={item} className="h-40" />
        ))}
        <ContentSkeleton className="h-64" />
        <ContentSkeleton className="h-48" />
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <SiteContentError
          title="How it works content is unavailable"
          error={error || 'The process content document is missing from the database.'}
          onRetry={retry}
        />
      </div>
    );
  }

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {content.title}
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          {content.description}
        </p>
      </div>

      {/* 5-Step Process Cards */}
      <div className="space-y-6">
        {content.steps.map((s) => {
          const Icon = stepIcons[s.icon] ?? HelpCircle;
          return (
            <Card key={s.step} className="overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition">
              <CardContent className="p-6 sm:p-8">
                <div className="flex flex-col md:flex-row md:items-start gap-6">
                  {/* Step Number Badge */}
                  <div className="flex items-center md:flex-col justify-between md:justify-center shrink-0">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-tr ${s.color} text-white flex items-center justify-center font-black text-xl shadow-md`}
                    >
                      {s.step}
                    </div>
                    <span className={`md:mt-3 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${s.badge_color}`}>
                      {s.tag}
                    </span>
                  </div>

                  {/* Content Area */}
                  <div className="flex-1 space-y-3">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900">{s.title}</h2>
                      <span className="text-xs font-medium text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-100">
                        {s.sinhala_title}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {s.description}
                    </p>

                    {/* Feature Highlights */}
                    <div className="pt-2 grid sm:grid-cols-3 gap-2.5">
                      {s.highlights.map((h, i) => (
                        <div
                          key={i}
                          className="flex items-center space-x-2 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-[11px] text-slate-700 font-medium"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                          <span>{h}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {content.comparison && <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            {content.comparison.title}
          </h2>
          <p className="text-xs text-slate-500">
            {content.comparison.description}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 pt-2">
          {/* Traditional Form Portals */}
          <div className="p-5 rounded-xl bg-red-50/60 border border-red-100 space-y-3">
            <div className="flex items-center space-x-2 text-red-700 font-bold text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{content.comparison.left_title}</span>
            </div>
            <ul className="space-y-2.5 text-xs text-slate-700">
              {content.comparison.left_points.map((point) => <li key={point} className="flex items-start space-x-2">
                <span className="text-red-500 font-bold">✕</span>
                <span>{point}</span>
              </li>)}
            </ul>
          </div>

          {/* CivicSense Triage */}
          <div className="p-5 rounded-xl bg-teal-50/60 border border-teal-100 space-y-3">
            <div className="flex items-center space-x-2 text-teal-800 font-bold text-sm">
              <ShieldCheck className="w-4 h-4 shrink-0 text-teal-600" />
              <span>{content.comparison.right_title}</span>
            </div>
            <ul className="space-y-2.5 text-xs text-slate-700">
              {content.comparison.right_points.map((point) => <li key={point} className="flex items-start space-x-2">
                <span className="text-teal-600 font-bold">✓</span>
                <span>{point}</span>
              </li>)}
            </ul>
          </div>
        </div>
      </div>}

      {/* Call to Action Footer */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 text-white p-8 sm:p-10 text-center space-y-5 shadow-lg">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          {content.call_to_action.title}
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto">
          {content.call_to_action.description}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to="/report">
            <Button variant="primary" size="lg" className="text-xs font-semibold py-2.5 px-6">
              <span>{content.call_to_action.report_button}</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </Link>
          <Link to={jurisdictionsPath}>
            <Button variant="outline" size="lg" className="text-xs font-semibold py-2.5 px-6 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900">
              <span>{content.call_to_action.rules_button}</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
