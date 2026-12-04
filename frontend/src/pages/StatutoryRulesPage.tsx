import React, { useState } from 'react';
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
  ArrowRight
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export const StatutoryRulesPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>('rda');

  const authorities = [
    {
      id: 'rda',
      name: 'Road Development Authority (RDA)',
      sinhalaName: 'මාර්ග සංවර්ධන අධිකාරිය',
      category: 'roads',
      icon: Truck,
      color: 'from-amber-500 to-orange-600',
      act: 'Road Development Authority Act No. 73 of 1981',
      amendments: 'Thoroughfares Ordinance No. 10 of 1861',
      jurisdictionScope: 'National Highway Network (Class A & B Roads), Expressways, and Major Bridges.',
      demarcationRules: [
        'Mandated exclusively for Class A (inter-provincial arterial) and Class B (major connecting) highways.',
        'Responsible for culverts, road reservations, and bridges across national highway corridors.',
        'Excludes local by-roads, lanes, and municipal roads managed by Municipal Councils / Pradeshiya Sabhas.',
      ],
      commonExamples: [
        'Potholes on Galle Road (A2) or Kandy Road (A1)',
        'Collapse of highway retaining wall or culvert',
        'Expressway damage or median barrier destruction',
      ],
      notResponsibleFor: [
        'Internal residential lane potholes (CMC/Local Council)',
        'Private road access or commercial pavement entrances',
      ],
      sla: '24-48 hours for critical highway hazards',
      hotline: '1969 / 1997',
      email: 'info@rda.gov.lk',
    },
    {
      id: 'cmc',
      name: 'Colombo Municipal Council (CMC) / Local Authorities',
      sinhalaName: 'කොළඹ මහ නගර සභාව / පළාත් පාලන ආයතන',
      category: 'municipal',
      icon: Landmark,
      color: 'from-emerald-500 to-teal-600',
      act: 'Municipal Councils Ordinance No. 29 of 1947',
      amendments: 'Pradeshiya Sabhas Act No. 15 of 1987 / Urban Councils Ordinance',
      jurisdictionScope: 'Local municipal by-roads, stormwater drainage, street lighting, public sanitation, and solid waste.',
      demarcationRules: [
        'Manages all municipal roads and by-lanes within city limits not classified as Class A/B.',
        'Responsible for street stormwater gutters, municipal drains, and public park maintenance.',
        'Maintains municipal street lamps (excluding CEB high-tension grid distribution).',
      ],
      commonExamples: [
        'Broken municipal drain cover on a residential road',
        'Clogged public storm sewer causing localized road flooding',
        'Non-functional municipal streetlights in neighborhood',
        'Uncollected public road garbage dumping',
      ],
      notResponsibleFor: [
        'Private property drains or domestic roof gutters',
        'Class A National Highway carriageway damage',
        'High-voltage transformer breakdowns (CEB)',
      ],
      sla: '48-72 hours for municipal drainage and road hazards',
      hotline: '011-2693152',
      email: 'info@colombo.mc.gov.lk',
    },
    {
      id: 'nwsdb',
      name: 'National Water Supply & Drainage Board (NWSDB)',
      sinhalaName: 'ජාතික ජල සම්පාදන හා ජලාපවහන මණ්ඩලය',
      category: 'water',
      icon: Droplets,
      color: 'from-sky-500 to-blue-600',
      act: 'National Water Supply and Drainage Board Law No. 2 of 1974',
      amendments: 'Public Utilities Commission of Sri Lanka (PUCSL) Act',
      jurisdictionScope: 'Public drinking water supply mains, distribution pipelines, public fire hydrants, and municipal sewerage.',
      demarcationRules: [
        'Statutory liability applies to all distribution pipes up to the citizen water meter.',
        'Burst water mains on public roadways or roadside verges are under NWSDB jurisdiction.',
        'Post-meter domestic plumbing is the sole responsibility of the private property owner.',
      ],
      commonExamples: [
        'Burst water main flooding public roadway',
        'Low pressure or water contamination in municipal supply lines',
        'Damaged public fire hydrant or road stopcock valve',
      ],
      notResponsibleFor: [
        'Leaking domestic taps or pipes inside private homes',
        'Post-meter residential water leaks',
        'Open storm drains (Local Municipal Council)',
      ],
      sla: '4-8 hours for active water main bursts',
      hotline: '1939',
      email: 'callcentre@waterboard.lk',
    },
    {
      id: 'ceb',
      name: 'Ceylon Electricity Board (CEB) / LECO',
      sinhalaName: 'ලංකා විදුලිබල මණ්ඩලය',
      category: 'power',
      icon: Zap,
      color: 'from-yellow-500 to-amber-600',
      act: 'Ceylon Electricity Board Act No. 20 of 2009',
      amendments: 'Sri Lanka Electricity Act No. 20 of 2009 (amended 2024)',
      jurisdictionScope: 'National transmission grid, distribution poles, roadside transformers, and overhead cables.',
      demarcationRules: [
        'Covers all infrastructure up to the consumer electricity service meter and service drop.',
        'Damaged or leaning utility poles, sparked transformers, and fallen roadside cables.',
        'Internal house wiring or private circuit breakers are strictly private domestic property.',
      ],
      commonExamples: [
        'Fallen live power cable on public road (CRITICAL)',
        'Leaning or damaged electricity concrete pole',
        'Sparking roadside distribution transformer',
      ],
      notResponsibleFor: [
        'Internal domestic circuit breaker trips',
        'Domestic wiring faults inside private premises',
        'Municipal decorative street lights (Local Council)',
      ],
      sla: 'Immediate dispatch for live cable and spark hazards',
      hotline: '1987 (CEB) / 1910 (LECO)',
      email: 'gm@ceb.lk',
    },
    {
      id: 'dmc',
      name: 'Disaster Management Centre (DMC) & NBRO',
      sinhalaName: 'ආපදා කළමනාකරණ මධ්‍යස්ථානය / ජාතික ගොඩනැගිලි පර්යේෂණ සංවිධානය',
      category: 'disaster',
      icon: AlertTriangle,
      color: 'from-red-500 to-rose-600',
      act: 'Sri Lanka Disaster Management Act No. 13 of 2005',
      amendments: 'National Building Research Organisation (NBRO) Mandate',
      jurisdictionScope: 'Natural disaster early warning, landslide hazard zones, river flood alerts, and emergency evacuation.',
      demarcationRules: [
        'Monitors slope stability, active earth slips, and geological fracture zones.',
        'Issues official evacuation advisories and coordinates tri-forces disaster response.',
        'Does not perform standard road resurfacing or routine municipal cleaning.',
      ],
      commonExamples: [
        'Cracks appearing on hillside road slope or embankment',
        'Active landslide or rockfall blocking public corridor',
        'Major river overflow threatening surrounding communities',
      ],
      notResponsibleFor: [
        'Routine localized drainage clogs during normal rain',
        'Minor road surface wear or routine potholes',
      ],
      sla: 'Immediate 24/7 disaster alert coordination',
      hotline: '117',
      email: 'info@dmc.gov.lk',
    },
  ];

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
                      <span className="text-xs text-slate-500 font-medium">({auth.sinhalaName})</span>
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
                      <span><strong>Amending Statutes:</strong> {auth.amendments}</span>
                    </div>
                    <Link to="/report">
                      <Button variant="primary" size="sm" className="text-[11px] py-1 px-3">
                        <span>Report to {auth.id.toUpperCase()}</span>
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
