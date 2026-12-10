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
  XCircle,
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
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" aria-live="polite">
        <div className="mx-auto max-w-3xl space-y-3 pb-4 text-center">
          <ContentSkeleton className="mx-auto h-10 max-w-md" />
          <ContentSkeleton className="mx-auto h-8 max-w-2xl" />
        </div>
        {[1, 2, 3, 4, 5].map((item) => (
          <ContentSkeleton key={item} className="h-40" />
        ))}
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
    <div className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="inline-block text-xs font-bold uppercase tracking-wider text-brand-700 bg-brand-50 px-3 py-1 rounded-full border border-brand-200/80">
          Step-by-Step Guide
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {content.title}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{content.description}</p>
      </div>

      {/* Process Steps */}
      <div className="space-y-5">
        {content.steps.map((s) => {
          const Icon = stepIcons[s.icon] ?? HelpCircle;
          return (
            <Card key={s.step} className="p-0 overflow-hidden hover:shadow-civic-lg transition-all">
              <CardContent className="p-6 sm:p-8">
                <div className="flex flex-col md:flex-row md:items-start gap-6">
                  <div className="flex items-center md:flex-col justify-between md:justify-center shrink-0 gap-3">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${s.color} text-white flex items-center justify-center font-display font-extrabold text-xl shadow-sm`}
                    >
                      {s.step}
                    </div>
                    <span
                      className={`px-3 py-0.5 rounded-full text-xs font-semibold border ${s.badge_color}`}
                    >
                      {s.tag}
                    </span>
                  </div>

                  <div className="flex-1 space-y-3.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Icon className="w-5 h-5 text-brand-700 shrink-0" />
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900">{s.title}</h2>
                      <span className="text-xs font-semibold text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded-lg border border-teal-200/70 sinhala-font">
                        {s.sinhala_title}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{s.description}</p>

                    <div className="pt-1 grid sm:grid-cols-3 gap-2.5">
                      {s.highlights.map((h, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-2 bg-slate-50 border border-slate-200/70 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 font-medium"
                        >
                          <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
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

      {/* Comparison */}
      {content.comparison && (
        <Card className="p-6 sm:p-8 space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {content.comparison.title}
            </h2>
            <p className="text-sm text-slate-600">{content.comparison.description}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-5 pt-2">
            <div className="p-6 rounded-2xl bg-rose-50/60 border border-rose-200/80 space-y-3.5">
              <div className="flex items-center gap-2 text-rose-800 font-bold text-base">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span>{content.comparison.left_title}</span>
              </div>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {content.comparison.left_points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-6 rounded-2xl bg-teal-50/70 border border-teal-200/80 space-y-3.5">
              <div className="flex items-center gap-2 text-teal-900 font-bold text-base">
                <ShieldCheck className="w-5 h-5 shrink-0 text-teal-600" />
                <span>{content.comparison.right_title}</span>
              </div>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {content.comparison.right_points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      )}

      {/* CTA */}
      <div className="rounded-3xl bg-slate-900 bg-gradient-to-br from-slate-900 via-brand-900 to-teal-900 text-white p-8 sm:p-12 text-center space-y-5 shadow-civic-lg">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          {content.call_to_action.title}
        </h2>
        <p className="text-sm sm:text-base text-brand-100/90 max-w-2xl mx-auto leading-relaxed">
          {content.call_to_action.description}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to="/report">
            <Button size="lg" className="bg-white text-brand-900 hover:bg-brand-50 px-6">
              <span>{content.call_to_action.report_button}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link to={jurisdictionsPath}>
            <Button
              variant="ghost"
              size="lg"
              className="text-white border border-white/25 hover:bg-white/10 hover:text-white px-6"
            >
              <span>{content.call_to_action.rules_button}</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
