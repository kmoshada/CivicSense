import React, { useState, useEffect } from 'react';
import {
  PhoneCall,
  AlertOctagon,
  ShieldAlert,
  Flame,
  Zap,
  Droplet,
  HeartPulse,
  Search,
  type LucideIcon,
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { CivicApi, EmergencyService } from '../services/api';
import { ContentSkeleton, SiteContentError } from '../components/SiteContentError';
import { useSiteContent } from '../hooks/useSiteContent';

export interface HotlineItem {
  id: string;
  name: string;
  sinhalaName?: string;
  number: string;
  altNumber?: string;
  category: string;
  hours: string;
  description: string;
  icon: LucideIcon;
  color: string;
  badge: string;
  badgeColor: string;
}

interface EmergencyGuidance {
  title: string;
  description: string;
  triage_title: string;
  call_directly: string;
  use_civic_sense: string;
  categories: Array<{ id: string; label: string }>;
  protocols_title: string;
  protocols: Array<{ icon: string; title: string; description: string }>;
}

const categoryPresentation: Record<string, { icon: LucideIcon; color: string }> = {
  safety: { icon: ShieldAlert, color: 'from-brand-700 to-indigo-700' },
  medical: { icon: HeartPulse, color: 'from-rose-600 to-red-600' },
  utility: { icon: Droplet, color: 'from-sky-600 to-brand-700' },
  disaster: { icon: AlertOctagon, color: 'from-amber-600 to-orange-600' },
  roads: { icon: Zap, color: 'from-emerald-600 to-teal-700' },
};

const defaultPresentation = { icon: ShieldAlert, color: 'from-slate-600 to-slate-800' };

const serviceCategoryToFilter: Record<string, string> = {
  police: 'safety',
  fire: 'safety',
  child_protection: 'safety',
  child_women_protection: 'safety',
  medical: 'medical',
  disaster: 'disaster',
  utilities: 'utility',
  utility: 'utility',
  roads: 'roads',
  general: 'utility',
};

export const EmergencyHotlinesPage: React.FC = () => {
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [emergencyServices, setEmergencyServices] = useState<EmergencyService[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [serviceAttempt, setServiceAttempt] = useState(0);
  const { content: guidance, loading: guidanceLoading, error: guidanceError, retry: retryGuidance } =
    useSiteContent<EmergencyGuidance>('emergency_guidance');

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    CivicApi.getEmergencyServices()
      .then((services) => {
        if (!isMounted) return;
        setEmergencyServices(services);
        setError(null);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error('Failed to load emergency hotlines:', err);
        setError('Failed to load authoritative emergency contact directory from database.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [serviceAttempt]);

  const retryPage = () => {
    retryGuidance();
    setServiceAttempt((attempt) => attempt + 1);
  };

  const hotlines: HotlineItem[] = React.useMemo(() => {
    return emergencyServices.map((service) => {
      const category = serviceCategoryToFilter[service.category] || 'safety';
      const presentation = categoryPresentation[category] || defaultPresentation;
      const label = guidance?.categories.find((item) => item.id === category)?.label ?? category;
      const altNumber = service.alternate_numbers?.[0] || service.alternative_numbers?.[0];
      const hours =
        service.available_24_7 || service.operating_hours === '24/7'
          ? 'Available 24/7'
          : service.operating_hours || 'Operating hours vary';
      const description =
        service.description ||
        (service.operator && service.jurisdiction_scope
          ? `${service.operator} — ${service.jurisdiction_scope}`
          : service.operator || 'Emergency dispatch');

      return {
        id: service.id,
        name: service.name,
        sinhalaName: service.name_si,
        number: service.short_code,
        altNumber,
        category,
        hours,
        description,
        icon: service.category === 'fire' ? Flame : presentation.icon,
        color: presentation.color,
        badge: label,
        badgeColor: 'bg-brand-50 text-brand-800 border-brand-200/80',
      };
    });
  }, [emergencyServices, guidance]);

  const filtered = hotlines.filter((h) => {
    const matchesSearch =
      h.name.toLowerCase().includes(search.toLowerCase()) ||
      h.number.includes(search) ||
      h.description.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || h.category === filter;
    return matchesSearch && matchesFilter;
  });

  if (loading || guidanceLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" aria-live="polite">
        <div className="max-w-3xl space-y-3">
          <ContentSkeleton className="h-10 max-w-md" />
          <ContentSkeleton className="h-8 max-w-2xl" />
        </div>
        <ContentSkeleton className="h-28" />
        <ContentSkeleton className="h-20" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <ContentSkeleton key={item} className="h-64" />
          ))}
        </div>
      </div>
    );
  }

  if (error || guidanceError || !guidance) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <SiteContentError
          title="Emergency directory is unavailable"
          error={error || guidanceError || 'Emergency guidance is missing from the database.'}
          onRetry={retryPage}
        />
      </div>
    );
  }

  return (
    <div className="py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="space-y-3 max-w-3xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200/80">
          <PhoneCall className="w-3.5 h-3.5" />
          <span>Immediate Assistance</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {guidance.title}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{guidance.description}</p>
      </div>

      {/* Critical Triage Notice */}
      <div className="bg-amber-50/90 border border-amber-200/90 border-l-4 border-l-amber-500 p-5 sm:p-6 rounded-2xl space-y-2 text-sm text-amber-950 shadow-2xs">
        <div className="flex items-center gap-2 font-bold text-amber-950">
          <AlertOctagon className="w-5 h-5 text-amber-600 shrink-0" />
          <span>{guidance.triage_title}</span>
        </div>
        <p className="text-amber-900 leading-relaxed">{guidance.call_directly}</p>
        <p className="text-amber-900/90 leading-relaxed">{guidance.use_civic_sense}</p>
      </div>

      {/* Search & Category Filters */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hotlines by name, short code, or emergency type..."
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {guidance.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilter(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  filter === cat.id
                    ? 'bg-brand-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Hotline Cards */}
      {filtered.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-500">
          No matching hotlines found for &ldquo;{search}&rdquo;.
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.id}
                className="p-0 hover:shadow-civic-lg transition-all flex flex-col justify-between overflow-hidden"
              >
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${item.color} text-white flex items-center justify-center shrink-0 shadow-sm`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <Badge variant="default" className={item.badgeColor}>
                      {item.badge}
                    </Badge>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-slate-900 leading-snug">{item.name}</h3>
                    {item.sinhalaName && (
                      <p className="text-xs text-teal-700 font-semibold sinhala-font">{item.sinhalaName}</p>
                    )}
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed min-h-[3rem]">{item.description}</p>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="font-medium">{item.hours}</span>
                    {item.altNumber && <span className="font-mono">Alt: {item.altNumber}</span>}
                  </div>
                </CardContent>

                <div className="p-4 bg-slate-50/90 border-t border-slate-100">
                  <a
                    href={`tel:${item.number}`}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm tracking-wide transition-colors shadow-xs"
                  >
                    <PhoneCall className="w-4 h-4 text-white" />
                    <span>Dial {item.number}</span>
                  </a>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Preparedness Guidelines */}
      <Card className="p-6 sm:p-8 space-y-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          {guidance.protocols_title}
        </h2>

        <div className="grid md:grid-cols-3 gap-5">
          {guidance.protocols.map((protocol) => {
            const Icon = protocol.icon === 'power' ? Zap : protocol.icon === 'water' ? Droplet : AlertOctagon;
            return (
              <div
                key={protocol.title}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5"
              >
                <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <Icon className="w-4 h-4 text-brand-700 shrink-0" />
                  <span>{protocol.title}</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{protocol.description}</p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
