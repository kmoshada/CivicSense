import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Phone,
  Mail,
  Globe,
  ShieldCheck,
  AlertCircle,
  Search,
  ArrowRight,
  Building2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { CivicApi, Department } from '../services/api';

export const DepartmentsPage: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = () => {
    setIsLoading(true);
    setError(null);
    CivicApi.getDepartments()
      .then(setDepartments)
      .catch((err: any) => {
        console.error('Fetch departments error:', err);
        setError(err?.message || 'Failed to fetch statutory departments registry.');
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(departments.map((d) => d.category).filter((c): c is string => Boolean(c)))
    );
    return ['all', ...unique];
  }, [departments]);

  const filteredDepartments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return departments.filter((dept) => {
      const matchesCat = selectedCategory === 'all' || dept.category === selectedCategory;
      const matchesQuery =
        !q ||
        dept.name.toLowerCase().includes(q) ||
        (dept.name_si || '').toLowerCase().includes(q) ||
        dept.id.toLowerCase().includes(q) ||
        (dept.jurisdiction || '').toLowerCase().includes(q) ||
        (dept.ministry || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [departments, search, selectedCategory]);

  return (
    <div className="py-8 sm:py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-7">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-brand-700 bg-brand-50 px-3 py-1 rounded-full border border-brand-200/80">
            Authority Registry
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Public Departments Directory
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Verified Sri Lankan statutory infrastructure authorities, legal mandates, response SLAs, and official contacts.
          </p>
        </div>
        <Link to="/report" className="shrink-0">
          <Button variant="primary" size="md">
            <span>Report an Issue</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>

      {/* Search & Category Filter */}
      {!isLoading && departments.length > 0 && (
        <Card className="p-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search authorities by name, code (RDA, CMC, NWSDB...), ministry, or jurisdiction..."
                className="pl-10"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors capitalize ${
                    selectedCategory === cat
                      ? 'bg-brand-700 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat === 'all' ? 'All Categories' : cat}
                </button>
              ))}
            </div>
          </div>
        </Card>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-rose-800">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={loadData} className="bg-white border-rose-300 text-rose-800">
            Retry
          </Button>
        </div>
      )}

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="animate-pulse space-y-4">
              <div className="flex justify-between">
                <div className="h-5 bg-slate-200 rounded-full w-20" />
                <div className="h-5 bg-slate-200 rounded-full w-16" />
              </div>
              <div className="h-6 bg-slate-200 rounded w-3/4" />
              <div className="h-4 bg-slate-100 rounded w-1/2" />
              <div className="h-20 bg-slate-50 rounded-xl border border-slate-100" />
              <div className="space-y-2 pt-2">
                <div className="h-3.5 bg-slate-100 rounded w-2/3" />
                <div className="h-3.5 bg-slate-100 rounded w-1/2" />
              </div>
            </Card>
          ))}
        </div>
      ) : filteredDepartments.length === 0 ? (
        <Card className="py-12 text-center space-y-2">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-base font-bold text-slate-800">No matching authorities found</p>
          <p className="text-sm text-slate-500">Try searching with another department name or clearing the category filter.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDepartments.map((dept) => (
            <Card
              key={dept.id}
              className="flex flex-col justify-between hover:border-brand-300 hover:shadow-civic-lg transition-all"
            >
              <div className="space-y-4">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200/80">
                      {dept.category}
                    </span>
                    <Badge variant="success">
                      {dept.response_sla_hours == null ? 'Standard SLA' : `SLA: ${dept.response_sla_hours}h`}
                    </Badge>
                  </div>
                  <CardTitle className="text-lg mt-2.5">{dept.name}</CardTitle>
                  {dept.name_si && (
                    <p className="text-xs text-teal-700 font-semibold sinhala-font">{dept.name_si}</p>
                  )}
                  <CardDescription className="text-xs">{dept.ministry}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-4 pt-0">
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/70 text-slate-600 leading-relaxed text-xs sm:text-sm">
                    <span className="font-bold text-slate-800 mb-1 flex items-center gap-1.5 text-xs">
                      <ShieldCheck className="w-4 h-4 text-brand-700 shrink-0" />
                      <span>Statutory Jurisdiction</span>
                    </span>
                    <p>{dept.jurisdiction}</p>
                  </div>

                  <div className="space-y-2 text-xs sm:text-sm text-slate-600">
                    {dept.hotline && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-teal-600 shrink-0" />
                        <span>
                          Hotline:{' '}
                          <a href={`tel:${dept.hotline}`} className="font-mono font-bold text-slate-900 hover:text-brand-700">
                            {dept.hotline}
                          </a>
                        </span>
                      </div>
                    )}
                    {dept.contact_email && (
                      <div className="flex items-center gap-2 min-w-0">
                        <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                        <a
                          href={`mailto:${dept.contact_email}`}
                          className="truncate hover:text-brand-700 transition-colors"
                        >
                          {dept.contact_email}
                        </a>
                      </div>
                    )}
                    {dept.website && (
                      <div className="flex items-center gap-2 min-w-0">
                        <Globe className="w-4 h-4 text-slate-400 shrink-0" />
                        <a
                          href={dept.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-brand-700 hover:underline truncate font-medium"
                        >
                          {dept.website.replace(/^https?:\/\//, '')}
                        </a>
                      </div>
                    )}
                  </div>
                </CardContent>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
