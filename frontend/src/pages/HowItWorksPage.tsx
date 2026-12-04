import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  Send,
  Scale,
  FileText,
  ShieldCheck,
  ArrowRight,
  Eye,
  Sliders,
  Mail,
  HelpCircle,
  AlertTriangle,
  Building2,
  Clock,
  Sparkles
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

export const HowItWorksPage: React.FC = () => {
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/app');
  const jurisdictionsPath = isDashboard ? '/app/jurisdictions' : '/jurisdictions';

  const steps = [
    {
      step: '01',
      title: 'Multimodal Visual Evidence Capture',
      sinhalaTitle: 'දෘශ්‍ය සාක්ෂි ග්‍රහණය කරගැනීම',
      description:
        'Upload or capture an on-site photo of the infrastructure defect. Gemini Vision analyzes the visible physical damage, detects hazards, and estimates severity without hallucinating GPS coordinates or fabricating street addresses.',
      icon: Camera,
      tag: 'Gemini Multimodal AI',
      color: 'from-sky-500 to-blue-600',
      badgeColor: 'bg-sky-100 text-sky-800 border-sky-200',
      highlights: [
        'Visible physical damage categorization',
        'Objective severity assessment (Low, Moderate, High, Critical)',
        'Zero GPS hallucination — location is citizen-confirmed',
      ],
    },
    {
      step: '02',
      title: 'Public vs. Private Demarcation',
      sinhalaTitle: 'පොදු සහ පුද්ගලික දේපළ වෙන්කර හඳුනාගැනීම',
      description:
        'CivicSense applies statutory demarcation filters to determine if the incident affects public civic infrastructure or private domestic property. This prevents domestic plumbing or internal wiring issues from wasting public authority resources.',
      icon: Scale,
      tag: 'Statutory Demarcation',
      color: 'from-amber-500 to-orange-600',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      highlights: [
        'Road corridor vs. private driveway evaluation',
        'Distribution mains vs. post-meter domestic plumbing',
        'Clear domestic self-help guidance for personal cases',
      ],
    },
    {
      step: '03',
      title: 'Statutory Jurisdiction Evaluation',
      sinhalaTitle: 'ව්‍යවස්ථාපිත නීතිමය බලප්‍රදේශ තීරණය කිරීම',
      description:
        'Our statutory routing engine matches the incident coordinates and type against Sri Lankan Parliamentary Acts — distinguishing between RDA National Highways (A/B Class) and Municipal Council (CMC) by-roads, or CEB high-tension lines and local power grids.',
      icon: Building2,
      tag: 'Parliamentary Acts',
      color: 'from-emerald-500 to-teal-600',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      highlights: [
        'RDA Act No. 73 of 1981 (National Class A & B roads)',
        'Municipal Councils Ordinance No. 29 of 1947',
        'NWSDB Law No. 2 of 1974 & CEB Act No. 20 of 2009',
      ],
    },
    {
      step: '04',
      title: 'Citizen Review & Bilingual Calibration',
      sinhalaTitle: 'පුරවැසි පරීක්ෂාව සහ භාෂා දෙකෙන්ම සකස් කිරීම',
      description:
        'You remain in complete control. Review the generated official complaint in both English and Sinhala (සිංහල). Calibrate the exact pin location, add notes, and edit the text before any formal record is finalized. Nothing is dispatched without your approval.',
      icon: Sliders,
      tag: 'Citizen-in-the-Loop',
      color: 'from-purple-500 to-indigo-600',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      highlights: [
        'Formal letters formatted for Sri Lankan public sector',
        'Bilingual drafts in English and Sinhala (සිංහල)',
        'Full editing rights prior to submission approval',
      ],
    },
    {
      step: '05',
      title: 'Official Statutory Dispatch & Tracking',
      sinhalaTitle: 'නිල යොමු කිරීම සහ විගණන ලුහුබැඳීම',
      description:
        'Once approved, the complaint is formally dispatched via verified institutional email to the responsible authority with an immutable audit trail. You receive an official tracking reference code (e.g., CS-LK-89421) for live status monitoring.',
      icon: Send,
      tag: 'Verified Dispatch',
      color: 'from-teal-500 to-emerald-600',
      badgeColor: 'bg-teal-100 text-teal-800 border-teal-200',
      highlights: [
        'Direct delivery to verified department hotlines and inboxes',
        'Unique Sri Lanka reference tracking code (CS-LK-XXXXX)',
        'RTI Act No. 12 of 2016 evidentiary compliance',
      ],
    },
  ];

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          How CivicSense Works
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Bridging the gap between Sri Lankan citizens and public authorities through multimodal AI,
          statutory boundary verification, and citizen-controlled official dispatch.
        </p>
      </div>

      {/* 5-Step Process Cards */}
      <div className="space-y-6">
        {steps.map((s, idx) => {
          const Icon = s.icon;
          return (
            <Card key={idx} className="overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition">
              <CardContent className="p-6 sm:p-8">
                <div className="flex flex-col md:flex-row md:items-start gap-6">
                  {/* Step Number Badge */}
                  <div className="flex items-center md:flex-col justify-between md:justify-center shrink-0">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-tr ${s.color} text-white flex items-center justify-center font-black text-xl shadow-md`}
                    >
                      {s.step}
                    </div>
                    <span className="md:mt-3 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${s.badgeColor}">
                      {s.tag}
                    </span>
                  </div>

                  {/* Content Area */}
                  <div className="flex-1 space-y-3">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900">{s.title}</h2>
                      <span className="text-xs font-medium text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-100">
                        {s.sinhalaTitle}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {s.description}
                    </p>

                    {/* Feature Highlights */}
                    <div className="pt-2 grid sm:grid-cols-3 gap-2.5">
                      {s.highlights.map((h, i) => (
                        <div
                          key={i}
                          className="flex items-center space-x-2 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-[11px] text-slate-700 font-medium"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                          <span>{h}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Comparison: CivicSense vs Conventional Portals */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Why Conventional Civic Reporting Fails
          </h2>
          <p className="text-xs text-slate-500">
            Citizens in Sri Lanka often face months of inaction because reports are submitted to the wrong department or lack statutory grounding.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 pt-2">
          {/* Traditional Form Portals */}
          <div className="p-5 rounded-xl bg-red-50/60 border border-red-100 space-y-3">
            <div className="flex items-center space-x-2 text-red-700 font-bold text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Generic Complaint Systems</span>
            </div>
            <ul className="space-y-2.5 text-xs text-slate-700">
              <li className="flex items-start space-x-2">
                <span className="text-red-500 font-bold">✕</span>
                <span>Requires citizen to guess if a road is RDA (Highway) or Municipal Council (CMC).</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-red-500 font-bold">✕</span>
                <span>Wastes public resources on private plumbing or domestic property disputes.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-red-500 font-bold">✕</span>
                <span>Generic text complaints lack legislative citations and formal administrative formatting.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-red-500 font-bold">✕</span>
                <span>No audit trail or statutory SLA accountability under the RTI Act.</span>
              </li>
            </ul>
          </div>

          {/* CivicSense Triage */}
          <div className="p-5 rounded-xl bg-teal-50/60 border border-teal-100 space-y-3">
            <div className="flex items-center space-x-2 text-teal-800 font-bold text-sm">
              <ShieldCheck className="w-4 h-4 shrink-0 text-teal-600" />
              <span>CivicSense Statutory Triage</span>
            </div>
            <ul className="space-y-2.5 text-xs text-slate-700">
              <li className="flex items-start space-x-2">
                <span className="text-teal-600 font-bold">✓</span>
                <span>Automatic statutory verification against Sri Lanka Parliamentary Acts.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-teal-600 font-bold">✓</span>
                <span>Gemini Vision identifies physical damage without hallucinating location.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-teal-600 font-bold">✓</span>
                <span>Prepares bilingual formal letters in English and Sinhala (සිංහල).</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-teal-600 font-bold">✓</span>
                <span>Citizen-in-the-loop: absolute citizen control with zero unauthorized dispatch.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Call to Action Footer */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 text-white p-8 sm:p-10 text-center space-y-5 shadow-lg">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Ready to Report a Public Infrastructure Hazard?
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto">
          Help improve Sri Lanka's roads, water lines, and public utilities. Takes less than two minutes with AI-assisted verification.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to="/report">
            <Button variant="primary" size="lg" className="text-xs font-semibold py-2.5 px-6">
              <span>Report an Incident Now</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </Link>
          <Link to={jurisdictionsPath}>
            <Button variant="outline" size="lg" className="text-xs font-semibold py-2.5 px-6 border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700 hover:text-white">
              <span>View Statutory Rules</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
