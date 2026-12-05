import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  ChevronUp,
  Scale,
  ArrowRight,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ContentSkeleton, SiteContentError } from '../components/SiteContentError';
import { useSiteContent } from '../hooks/useSiteContent';

interface FaqEntry {
  topic: string;
  question: string;
  sinhala_question: string;
  answer: string;
}

interface FaqContent {
  title: string;
  description: string;
  topics: Array<{ id: string; label: string }>;
  items: FaqEntry[];
  spotlight: {
    badge: string;
    title: string;
    description: string;
    button: string;
  };
}

export const FaqPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const { content, loading, error, retry } = useSiteContent<FaqContent>('faqs');
  const faqs = content?.items ?? [];

  const filteredFaqs = faqs.filter((faq) => {
    const matchesSearch =
      faq.question.toLowerCase().includes(search.toLowerCase()) ||
      faq.answer.toLowerCase().includes(search.toLowerCase()) ||
      (faq.sinhala_question ?? '').toLowerCase().includes(search.toLowerCase());
    const matchesTopic = selectedTopic === 'all' || faq.topic === selectedTopic;
    return matchesSearch && matchesTopic;
  });

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" aria-live="polite">
        <div className="mx-auto max-w-3xl space-y-3 text-center">
          <ContentSkeleton className="mx-auto h-10 max-w-md" />
          <ContentSkeleton className="mx-auto h-8 max-w-2xl" />
        </div>
        <ContentSkeleton className="h-20" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((item) => <ContentSkeleton key={item} className="h-24" />)}
        </div>
        <ContentSkeleton className="h-40" />
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <SiteContentError
          title="FAQ content is unavailable"
          error={error || 'The FAQ content document is missing from the database.'}
          onRetry={retry}
        />
      </div>
    );
  }

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-10">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {content?.title}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600">
          {content?.description}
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
          {(content?.topics ?? []).map((topic) => (
            <button
              key={topic.id}
              onClick={() => setSelectedTopic(topic.id)}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                selectedTopic === topic.id
                  ? 'bg-sky-600 text-white shadow-xs'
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
        {filteredFaqs.length === 0 && (
          <p className="text-sm text-slate-500">No FAQ entries match your search.</p>
        )}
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
                  <p className="text-xs text-teal-700 font-medium">{faq.sinhala_question}</p>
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
            <span>{content.spotlight.badge}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            {content.spotlight.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {content.spotlight.description}
          </p>
        </div>

        <Link to="/report" className="shrink-0">
          <Button variant="primary" size="lg" className="text-xs font-semibold py-2.5 px-5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold border-none">
            <span>{content.spotlight.button}</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        </Link>
      </div>
    </div>
  );
};
