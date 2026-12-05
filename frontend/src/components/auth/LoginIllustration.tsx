import React from 'react';
import { ShieldCheck, CheckCircle2, FileText, Scale } from 'lucide-react';

interface ValueProp {
  icon?: React.ReactNode;
  title: string;
  desc: string;
}

interface LoginIllustrationProps {
  badgeText?: string;
  title: string;
  subtitle: string;
  features?: ValueProp[];
  quote?: {
    text: string;
    author: string;
  };
}

export const LoginIllustration: React.FC<LoginIllustrationProps> = ({
  badgeText = 'Statutory Verification',
  title,
  subtitle,
  features = [
    {
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />,
      title: 'Multimodal Vision Triage',
      desc: 'Automatic defect and boundary demarcation across roads, water, and power.',
    },
    {
      icon: <FileText className="w-4 h-4 text-sky-500 dark:text-sky-400 shrink-0 mt-0.5" />,
      title: 'Bilingual Formal Petitions',
      desc: 'Generated in English and Sinhala (සිංහල) aligned with statutory acts.',
    },
    {
      icon: <Scale className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0 mt-0.5" />,
      title: 'Legal Jurisdiction Routing',
      desc: 'Enforces statutory boundaries (RDA Act, NWSDB Act, Municipal Ordinances).',
    },
  ],
  quote,
}) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-between p-8 lg:p-12 overflow-hidden rounded-3xl transition-colors duration-300">
      {/* Background with Ambient Glows */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-sky-50/50 to-indigo-50/40 dark:from-slate-900/90 dark:via-slate-900/95 dark:to-sky-950/40 border border-slate-200/80 dark:border-slate-800 rounded-3xl backdrop-blur-xl" />
      
      {/* Ambient Radial Blobs */}
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-sky-400/15 dark:bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-indigo-400/15 dark:bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      
      {/* Top Header Badge & Titles */}
      <div className="relative z-10 space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300 border border-sky-200 dark:border-sky-800/80 shadow-xs">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{badgeText}</span>
        </div>
        <h2 className="text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {title}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
          {subtitle}
        </p>
      </div>

      {/* Centerpiece Illustration Card */}
      <div className="relative z-10 my-6 flex items-center justify-center">
        <div className="relative w-full max-w-md group">
          {/* Subtle Outer Glow */}
          <div className="absolute -inset-1 bg-gradient-to-r from-sky-400/20 to-indigo-500/20 rounded-2xl blur-md opacity-70 group-hover:opacity-100 transition duration-500" />
          
          <div className="relative rounded-2xl p-3 bg-white/80 dark:bg-slate-950/70 border border-slate-200/90 dark:border-slate-800/80 shadow-lg dark:shadow-2xl backdrop-blur-md">
            <img
              src="/login.svg"
              alt="CivicSense Incident Triage & Verification Workflow"
              className="w-full h-auto max-h-[300px] object-contain rounded-xl select-none transition-transform duration-500 group-hover:scale-[1.01]"
              loading="eager"
            />
          </div>
        </div>
      </div>

      {/* Bottom Highlights / Features */}
      <div className="relative z-10 space-y-3">
        {quote ? (
          <div className="p-4 rounded-xl bg-white/60 dark:bg-slate-950/50 border border-slate-200/70 dark:border-slate-800 text-xs">
            <p className="italic text-slate-700 dark:text-slate-300">"{quote.text}"</p>
            <p className="mt-1 font-semibold text-slate-900 dark:text-slate-200">— {quote.author}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5">
            {features.map((item, idx) => (
              <div
                key={idx}
                className="flex items-start space-x-3 p-2.5 rounded-xl bg-white/60 dark:bg-slate-950/40 border border-slate-200/60 dark:border-slate-800/70 backdrop-blur-xs transition-colors hover:bg-white/90 dark:hover:bg-slate-900/60"
              >
                {item.icon}
                <div className="text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-200">{item.title}</span>
                  <span className="text-slate-600 dark:text-slate-400 ml-1.5">{item.desc}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
