import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  RotateCcw,
  Plus,
  Minus,
  Contrast,
  Link2,
  AlignLeft,
  Sparkles,
  Eye,
  MousePointer2,
  ScanLine,
} from 'lucide-react';

interface AccessibilitySettings {
  textScale: number; // 100, 112, 125, 138
  highContrast: boolean;
  grayscale: boolean;
  highlightLinks: boolean;
  readableSpacing: boolean;
  reduceMotion: boolean;
  largeCursor: boolean;
  readingGuide: boolean;
}

const DEFAULT_SETTINGS: AccessibilitySettings = {
  textScale: 100,
  highContrast: false,
  grayscale: false,
  highlightLinks: false,
  readableSpacing: false,
  reduceMotion: false,
  largeCursor: false,
  readingGuide: false,
};

const TEXT_SCALES = [100, 112, 125, 138];
const STORAGE_KEY = 'civicsense_a11y_settings';

function loadSettings(): AccessibilitySettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const AccessibilityMenu: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState<AccessibilitySettings>(loadSettings);
  const [guideY, setGuideY] = useState<number>(-100);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Apply accessibility classes and root font-size to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = `${settings.textScale}%`;

    root.classList.toggle('a11y-high-contrast', settings.highContrast);
    root.classList.toggle('a11y-grayscale', settings.grayscale);
    root.classList.toggle('a11y-highlight-links', settings.highlightLinks);
    root.classList.toggle('a11y-readable-spacing', settings.readableSpacing);
    root.classList.toggle('a11y-reduce-motion', settings.reduceMotion);
    root.classList.toggle('a11y-large-cursor', settings.largeCursor);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage write errors in private browsing
    }
  }, [settings]);

  // Reading guide mouse tracker
  useEffect(() => {
    if (!settings.readingGuide) return;
    const onMouseMove = (e: MouseEvent) => setGuideY(e.clientY);
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, [settings.readingGuide]);

  // Keyboard shortcuts: Alt+A toggles panel, Escape closes panel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  // Close when clicking outside panel
  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [isOpen]);

  const activeCount = [
    settings.textScale !== 100,
    settings.highContrast,
    settings.grayscale,
    settings.highlightLinks,
    settings.readableSpacing,
    settings.reduceMotion,
    settings.largeCursor,
    settings.readingGuide,
  ].filter(Boolean).length;

  const adjustTextScale = (delta: number) => {
    const currentIdx = TEXT_SCALES.indexOf(settings.textScale);
    const baseIdx = currentIdx === -1 ? 0 : currentIdx;
    const nextIdx = Math.min(TEXT_SCALES.length - 1, Math.max(0, baseIdx + delta));
    setSettings((prev) => ({ ...prev, textScale: TEXT_SCALES[nextIdx] }));
  };

  const toggleSetting = (key: Exclude<keyof AccessibilitySettings, 'textScale'>) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetAll = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  const toggleItems: Array<{
    key: Exclude<keyof AccessibilitySettings, 'textScale'>;
    label: string;
    description: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      key: 'highContrast',
      label: 'High Contrast',
      description: 'Sharper borders & stronger text contrast',
      icon: Contrast,
    },
    {
      key: 'highlightLinks',
      label: 'Highlight Links',
      description: 'Underline & outline clickable links',
      icon: Link2,
    },
    {
      key: 'readableSpacing',
      label: 'Readable Spacing',
      description: 'Wider letter & line spacing',
      icon: AlignLeft,
    },
    {
      key: 'reduceMotion',
      label: 'Pause Animations',
      description: 'Stop motion & transitions',
      icon: Sparkles,
    },
    {
      key: 'grayscale',
      label: 'Grayscale',
      description: 'Remove distracting colors',
      icon: Eye,
    },
    {
      key: 'readingGuide',
      label: 'Reading Guide',
      description: 'Horizontal line tracker',
      icon: ScanLine,
    },
    {
      key: 'largeCursor',
      label: 'Large Cursor',
      description: 'Enlarged high-visibility pointer',
      icon: MousePointer2,
    },
  ];

  return (
    <>
      {/* Grayscale Backdrop Overlay (preserves position:fixed on all scrolled pages) */}
      {settings.grayscale && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[45]"
          style={{ backdropFilter: 'grayscale(100%)', WebkitBackdropFilter: 'grayscale(100%)' }}
        />
      )}

      {/* Optional Reading Guide Overlay */}
      {settings.readingGuide && guideY >= 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-0 right-0 z-[60] h-10 -translate-y-1/2 border-y-2 border-brand-600/70 bg-brand-400/10"
          style={{ top: `${guideY}px` }}
        />
      )}

      {/* Floating Accessibility Shortcut Button */}
      <div className="a11y-widget fixed bottom-5 left-4 z-50 flex flex-col items-start">
        {isOpen && (
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="false"
            aria-label="Accessibility Menu"
            className="mb-3 w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white shadow-civic-lg overflow-hidden animate-scale-up"
          >
            {/* Header */}
            <div className="bg-slate-900 bg-gradient-to-r from-slate-900 via-brand-900 to-teal-900 px-5 py-4 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-5 h-5 text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="4.5" r="1.75" fill="currentColor" stroke="none" />
                    <path d="M5 8.5h14" />
                    <path d="M12 8.5v5.5" />
                    <path d="M9 20l3-6 3 6" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-sm font-bold leading-tight text-white">Accessibility Menu</h2>
                  <p className="text-[11px] text-brand-100/85">Shortcut: Alt + A</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close accessibility menu"
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 space-y-4 max-h-[65vh] overflow-y-auto">
              {/* Text Size Stepper */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">Text Size</span>
                  <span className="text-xs font-mono font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md border border-brand-200/70">
                    {settings.textScale}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustTextScale(-1)}
                    disabled={settings.textScale === TEXT_SCALES[0]}
                    aria-label="Decrease text size"
                    className="flex-1 py-2 px-3 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                    <span>Smaller</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustTextScale(1)}
                    disabled={settings.textScale === TEXT_SCALES[TEXT_SCALES.length - 1]}
                    aria-label="Increase text size"
                    className="flex-1 py-2 px-3 rounded-lg bg-brand-700 hover:bg-brand-800 text-white disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Larger</span>
                  </button>
                </div>
              </div>

              {/* Feature Toggles Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                {toggleItems.map((item) => {
                  const Icon = item.icon;
                  const active = settings[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleSetting(item.key)}
                      aria-pressed={active}
                      className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 ${
                        active
                          ? 'bg-brand-50 border-brand-600 ring-2 ring-brand-500/20 text-brand-900'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <Icon className={`w-4 h-4 ${active ? 'text-brand-700' : 'text-slate-500'}`} />
                        <span
                          className={`w-2 h-2 rounded-full ${
                            active ? 'bg-brand-600' : 'bg-slate-200'
                          }`}
                        />
                      </div>
                      <div>
                        <span className="text-xs font-bold block leading-tight text-slate-900">
                          {item.label}
                        </span>
                        <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                          {item.description}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-500">
                {activeCount === 0 ? 'Default view active' : `${activeCount} setting${activeCount > 1 ? 's' : ''} active`}
              </span>
              <button
                type="button"
                onClick={resetAll}
                disabled={activeCount === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All</span>
              </button>
            </div>
          </div>
        )}

        {/* Circular Floating Trigger Button */}
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label="Open Accessibility Menu (Alt+A)"
          aria-expanded={isOpen}
          title="Accessibility Menu (Alt + A)"
          className="relative w-12 h-12 rounded-full bg-brand-700 hover:bg-brand-800 text-white shadow-civic-lg ring-4 ring-white border border-brand-600 flex items-center justify-center transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-400"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" strokeOpacity="0.35" strokeWidth="1.5" />
            <circle cx="12" cy="6.5" r="1.5" fill="currentColor" stroke="none" />
            <path d="M7 10h10" />
            <path d="M12 10v4.5" />
            <path d="M9.5 19l2.5-4.5 2.5 4.5" />
          </svg>
          {activeCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-xs">
              {activeCount}
            </span>
          )}
        </button>
      </div>
    </>
  );
};
