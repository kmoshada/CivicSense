import React from 'react';
import { Scale, BookOpen, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';

const STATUTORY_RULES = [
  {
    category: 'Roads & National Expressways',
    jurisdictionType: 'Class A & B Highways / Expressways',
    department: 'Road Development Authority (RDA)',
    statutoryAct: 'Road Development Authority Act No. 73 of 1981',
    criteria: 'Class A (e.g. Route A1, A2) and Class B national roads, flyovers, expressway tollways, and major national bridges.',
    precedence: 'National Statutory Precedence',
  },
  {
    category: 'Municipal & Urban Roads',
    jurisdictionType: 'Municipal & Urban Local Councils',
    department: 'Colombo Municipal Council (CMC) / Urban Councils',
    statutoryAct: 'Municipal Councils Ordinance (Chapter 252) No. 16 of 1947',
    criteria: 'Class C & D municipal byways, ward streets, public avenue drainage channels, and local pavement maintenance.',
    precedence: 'Local Government Authority',
  },
  {
    category: 'Public Water Distribution Mains',
    jurisdictionType: 'Upstream of Customer Meter (Public Grid)',
    department: 'National Water Supply & Drainage Board (NWSDB)',
    statutoryAct: 'National Water Supply and Drainage Board Act No. 2 of 1974',
    criteria: 'Sub-surface distribution mains, trunk lines, and connections up to and including the utility water meter assembly.',
    precedence: 'Statutory Utility Monopoly',
  },
  {
    category: 'Private Domestic Plumbing',
    jurisdictionType: 'Downstream of Water Meter (Private Property)',
    department: 'Private Case Demarcation (Deflected from Public Board)',
    statutoryAct: 'NWSDB Customer Service Regulations & Bylaws',
    criteria: 'Internal residential piping, domestic storage tanks, float valves, and private plumbing downstream of the water meter.',
    precedence: 'Civil / Private Liability',
  },
  {
    category: 'Electricity Grid & Street Lighting',
    jurisdictionType: 'Power Transmission & High/Low Voltage Grid',
    department: 'Ceylon Electricity Board (CEB)',
    statutoryAct: 'Ceylon Electricity Board Act No. 17 of 1969 & Sri Lanka Electricity Act No. 20 of 2009',
    criteria: 'Transmission poles, transformers, overhead high-voltage cabling, and substations up to the service cut-out fuse.',
    precedence: 'Statutory Utility Monopoly',
  },
  {
    category: 'Natural Disaster & Landslide Hazards',
    jurisdictionType: 'National Emergency & Hazard Mitigation',
    department: 'Disaster Management Centre (DMC)',
    statutoryAct: 'Sri Lanka Disaster Management Act No. 13 of 2005',
    criteria: 'Active slope instability, river bank breaches, urban flash flooding threatening lives, and coordinated relief operations.',
    precedence: 'Emergency Command Mandate',
  },
];

export const AdminRoutingRulesPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-white tracking-tight">Sri Lanka Statutory Routing Rules & Acts</h1>
        <p className="text-xs text-slate-400 mt-1">
          The legal statutes and parliamentary acts implemented by CivicSense to assign public authority jurisdiction without citizen ambiguity.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {STATUTORY_RULES.map((rule, idx) => (
          <Card key={idx} className="hover:border-slate-700 transition">
            <CardHeader className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-sky-950/80 text-sky-400 border border-sky-800/60">
                  {rule.precedence}
                </span>
                <span className="flex items-center space-x-1 text-[11px] text-amber-400 font-mono">
                  <Scale className="w-3.5 h-3.5" />
                  <span>Statutory Code #{idx + 1}</span>
                </span>
              </div>

              <div>
                <CardTitle className="text-base">{rule.category}</CardTitle>
                <CardDescription className="text-slate-300 font-medium">{rule.department}</CardDescription>
              </div>

              <div className="p-2 bg-slate-950/70 rounded-lg border border-slate-800 text-xs text-amber-300/90 font-mono">
                {rule.statutoryAct}
              </div>
            </CardHeader>

            <CardContent className="pt-0">
              <div className="space-y-1.5 text-xs text-slate-400">
                <span className="font-semibold text-slate-300 block">Demarcation & Routing Criteria:</span>
                <p className="leading-relaxed bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/80">
                  {rule.criteria}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
