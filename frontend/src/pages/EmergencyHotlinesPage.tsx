import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PhoneCall,
  AlertOctagon,
  ShieldAlert,
  Flame,
  Zap,
  Droplet,
  Truck,
  HeartPulse,
  Info,
  Search,
  ExternalLink,
  LifeBuoy,
  Phone,
  ArrowRight
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export const EmergencyHotlinesPage: React.FC = () => {
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');

  const hotlines = [
    {
      id: 'police',
      name: 'Sri Lanka Police Emergency Service',
      sinhalaName: 'ශ්‍රී ලංකා පොලිස් හදිසි ඇමතුම් ඒකකය',
      number: '119',
      altNumber: '011-2433333',
      category: 'safety',
      hours: '24/7 National Dispatch',
      description: 'Immediate police response for life safety threats, criminal acts, highway blockages, and severe public disorder.',
      icon: ShieldAlert,
      color: 'from-blue-600 to-indigo-700',
      badge: 'Critical Life Safety',
      badgeColor: 'bg-red-100 text-red-800 border-red-200',
    },
    {
      id: 'suwaseriya',
      name: '1990 Suwa Seriya Ambulance',
      sinhalaName: 'සුවසැරිය නොමිලේ ගිලන්රථ සේවාව',
      number: '1990',
      category: 'medical',
      hours: '24/7 Islandwide Emergency',
      description: 'Free pre-hospital emergency medical service and paramedic rapid response across all 25 districts in Sri Lanka.',
      icon: HeartPulse,
      color: 'from-rose-500 to-red-600',
      badge: 'Medical Emergency',
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
    },
    {
      id: 'dmc',
      name: 'Disaster Management Centre (DMC)',
      sinhalaName: 'ආපදා කළමනාකරණ මධ්‍යස්ථානය',
      number: '117',
      altNumber: '011-2136136',
      category: 'disaster',
      hours: '24/7 Early Warning',
      description: 'Landslide warnings, flash flood advisories, reservoir spill alarms, tsunami bulletins, and emergency disaster rescue coordination.',
      icon: AlertOctagon,
      color: 'from-amber-600 to-red-600',
      badge: 'Natural Disaster',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    },
    {
      id: 'ceb',
      name: 'Ceylon Electricity Board (CEB) Breakdown',
      sinhalaName: 'ලංකා විදුලිබල මණ්ඩලය හදිසි බිඳවැටීම්',
      number: '1987',
      category: 'utility',
      hours: '24/7 Islandwide Call Centre',
      description: 'Report live fallen power cables, exploded pole transformers, sparking overhead lines, and regional grid power outages.',
      icon: Zap,
      color: 'from-yellow-500 to-amber-600',
      badge: 'Electrical Hazard',
      badgeColor: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    },
    {
      id: 'leco',
      name: 'Lanka Electricity Company (LECO)',
      sinhalaName: 'ලෙකෝ විදුලි බිඳවැටීම් ක්ෂණික ඇමතුම්',
      number: '1910',
      category: 'utility',
      hours: '24/7 Customer Breakdown',
      description: 'Electrical hazards and grid distribution failures within the LECO operational franchise areas (Western coastal belt).',
      icon: Zap,
      color: 'from-amber-500 to-orange-600',
      badge: 'Electrical Hazard',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    },
    {
      id: 'nwsdb',
      name: 'Water Board (NWSDB) Emergency Centre',
      sinhalaName: 'ජල සම්පාදන මණ්ඩලය පැය 24 සේවා මධ්‍යස්ථානය',
      number: '1939',
      category: 'utility',
      hours: '24/7 National Call Centre',
      description: 'Critical water main bursts gushing on public roadways, complete municipal supply cutoffs, and severe contamination.',
      icon: Droplet,
      color: 'from-sky-500 to-blue-600',
      badge: 'Water Supply Burst',
      badgeColor: 'bg-sky-100 text-sky-800 border-sky-200',
    },
    {
      id: 'rda',
      name: 'RDA Expressway Operations & Highway Emergencies',
      sinhalaName: 'අධිවේගී මාර්ග මෙහෙයුම් සහ නඩත්තු ඒකකය',
      number: '1969',
      altNumber: '1997',
      category: 'roads',
      hours: '24/7 Expressway Patrol',
      description: 'Vehicle breakdowns, major obstacles, or structural accidents on the E01 (Southern), E02 (Outer Circular), and E04 (Central) Expressways.',
      icon: Truck,
      color: 'from-emerald-600 to-teal-700',
      badge: 'Highway Emergency',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    },
    {
      id: 'fire',
      name: 'Fire & Rescue Services (Colombo & Municipalities)',
      sinhalaName: 'ගිනි නිවන සහ මුදාගැනීමේ සේවා ඒකකය',
      number: '110',
      altNumber: '011-2422222',
      category: 'safety',
      hours: '24/7 Emergency Response',
      description: 'Structural fires, chemical spills, vehicular extrications, and localized urban rescue services.',
      icon: Flame,
      color: 'from-red-600 to-rose-700',
      badge: 'Fire & Rescue',
      badgeColor: 'bg-red-100 text-red-800 border-red-200',
    },
    {
      id: 'tourist-police',
      name: 'Sri Lanka Tourist Police',
      sinhalaName: 'සංචාරක පොලිස් ඒකකය',
      number: '1912',
      category: 'safety',
      hours: '24/7 Assistance',
      description: 'Dedicated assistance and rapid response for foreign travelers and tourism zone incidents.',
      icon: LifeBuoy,
      color: 'from-teal-600 to-cyan-700',
      badge: 'Tourist Support',
      badgeColor: 'bg-teal-100 text-teal-800 border-teal-200',
    },
  ];

  const filtered = hotlines.filter((h) => {
    const matchesSearch =
      h.name.toLowerCase().includes(search.toLowerCase()) ||
      h.number.includes(search) ||
      h.description.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || h.category === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      {/* Header */}
      <div className="space-y-4 max-w-3xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Sri Lanka Emergency Hotlines
        </h1>
        <p className="text-xs sm:text-sm text-slate-600">
          Direct telephone access to national emergency dispatch centers. If an incident poses an immediate threat to human life or public safety, dial the relevant hotline immediately before filing a formal report on CivicSense.
        </p>
      </div>

      {/* Critical Triage Notice */}
      <div className="bg-amber-50 border-l-4 border-amber-500 p-4 sm:p-5 rounded-r-xl space-y-2 text-xs text-amber-900 shadow-xs">
        <div className="flex items-center space-x-2 font-bold text-amber-950">
          <AlertOctagon className="w-4 h-4 text-amber-600 shrink-0" />
          <span>When to Call Immediately vs. When to Report on CivicSense</span>
        </div>
        <p className="text-amber-800 leading-relaxed">
          <strong>Call Directly:</strong> Active fallen live electric wires, slope landslides in progress, burst water mains undermining road foundations, or serious accidents — dial <strong>119</strong>, <strong>1987</strong>, or <strong>117</strong> immediately.
        </p>
        <p className="text-amber-800 leading-relaxed">
          <strong>Use CivicSense:</strong> Damaged road asphalt, missing manhole covers, clogged storm gutters, leaning streetlights, or non-emergency public infrastructure defects that require formal statutory accountability.
        </p>
      </div>

      {/* Search and Category Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hotlines by name, number, or emergency type..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {[
            { id: 'all', label: 'All Hotlines' },
            { id: 'safety', label: 'Police & Fire' },
            { id: 'medical', label: 'Ambulance' },
            { id: 'utility', label: 'Power & Water' },
            { id: 'disaster', label: 'Disaster (DMC)' },
            { id: 'roads', label: 'Expressway' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setFilter(cat.id)}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                filter === cat.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hotline Cards Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.id} className="border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between overflow-hidden">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${item.color} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <Badge variant="default" className={`text-[10px] font-semibold ${item.badgeColor}`}>
                    {item.badge}
                  </Badge>
                </div>

                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900 leading-snug">{item.name}</h3>
                  <p className="text-[11px] text-slate-500 font-medium">{item.sinhalaName}</p>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed min-h-[3rem]">
                  {item.description}
                </p>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{item.hours}</span>
                  {item.altNumber && <span>Alt: {item.altNumber}</span>}
                </div>
              </CardContent>

              {/* Action Call Bar */}
              <div className="p-4 bg-slate-50 border-t border-slate-100">
                <a
                  href={`tel:${item.number}`}
                  className="w-full flex items-center justify-center space-x-2 py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm tracking-wide transition shadow-sm hover:shadow"
                >
                  <PhoneCall className="w-4 h-4 text-teal-400 animate-pulse" />
                  <span>Dial {item.number}</span>
                </a>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Preparedness Guidelines */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
          Immediate Public Safety Protocols
        </h2>

        <div className="grid md:grid-cols-3 gap-5 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h3 className="font-bold text-slate-900 flex items-center space-x-2">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Fallen Electric Wires</span>
            </h3>
            <p className="text-slate-600 leading-relaxed">
              Maintain a minimum distance of at least 10 meters (33 feet). Do not touch wet ground or puddle water near the cable. Call <strong>1987 (CEB)</strong> or <strong>1910 (LECO)</strong> immediately.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h3 className="font-bold text-slate-900 flex items-center space-x-2">
              <AlertOctagon className="w-4 h-4 text-rose-500" />
              <span>Landslide Slope Cracks</span>
            </h3>
            <p className="text-slate-600 leading-relaxed">
              If deep fissures appear on hillsides or tree trunks lean suddenly during heavy rainfall, evacuate to designated safety shelters immediately and notify <strong>117 (DMC)</strong>.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h3 className="font-bold text-slate-900 flex items-center space-x-2">
              <Droplet className="w-4 h-4 text-sky-500" />
              <span>High-Pressure Burst Mains</span>
            </h3>
            <p className="text-slate-600 leading-relaxed">
              Avoid driving vehicles over bubbling or submerged asphalt as subterranean erosion can cause sinkholes. Alert the nearest traffic police or dial <strong>1939 (NWSDB)</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
