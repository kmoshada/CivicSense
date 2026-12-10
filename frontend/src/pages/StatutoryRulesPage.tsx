import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Scale,
  Landmark,
  ShieldCheck,
  AlertTriangle,
  Building,
  Zap,
  Droplets,
  Truck,
  Search,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ContentSkeleton, SiteContentError } from '../components/SiteContentError';
import { CivicApi, RoutingRule, Department } from '../services/api';
import { useSiteContent } from '../hooks/useSiteContent';

interface IncidentCategory {
  id: string;
  label: string;
}

interface ContentList<T> {
  items: T[];
}

const categoryPresentation: Record<string, { icon: typeof Landmark; color: string }> = {
  road_damage: { icon: Truck, color: 'from-amber-500 to-orange-600' },
  water_leak: { icon: Droplets, color: 'from-sky-600 to-brand-700' },
  garbage: { icon: Building, color: 'from-emerald-600 to-teal-600' },
  streetlight: { icon: Zap, color: 'from-yellow-500 to-amber-600' },
  drainage: { icon: AlertTriangle, color: 'from-rose-500 to-red-600' },
  pollution: { icon: ShieldCheck, color: 'from-indigo-600 to-purple-600' },
  infrastructure_damage: { icon: Landmark, color: 'from-slate-600 to-slate-800' },
};

