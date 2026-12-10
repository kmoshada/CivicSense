import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ChevronDown, ChevronUp, Scale, ArrowRight } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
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
          {[1, 2, 3, 4, 5].map((item) => (
            <ContentSkeleton key={item} className="h-24" />
          ))}
        </div>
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
    <div className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="inline-block text-xs font-bold uppercase tracking-wider text-brand-700 bg-brand-50 px-3 py-1 rounded-full border border-brand-200/80">
          Help Center
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {content.title}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{content.description}</p>
      </div>

      {/* Filter & Search */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions in English or Sinhala..."
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(content.topics ?? []).map((topic) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedTopic(topic.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  selectedTopic === topic.id
                    ? 'bg-brand-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {topic.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Accordions */}
      <div className="space-y-3">
        {filteredFaqs.length === 0 && (
          <Card className="p-10 text-center text-sm text-slate-500">
            No FAQ entries match your search.
          </Card>
        )}
        {filteredFaqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <Card key={idx} className="p-0 overflow-hidden transition-all">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="w-full text-left p-5 sm:p-6 flex items-start justify-between gap-4 bg-white hover:bg-slate-50/80 transition-colors"
              >
                <div className="space-y-1 flex-1">
                  <h3 className="text-base font-bold text-slate-900 leading-snug">{faq.question}</h3>
                  {faq.sinhala_question && (
                    <p className="text-xs sm:text-sm text-teal-700 font-medium sinhala-font">
                      {faq.sinhala_question}
                    </p>
                  )}
                </div>
                <div className="p-1.5 rounded-xl bg-slate-100 text-slate-500 shrink-0">
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {isOpen && (
                <div className="px-5 sm:px-6 pb-6 pt-3 border-t border-slate-100 bg-slate-50/50 animate-fade-in">
                  <p className="text-sm text-slate-700 leading-relaxed">{faq.answer}</p>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* RTI Legal Spotlight */}
      <div className="bg-slate-900 bg-gradient-to-br from-slate-900 via-brand-900 to-teal-900 text-white rounded-3xl p-7 sm:p-9 shadow-civic-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-400/15 text-teal-200 text-xs font-semibold border border-teal-400/30">
            <Scale className="w-3.5 h-3.5" />
            <span>{content.spotlight.badge}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">{content.spotlight.title}</h2>
          <p className="text-sm text-brand-100/90 leading-relaxed">{content.spotlight.description}</p>
        </div>

        <Link to="/report" className="shrink-0">
          <Button size="lg" className="bg-white text-brand-900 hover:bg-brand-50 px-6">
            <span>{content.spotlight.button}</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
};
