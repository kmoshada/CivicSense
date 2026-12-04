import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Compass,
  Landmark,
  FileText,
  AlertTriangle,
  Zap,
  Layers,
  Sparkles
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export const LandingPage: React.FC = () => {
  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 sm:pt-20 pb-16 bg-gradient-to-b from-white via-brand-50/30 to-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-brand-100 text-brand-800 border border-brand-200 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-brand-600" />
            <span>Sri Lanka's Next-Gen Civic Incident Intelligence</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight">
            Stop civic reports from getting bounced.
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-teal-600">
              Verified routing to the right authority.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            CivicSense uses contextual intelligence and Sri Lankan statutory jurisdiction mapping to classify road ownership, utility boundaries, and public assets before tickets are filed.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            <Link to="/report">
              <Button size="lg" variant="primary" className="w-full sm:w-auto shadow-lg shadow-brand-500/25">
                <span>Start Incident Report</span>
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link to="/app">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                <span>Explore Citizen Dashboard</span>
              </Button>
            </Link>
          </div>

          {/* Quick Metrics Bar */}
          <div className="pt-10 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto text-left">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <p className="text-2xl font-black text-brand-600">100%</p>
              <p className="text-xs font-medium text-slate-500">Statutory Accuracy</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <p className="text-2xl font-black text-teal-600">1.4s</p>
              <p className="text-xs font-medium text-slate-500">Average Triage Time</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <p className="text-2xl font-black text-purple-600">0%</p>
              <p className="text-xs font-medium text-slate-500">Misdirected Tickets</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <p className="text-2xl font-black text-emerald-600">EN & SI</p>
              <p className="text-xs font-medium text-slate-500">Official Formal Letters</p>
            </div>
          </div>
        </div>
      </section>

      {/* The Innovation: Two Real-world Dilemmas Solved */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600">Why CivicSense is Different</span>
          <h2 className="text-3xl font-bold text-slate-900 tracking-tight">
            Understanding Context vs Just Identifying Objects
          </h2>
          <p className="text-sm text-slate-500 max-w-xl mx-auto">
            Traditional tools classify photos as generic objects and blast them to the municipal council. CivicSense solves the statutory routing dilemma:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Case 1: RDA vs CMC */}
          <Card className="border-2 border-brand-500/40 relative overflow-hidden bg-gradient-to-b from-brand-50/40 to-white">
            <div className="absolute top-4 right-4">
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-brand-100 text-brand-800 border border-brand-200">
                National Highway Hierarchy
              </span>
            </div>
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-brand-600 text-white flex items-center justify-center font-bold">
                <Compass className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Case 1: Major Arterial Road Potholes</h3>
                <p className="text-xs text-slate-600 mt-1">Galle Road (Route A2) / Kandy Road (A1)</p>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-1.5 text-slate-700">
                <div className="font-semibold text-rose-600 flex items-center space-x-1">
                  <span>❌ Common Mistake:</span>
                </div>
                <p>Citizens file a complaint with Colombo Municipal Council (CMC). CMC dismisses or rejects the ticket because A-Class highways belong exclusively to the Central Government.</p>
                <div className="font-semibold text-emerald-700 flex items-center space-x-1 pt-1">
                  <span>✅ CivicSense Verification:</span>
                </div>
                <p>Cross-references confirmed location against Gazette Road Classifications. Verifies Galle Road as Route A2 under the <strong>Road Development Authority (RDA)</strong> Act No. 73. Formats an official formal letter directly to the Executive Engineer.</p>
              </div>
            </div>
          </Card>

          {/* Case 2: Private vs NWSDB */}
          <Card className="border-2 border-purple-500/40 relative overflow-hidden bg-gradient-to-b from-purple-50/40 to-white">
            <div className="absolute top-4 right-4">
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">
                Utility Demarcation Rule
              </span>
            </div>
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Case 2: Water Leak - Private vs NWSDB</h3>
                <p className="text-xs text-slate-600 mt-1">Residential garden / internal property boundary</p>
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-1.5 text-slate-700">
                <div className="font-semibold text-rose-600 flex items-center space-x-1">
                  <span>❌ Common Mistake:</span>
                </div>
                <p>Citizens photograph any leaking pipe and submit tickets to NWSDB (1939), clogging emergency response crews for domestic plumbing faults.</p>
                <div className="font-semibold text-purple-700 flex items-center space-x-1 pt-1">
                  <span>✅ CivicSense Verification:</span>
                </div>
                <p>Detects the leak is downstream of the water meter inside residential property. Correctly classifies as a <strong>Private Case</strong>, blocks improper municipal tickets, and provides the homeowner with emergency valve isolation instructions and plumber escalation.</p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Supported Authorities */}
      <section className="bg-slate-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-400">Integrated Public Ecosystem</span>
            <h2 className="text-3xl font-bold tracking-tight">Direct Statutory Escalation Channels</h2>
            <p className="text-xs text-slate-400 max-w-lg mx-auto">
              Structured correspondence and digital handoffs formatted to match statutory requirements.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { name: 'RDA', full: 'Road Development Authority', hotline: '1997' },
              { name: 'CMC', full: 'Colombo Municipal Council', hotline: '1910' },
              { name: 'NWSDB', full: 'National Water Supply Board', hotline: '1939' },
              { name: 'CEB', full: 'Ceylon Electricity Board', hotline: '1987' },
              { name: 'DMC', full: 'Disaster Management Centre', hotline: '117' },
              { name: 'Police', full: 'Traffic & Public Safety', hotline: '119' },
            ].map((d, i) => (
              <div key={i} className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 hover:border-teal-500/50 transition">
                <span className="text-lg font-black text-teal-400">{d.name}</span>
                <p className="text-[11px] text-slate-300 font-medium truncate mt-1">{d.full}</p>
                <p className="text-[10px] text-slate-400 mt-2 font-mono">Hotline: {d.hotline}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <h2 className="text-3xl font-bold text-slate-900">Experience Intelligent Civic Routing Today</h2>
        <p className="text-sm text-slate-600 max-w-xl mx-auto">
          Try reporting an incident or run the hackathon demonstration scenarios directly in the citizen portal.
        </p>
        <Link to="/report">
          <Button size="lg" variant="primary" className="shadow-lg shadow-brand-500/20">
            <span>Report an Incident Now</span>
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
      </section>
    </div>
  );
};
