import React from 'react';
import { Scale, BookOpen, ShieldCheck, CheckCircle2, RefreshCw, AlertCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { AdminApi, RoutingRule, Department } from '../services/adminApi';

export const AdminRoutingRulesPage: React.FC = () => {
  const [rules, setRules] = React.useState<RoutingRule[]>([]);
  const [departments, setDepartments] = React.useState<Department[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let isMounted = true;
    setLoading(true);

    Promise.all([
      AdminApi.getRoutingRules(),
      AdminApi.getDepartments(),
    ])
      .then(([rulesData, deptsData]) => {
        if (!isMounted) return;
        setRules(rulesData || []);
        setDepartments(deptsData || []);
        setError(null);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error('Failed to load routing rules from database:', err);
        setError('Failed to fetch statutory routing rules from database.');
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

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Sri Lanka Statutory Routing Rules & Acts</h1>
          <p className="text-xs text-slate-400 mt-1">
            The legal statutes and parliamentary acts implemented by CivicSense to assign public authority jurisdiction without citizen ambiguity.
          </p>
        </div>
        <div className="flex items-center space-x-2 text-xs font-mono text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg w-fit">
          <BookOpen className="w-3.5 h-3.5 text-sky-400" />
          <span>Active Rules: {rules.length}</span>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-sky-400" />
          <p className="text-sm">Loading statutory routing rules from civic database...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl bg-red-950/40 border border-red-800/60 text-red-300 flex items-center space-x-3">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          <div>
            <p className="font-semibold text-sm">{error}</p>
            <p className="text-xs text-red-400 mt-0.5">Please verify the civic backend is active and reachable.</p>
          </div>
        </div>
      ) : rules.length === 0 ? (
        <div className="p-8 text-center text-slate-500 bg-slate-900/40 rounded-xl border border-slate-800">
          No statutory rules registered in database.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((rule, idx) => {
            const dept = deptMap.get(rule.department_id.toLowerCase());
            const deptName = dept?.name || rule.department_id.toUpperCase();

            return (
              <Card key={rule.id || idx} className="hover:border-slate-700 transition">
                <CardHeader className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-sky-950/80 text-sky-400 border border-sky-800/60">
                      Priority: {rule.priority}
                    </span>
                    <span className="flex items-center space-x-1 text-[11px] text-amber-400 font-mono">
                      <Scale className="w-3.5 h-3.5" />
                      <span>{rule.id}</span>
                    </span>
                  </div>

                  <div>
                    <CardTitle className="text-base capitalize">
                      {rule.incident_category.replace(/_/g, ' ')} — {rule.jurisdiction_type.replace(/_/g, ' ')}
                    </CardTitle>
                    <CardDescription className="text-slate-300 font-medium">
                      {deptName}
                    </CardDescription>
                  </div>

                  <div className="p-2 bg-slate-950/70 rounded-lg border border-slate-800 text-xs text-amber-300/90 font-mono">
                    {rule.statutory_act}
                  </div>
                </CardHeader>

                <CardContent className="pt-0 space-y-3">
                  <div className="space-y-1.5 text-xs text-slate-400">
                    <span className="font-semibold text-slate-300 block">Demarcation & Routing Criteria:</span>
                    <p className="leading-relaxed bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/80">
                      {rule.description}
                    </p>
                  </div>

                  {rule.match_patterns && rule.match_patterns.length > 0 && (
                    <div className="space-y-1 text-xs">
                      <span className="font-semibold text-slate-400 text-[11px] block">Statutory Match Patterns:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {rule.match_patterns.map((pat, pIdx) => (
                          <span
                            key={pIdx}
                            className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-300"
                          >
                            {pat}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