export const StatutoryRulesPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [rulesAttempt, setRulesAttempt] = useState(0);
  const { content: categoryContent, error: categoryError, retry: retryCategories } =
    useSiteContent<ContentList<IncidentCategory>>('incident_categories');

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    Promise.all([CivicApi.getRoutingRules(), CivicApi.getDepartments()])
      .then(([rulesData, deptsData]) => {
        if (!isMounted) return;
        setRules(rulesData || []);
        setDepartments(deptsData || []);
        if (rulesData && rulesData.length > 0) {
          setExpandedId(rulesData[0].id);
        }
        setError(null);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error('Failed to load routing rules and departments:', err);
        setError('Failed to load statutory rules directory from database.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [rulesAttempt]);

  const retryPage = () => {
    retryCategories();
    setRulesAttempt((attempt) => attempt + 1);
  };

  const deptMap = React.useMemo(() => {
    const map = new Map<string, Department>();
    departments.forEach((d) => map.set(d.id.toLowerCase(), d));
    return map;
  }, [departments]);

  const authorities = React.useMemo(() => {
    return rules.map((r) => {
      const dept = deptMap.get(r.department_id.toLowerCase());
      const category = r.incident_category;
      const presentation = categoryPresentation[category] ?? {
        icon: Landmark,
        color: 'from-slate-600 to-slate-800',
      };
      const categoryLabel = categoryContent?.items.find((item) => item.id === category)?.label ?? category;
      const slaHours = dept?.response_sla_hours;

      return {
        id: r.id,
        deptId: r.department_id,
        name: dept?.name || r.department_id.toUpperCase(),
        sinhalaName: dept?.name_si || '',
        category,
        icon: presentation.icon,
        color: presentation.color,
        act: r.statutory_act,
        jurisdictionScope: r.description,
        demarcationRules: [
          `Category: ${categoryLabel}`,
          `Jurisdiction Type: ${r.jurisdiction_type.replace(/_/g, ' ')}`,
          `Statutory Precedence Priority: Level ${r.priority}`,
          ...(r.jurisdiction_identifier ? [`Designation Identifier: ${r.jurisdiction_identifier}`] : []),
        ],
        commonExamples: r.match_patterns && r.match_patterns.length > 0 ? r.match_patterns.slice(0, 4) : [],
        slaHours,
        hotline: dept?.hotline || dept?.official_phone || '',
        email: dept?.official_email || dept?.contact_email || '',
        mandate: dept?.ministry || '',
      };
    });
  }, [rules, deptMap, categoryContent]);

  const filteredAuthorities = authorities.filter((auth) => {
    const matchesSearch =
      auth.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      auth.act.toLowerCase().includes(searchQuery.toLowerCase()) ||
      auth.jurisdictionScope.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || auth.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="space-y-3 max-w-3xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-700 bg-brand-50 px-3 py-1 rounded-full border border-brand-200/80">
          <Scale className="w-3.5 h-3.5" />
          <span>Legislative Framework</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Statutory Jurisdictions &amp; Routing Rules
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          Explore the Sri Lankan parliamentary acts and asset demarcation boundaries CivicSense uses to match every report to the legally mandated authority.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search acts, departments, road classes, or hazards..."
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[{ id: 'all', label: 'All Jurisdictions' }, ...(categoryContent?.items ?? [])].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategory(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  selectedCategory === tab.id
                    ? 'bg-brand-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {categoryError && (
        <SiteContentError
          title="Incident category filters are unavailable"
          error={categoryError}
          onRetry={retryCategories}
        />
      )}

      {/* Authorities List */}
      {loading ? (
        <div className="space-y-4" aria-busy="true" aria-live="polite">
          {[1, 2, 3, 4].map((item) => (
            <ContentSkeleton key={item} className="h-24" />
          ))}
        </div>
      ) : error ? (
        <SiteContentError title="Routing rules are unavailable" error={error} onRetry={retryPage} />
      ) : filteredAuthorities.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-500">
          No statutory rules match your search &ldquo;{searchQuery}&rdquo;.
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredAuthorities.map((auth) => {
            const isExpanded = expandedId === auth.id;
            const Icon = auth.icon;
            return (
              <Card key={auth.id} className="p-0 overflow-hidden transition-all">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : auth.id)}
                  aria-expanded={isExpanded}
                  className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 bg-white hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${auth.color} text-white flex items-center justify-center shrink-0 shadow-sm`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base sm:text-lg font-bold text-slate-900">{auth.name}</h3>
                        {auth.sinhalaName && (
                          <span className="text-xs text-teal-700 font-medium sinhala-font">
                            ({auth.sinhalaName})
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-brand-700 font-semibold mt-0.5">{auth.act}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {auth.slaHours != null && (
                      <Badge variant="default" className="hidden sm:inline-flex">
                        SLA: {auth.slaHours}h
                      </Badge>
                    )}
                    <div className="p-1.5 rounded-xl bg-slate-100 text-slate-500">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-slate-100 bg-slate-50/50 space-y-5 animate-fade-in text-sm">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                        Statutory Jurisdiction Scope
                      </h4>
                      <p className="text-slate-700 leading-relaxed">{auth.jurisdictionScope}</p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="bg-white p-4 rounded-xl border border-slate-200/80 space-y-2.5">
                        <div className="flex items-center gap-2 text-slate-900 font-bold text-xs uppercase tracking-wider">
                          <Scale className="w-4 h-4 text-brand-700" />
                          <span>Demarcation Criteria</span>
                        </div>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600">
                          {auth.demarcationRules.map((r, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-brand-600 font-bold">•</span>
                              <span>{r}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-white p-4 rounded-xl border border-slate-200/80 space-y-2.5">
                        <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs uppercase tracking-wider">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Eligible Public Incidents</span>
                        </div>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600">
                          {auth.commonExamples.map((ex, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-emerald-600 font-bold">✓</span>
                              <span>{ex}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-xs text-slate-600 border-t border-slate-200/80">
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                        {auth.hotline && (
                          <span>
                            <strong className="text-slate-800">Hotline:</strong> {auth.hotline}
                          </span>
                        )}
                        {auth.email && (
                          <span>
                            <strong className="text-slate-800">Email:</strong> {auth.email}
                          </span>
                        )}
                        {auth.mandate && (
                          <span>
                            <strong className="text-slate-800">Ministry:</strong> {auth.mandate}
                          </span>
                        )}
                      </div>
                      <Link to="/report">
                        <Button variant="primary" size="sm">
                          <span>Report to {auth.deptId ? auth.deptId.toUpperCase() : 'Authority'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
