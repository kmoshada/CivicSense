import React, { useState, useEffect } from 'react';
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
  ArrowRight,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CivicApi, EmergencyService, Department } from '../services/api';

export interface HotlineItem {
  id: string;
  name: string;
  sinhalaName?: string;
  number: string;
  altNumber?: string;
  category: 'safety' | 'medical' | 'utility' | 'disaster' | 'roads';
  hours: string;
  description: string;
  icon: any;
  color: string;
  badge: string;
  badgeColor: string;
}

export const EmergencyHotlinesPage: React.FC = () => {
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [emergencyServices, setEmergencyServices] = useState<EmergencyService[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    Promise.all([
      CivicApi.getEmergencyServices().catch(() => []),
      CivicApi.getDepartments().catch(() => []),
    ])
      .then(([services, depts]) => {
        if (!isMounted) return;
        setEmergencyServices(services);
        setDepartments(depts);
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
  }, []);

  const hotlines: HotlineItem[] = React.useMemo(() => {
    // If dynamic emergency services exist in database, map them first
    if (emergencyServices.length > 0) {
      return emergencyServices.map((es) => {
        let category: 'safety' | 'medical' | 'utility' | 'disaster' | 'roads' = 'utility';
        let icon = Zap;
        let color = 'from-yellow-500 to-amber-600';
        let badge = 'Statutory Utility';
        let badgeColor = 'bg-yellow-100 text-yellow-800 border-yellow-200';

        if (es.category === 'police' || es.category === 'fire') {
          category = 'safety';
          icon = es.category === 'fire' ? Flame : ShieldAlert;
          color = 'from-blue-600 to-indigo-700';
          badge = es.category === 'fire' ? 'Fire & Rescue' : 'Public Safety & Police';
          badgeColor = 'bg-red-100 text-red-800 border-red-200';
        } else if (es.category === 'medical') {
          category = 'medical';
          icon = HeartPulse;
          color = 'from-rose-500 to-red-600';
          badge = 'Medical Emergency';
          badgeColor = 'bg-rose-100 text-rose-800 border-rose-200';
        } else if (es.category === 'disaster') {
          category = 'disaster';
          icon = AlertOctagon;
          color = 'from-amber-600 to-red-600';
          badge = 'Natural Disaster';
          badgeColor = 'bg-amber-100 text-amber-800 border-amber-200';
        } else if (es.category === 'utilities') {
          category = 'utility';
          icon = Droplet;
          color = 'from-sky-500 to-blue-600';
          badge = 'Essential Utility';
          badgeColor = 'bg-sky-100 text-sky-800 border-sky-200';
        }

        return {
          id: es.id,
          name: es.name,
          sinhalaName: es.name_si,
          number: es.short_code,
          altNumber: es.alternate_numbers?.[0],
          category,
          hours: es.available_24_7 ? '24/7 Rapid Response' : 'Official Operating Hours',
          description: es.description || `${es.operator} — ${es.jurisdiction_scope}`,
          icon,
          color,
          badge,
          badgeColor,
        };
      });
    }

    return departments
      .filter((d) => d.hotline || d.official_phone || d.phone)
      .map((d) => {
        const primaryNumber = d.hotline || d.official_phone || d.phone || 'N/A';
        const altNumber = (d.official_phone && d.official_phone !== primaryNumber) ? d.official_phone : (d.phone && d.phone !== primaryNumber ? d.phone : undefined);

        // Derive category, icon, styling from department properties
        let category: 'safety' | 'medical' | 'utility' | 'disaster' | 'roads' = 'utility';
        let icon = Zap;
        let color = 'from-yellow-500 to-amber-600';
        let badge = 'Statutory Utility';
        let badgeColor = 'bg-yellow-100 text-yellow-800 border-yellow-200';

        const idLower = d.id.toLowerCase();
        const catLower = (d.category || '').toLowerCase();

        if (idLower.includes('police') || idLower.includes('slp') || catLower.includes('police') || catLower.includes('safety')) {
          category = 'safety';
          icon = ShieldAlert;
          color = 'from-blue-600 to-indigo-700';
          badge = 'Public Safety & Police';
          badgeColor = 'bg-red-100 text-red-800 border-red-200';
        } else if (idLower.includes('ambulance') || idLower.includes('suwa') || catLower.includes('medical') || catLower.includes('health')) {
          category = 'medical';
          icon = HeartPulse;
          color = 'from-rose-500 to-red-600';
          badge = 'Medical Emergency';
          badgeColor = 'bg-rose-100 text-rose-800 border-rose-200';
        } else if (idLower.includes('dmc') || catLower.includes('disaster') || catLower.includes('emergency')) {
          category = 'disaster';
          icon = AlertOctagon;
          color = 'from-amber-600 to-red-600';
          badge = 'Natural Disaster';
          badgeColor = 'bg-amber-100 text-amber-800 border-amber-200';
        } else if (idLower.includes('rda') || catLower.includes('road') || catLower.includes('highway')) {
          category = 'roads';
          icon = Truck;
          color = 'from-emerald-600 to-teal-700';
          badge = 'Highway & Roads';
          badgeColor = 'bg-emerald-100 text-emerald-800 border-emerald-200';
        } else if (idLower.includes('nwsdb') || catLower.includes('water')) {
          category = 'utility';
          icon = Droplet;
          color = 'from-sky-500 to-blue-600';
          badge = 'Water Supply';
          badgeColor = 'bg-sky-100 text-sky-800 border-sky-200';
        } else if (idLower.includes('fire')) {
          category = 'safety';
          icon = Flame;
          color = 'from-red-600 to-rose-700';
          badge = 'Fire & Rescue';
          badgeColor = 'bg-red-100 text-red-800 border-red-200';
        }

        return {
          id: d.id,
          name: d.name,
          sinhalaName: d.name_si,
          number: primaryNumber,
          altNumber: altNumber,
          category,
          hours: '24/7 Official Dispatch',
          description: d.description || d.jurisdiction,
          icon,
          color,
          badge,
          badgeColor,
        };
      });
  }, [departments]);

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
      {loading ? (
        <div className="p-12 text-center text-slate-500 space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-sky-600" />
          <p className="text-sm">Loading emergency hotlines directory from civic database...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-center space-x-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <div>
            <p className="font-semibold text-sm">{error}</p>
            <p className="text-xs text-red-600 mt-0.5">Please ensure the civic backend is running on port 8000.</p>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-10 text-center text-slate-500 bg-white rounded-xl border border-slate-200">
          No matching hotlines found for "{search}".
        </div>
      ) : (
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
                    {item.sinhalaName && <p className="text-[11px] text-slate-500 font-medium">{item.sinhalaName}</p>}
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
      )}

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
