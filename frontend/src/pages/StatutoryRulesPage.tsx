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
  HelpCircle,
  FileText,
  Search,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CivicApi, RoutingRule, Department } from '../services/api';

export const StatutoryRulesPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rules, setRules] = useState<RoutingRule[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    Promise.all([
      CivicApi.getRoutingRules(),
      CivicApi.getDepartments(),
    ])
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
  }, []);

  const deptMap = React.useMemo(() => {
    const map = new Map<string, Department>();
    departments.forEach((d) => map.set(d.id.toLowerCase(), d));
    return map;
  }, [departments]);

  const authorities = React.useMemo(() => {
    return rules.map((r) => {
      const dept = deptMap.get(r.department_id.toLowerCase());
      const catLower = r.incident_category.toLowerCase();

      let category = 'municipal';
      let icon = Landmark;
      let color = 'from-emerald-500 to-teal-600';

      if (catLower.includes('road') || r.jurisdiction_type.includes('highway')) {
        category = 'roads';
        icon = Truck;
        color = 'from-amber-500 to-orange-600';
      } else if (catLower.includes('water')) {
        category = 'water';
        icon = Droplets;
        color = 'from-sky-500 to-blue-600';
      } else if (catLower.includes('power') || catLower.includes('electric') || r.department_id === 'ceb') {
        category = 'power';
        icon = Zap;
        color = 'from-yellow-500 to-amber-600';
      } else if (catLower.includes('disaster') || r.department_id === 'dmc') {
        category = 'disaster';
        icon = AlertTriangle;
        color = 'from-red-500 to-rose-600';
      }

      return {
        id: r.id,
        deptId: r.department_id,
        name: dept?.name || r.department_id.toUpperCase(),
        sinhalaName: dept?.name_si || '',
        category,
        icon,
        color,
        act: r.statutory_act,
        amendments: dept?.ministry || 'Statutory Authority of Sri Lanka',
        jurisdictionScope: r.description,
        demarcationRules: [
          `Category: ${r.incident_category.replace(/_/g, ' ')}`,
          `Jurisdiction Type: ${r.jurisdiction_type.replace(/_/g, ' ')}`,
          `Statutory Precedence Priority: Level ${r.priority}`,
          r.jurisdiction_identifier ? `Designation Identifier: ${r.jurisdiction_identifier}` : 'Islandwide statutory application',
        ],
        commonExamples: r.match_patterns && r.match_patterns.length > 0
          ? r.match_patterns.slice(0, 4).map((p) => `Verified trigger: "${p.replace(/\\b/g, '')}"`)
          : ['Statutory public infrastructure routing'],
        sla: `${dept?.response_sla_hours || 48} hours statutory response SLA`,
        hotline: dept?.hotline || dept?.official_phone || '1997 / 119',
        email: dept?.official_email || dept?.contact_email || 'info@gov.lk',
      };
    });
  }, [rules, deptMap]);

  const demarcationQuiz = [
    {
      question: 'A water pipe burst is gushing water across the public street. Who is responsible?',
      answer: 'National Water Supply & Drainage Board (NWSDB)',
      reason: 'Under NWSDB Law No. 2 of 1974, all distribution mains and underground pipes before consumer meters are the statutory duty of NWSDB.',
      badge: 'Public Infrastructure',
    },
    {
      question: 'A pothole has developed on Baseline Road (Route A1) in Colombo. CMC or RDA?',
      answer: 'Road Development Authority (RDA)',
      reason: 'Baseline Road is part of the National Highway Network (Class A). Under the RDA Act No. 73 of 1981, maintenance lies exclusively with the RDA, not Colombo Municipal Council.',
      badge: 'National Highway',
    },
    {
      question: 'Water is leaking from an overhead tank inside a private apartment complex. Can CivicSense route this to NWSDB?',
      answer: 'No — Classified as "Personal Case"',
      reason: 'Plumbing downstream of the consumer water meter is private domestic property. CivicSense filters this out to prevent institutional spam and provides domestic repair guidance instead.',
      badge: 'Personal Case',
    },
  ];

  const filteredAuthorities = authorities.filter((auth) => {
    const matchesSearch =
      auth.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      auth.act.toLowerCase().includes(searchQuery.toLowerCase()) ||
      auth.jurisdictionScope.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || auth.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      {/* Header */}
      <div className="space-y-4 max-w-3xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Statutory Jurisdictions & Routing Rules
        </h1>
        <p className="text-xs sm:text-sm text-slate-600">
          Understand the legal mandates and demarcation boundaries governing public authorities in Sri Lanka.
          CivicSense uses these exact parliamentary acts to route incidents with zero guesswork.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search acts, departments, road classes, or hazards..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50/50"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {[
            { id: 'all', label: 'All Jurisdictions' },
            { id: 'roads', label: 'Roads (RDA)' },
            { id: 'municipal', label: 'Municipal (CMC)' },
            { id: 'water', label: 'Water (NWSDB)' },
            { id: 'power', label: 'Power (CEB)' },
            { id: 'disaster', label: 'Disaster (DMC)' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedCategory(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                selectedCategory === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Authorities List */}
      {loading ? (
        <div className="p-12 text-center text-slate-500 space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-sky-600" />
          <p className="text-sm">Loading statutory jurisdiction rules from civic database...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-center space-x-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <div>
            <p className="font-semibold text-sm">{error}</p>
            <p className="text-xs text-red-600 mt-0.5">Please ensure the civic backend is running on port 8000.</p>
          </div>
        </div>
      ) : filteredAuthorities.length === 0 ? (
        <div className="p-10 text-center text-slate-500 bg-white rounded-xl border border-slate-200">
          No statutory rules match your search "{searchQuery}".
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAuthorities.map((auth) => {
            const isExpanded = expandedId === auth.id;
            const Icon = auth.icon;
            return (
              <Card key={auth.id} className="border border-slate-200 shadow-sm overflow-hidden transition">
                <div
                  onClick={() => setExpandedId(isExpanded ? null : auth.id)}
                  className="p-5 sm:p-6 cursor-pointer flex items-center justify-between gap-4 bg-white hover:bg-slate-50/70 transition"
                >
                  <div className="flex items-center space-x-4">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-tr ${auth.color} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{auth.name}</h3>
                        {auth.sinhalaName && <span className="text-xs text-slate-500 font-medium">({auth.sinhalaName})</span>}
                      </div>
                      <p className="text-xs text-brand-600 font-semibold mt-0.5">{auth.act}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <Badge variant="default" className="hidden sm:inline-flex text-[11px] font-medium border-slate-200">
                      SLA: {auth.sla}
                    </Badge>
                    <button className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Collapsible Details */}
                {isExpanded && (
                  <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-slate-100 bg-slate-50/40 space-y-5 animate-fade-in text-xs">
                    <div>
                      <h4 className="font-bold text-slate-900 mb-1">Statutory Jurisdiction Scope</h4>
                      <p className="text-slate-600">{auth.jurisdictionScope}</p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      {/* Demarcation Rules */}
                      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                        <div className="flex items-center space-x-2 text-slate-900 font-bold">
                          <Scale className="w-4 h-4 text-brand-600" />
                          <span>Statutory Demarcation Rules</span>
                        </div>
                        <ul className="space-y-1.5 text-slate-600">
                          {auth.demarcationRules.map((r, i) => (
                            <li key={i} className="flex items-start space-x-2">
                              <span className="text-brand-600 font-bold">•</span>
                              <span>{r}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Common Incidents */}
                      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                        <div className="flex items-center space-x-2 text-emerald-800 font-bold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Eligible Public Incidents</span>
                        </div>
                        <ul className="space-y-1.5 text-slate-600">
                          {auth.commonExamples.map((ex, i) => (
                            <li key={i} className="flex items-start space-x-2">
                              <span className="text-emerald-500 font-bold">✓</span>
                              <span>{ex}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Contact and Reporting Meta */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-[11px] text-slate-500 border-t border-slate-200/80">
                      <div className="flex flex-wrap items-center gap-4">
                        <span><strong>Hotline:</strong> {auth.hotline}</span>
                        <span><strong>Official Email:</strong> {auth.email}</span>
                        <span><strong>Statutory Mandate:</strong> {auth.amendments}</span>
                      </div>
                      <Link to="/report">
                        <Button variant="primary" size="sm" className="text-[11px] py-1 px-3">
                          <span>Report to {auth.deptId ? auth.deptId.toUpperCase() : 'AUTHORITY'}</span>
                          <ArrowRight className="w-3.5 h-3.5 ml-1" />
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

      {/* Demarcation Checklist / Interactive Quiz */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Demarcation Case Studies: Who is Truly Liable?
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Common Sri Lankan public infrastructure scenarios and how statutory rules decide authority accountability.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {demarcationQuiz.map((item, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <Badge variant="default" className="text-[10px] font-semibold bg-white border-slate-200">
                  {item.badge}
                </Badge>
                <p className="text-xs font-bold text-slate-900 leading-snug">{item.question}</p>
              </div>

              <div className="pt-2 border-t border-slate-200/70 space-y-1">
                <p className="text-xs font-bold text-brand-600">{item.answer}</p>
                <p className="text-[11px] text-slate-600 leading-relaxed">{item.reason}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
