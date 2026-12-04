import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HelpCircle,
  Search,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Scale,
  FileText,
  Lock,
  ArrowRight,
  Eye,
  Sparkles,
  BookOpen
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export const FaqPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      topic: 'ai',
      question: 'Does the AI automatically submit complaints to authorities on its own?',
      sinhalaQuestion: 'කෘතිම බුද්ධිය (AI) ස්වයංක්‍රීයව පැමිණිලි ආයතන වෙත යවන්නේද?',
      answer:
        'No. CivicSense operates strictly under a "Citizen-in-the-Loop" architecture. Gemini Vision only inspects the visual photo evidence to identify damage severity and recommend the proper statutory department. You must inspect, calibrate, edit, and explicitly click "Approve" before any formal complaint is generated or dispatched.',
    },
    {
      topic: 'statutory',
      question: 'Why was my report classified as a "Personal Case" instead of "Public Infrastructure"?',
      sinhalaQuestion: 'මගේ වාර්තාව "පුද්ගලික නඩුවක්" ලෙස වර්ගීකරණය වූයේ ඇයි?',
      answer:
        'Sri Lankan law defines strict liability boundaries. For instance, under the NWSDB Law No. 2 of 1974, the Water Board is solely liable for water mains up to the consumer water meter. Leaks after the water meter are domestic private property. CivicSense filters these to prevent public funds from being misdirected and provides domestic self-help guidance instead.',
    },
    {
      topic: 'statutory',
      question: 'How does CivicSense know whether a pothole belongs to the RDA or the Colombo Municipal Council (CMC)?',
      sinhalaQuestion: 'වලක් RDA එකටද CMC එකටද අයිති බව තීරණය කරන්නේ කෙසේද?',
      answer:
        'Under the Road Development Authority Act No. 73 of 1981, the RDA holds exclusive jurisdiction over Class A (inter-provincial) and Class B (arterial connecting) highways, expressways, and bridges. Local and by-roads fall under Municipal Councils or Pradeshiya Sabhas under the Municipal Councils Ordinance No. 29 of 1947. CivicSense evaluates geographic coordinates and road classifications against this legal matrix.',
    },
    {
      topic: 'rti',
      question: 'How does CivicSense help citizens under the Right to Information (RTI) Act No. 12 of 2016?',
      sinhalaQuestion: 'තොරතුරු දැනගැනීමේ අයිතිවාසිකම් පනත (RTI) යටතේ CivicSense උපකාරී වන්නේ කෙසේද?',
      answer:
        'Every complaint dispatched through CivicSense creates an immutable audit trail with a unique Tracking Reference (CS-LK-XXXXX), timestamp, institutional recipient email, and legislative citations. This serves as admissible documentation when filing formal RTI requests or escalating delays to the relevant Ministry or the Parliamentary Ombudsman.',
    },
    {
      topic: 'privacy',
      question: 'Is my personal contact information visible to the public or searchable online?',
      sinhalaQuestion: 'මගේ පුද්ගලික තොරතුරු ප්‍රසිද්ධියේ දිස්වේද?',
      answer:
        'No. On public search and tracking pages, citizen emails and telephone numbers are cryptographically masked (e.g., ka***@gmail.com, 077****890). Only the designated public authority receiving your formal complaint can access your verified contact information for official inspection and follow-up.',
    },
    {
      topic: 'statutory',
      question: 'Why are complaints generated in both English and Sinhala (සිංහල)?',
      sinhalaQuestion: 'පැමිණිලි ඉංග්‍රීසි සහ සිංහල භාෂා දෙකෙන්ම සකස් කරන්නේ ඇයි?',
      answer:
        'Under the Official Languages Act of Sri Lanka, public sector administration communicates primarily in Sinhala and Tamil, alongside English for technical records. Providing bilingual correspondence ensures field engineers and administrative officers can process the report immediately without linguistic delays.',
    },
    {
      topic: 'ai',
      question: 'What happens if Gemini Vision misinterprets my photo or is not sure?',
      sinhalaQuestion: 'ඡායාරූපය අපැහැදිලි වුවහොත් කුමක් සිදුවේද?',
      answer:
        'If an image is blurred, taken at night, or ambiguous, CivicSense tags the case with "uncertain" status and invites you to provide additional context. You can manually adjust the incident category, describe the defect, or re-upload a clearer image before statutory routing occurs.',
    },
  ];

  const filteredFaqs = faqs.filter((faq) => {
    const matchesSearch =
      faq.question.toLowerCase().includes(search.toLowerCase()) ||
      faq.answer.toLowerCase().includes(search.toLowerCase()) ||
      faq.sinhalaQuestion.toLowerCase().includes(search.toLowerCase());
    const matchesTopic = selectedTopic === 'all' || faq.topic === selectedTopic;
    return matchesSearch && matchesTopic;
  });

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-10">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Frequently Asked Questions & Citizen Rights
        </h1>
        <p className="text-xs sm:text-sm text-slate-600">
          Everything you need to know about CivicSense, statutory routing, citizen privacy safeguards, and Sri Lanka's Right to Information (RTI) legal framework.
        </p>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions by topic or keyword..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {[
            { id: 'all', label: 'All Topics' },
            { id: 'ai', label: 'AI & Vision' },
            { id: 'statutory', label: 'Statutory Routing' },
            { id: 'rti', label: 'RTI Act 2016' },
            { id: 'privacy', label: 'Privacy' },
          ].map((topic) => (
            <button
              key={topic.id}
              onClick={() => setSelectedTopic(topic.id)}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                selectedTopic === topic.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {topic.label}
            </button>
          ))}
        </div>
      </div>

      {/* FAQ Accordions */}
      <div className="space-y-3">
        {filteredFaqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <Card key={idx} className="border border-slate-200 shadow-sm overflow-hidden transition">
              <button
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full text-left p-5 flex items-start justify-between gap-4 bg-white hover:bg-slate-50 transition"
              >
                <div className="space-y-1 flex-1">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                    {faq.question}
                  </h3>
                  <p className="text-xs text-teal-700 font-medium">{faq.sinhalaQuestion}</p>
                </div>
                <div className="p-1 rounded-md text-slate-400 shrink-0">
                  {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-1 border-t border-slate-100 bg-slate-50/40 animate-fade-in">
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* RTI Legal Spotlight Card */}
      <div className="bg-gradient-to-r from-teal-900 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold border border-teal-500/30">
            <Scale className="w-3.5 h-3.5" />
            <span>Right to Information Act No. 12 of 2016</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            Hold Public Authorities Accountable
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Citizens in Sri Lanka have a constitutional right to demand progress reports on public hazards affecting safety. All CivicSense complaints provide statutory timestamps and evidence logs for official RTI submissions.
          </p>
        </div>

        <Link to="/report" className="shrink-0">
          <Button variant="primary" size="lg" className="text-xs font-semibold py-2.5 px-5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold border-none">
            <span>File an Incident Report</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        </Link>
      </div>
    </div>
  );
};
