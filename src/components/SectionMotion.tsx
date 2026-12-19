import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowUp, ArrowUpRight, LayoutGrid, X } from 'lucide-react';

export function RevealBlock({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Scroll-linked vertical parallax container inspired by editorial showcase choreography.
 * Uses GPU-only transforms (y & scale) for effortless, lag-free scrolling.
 */
export function ParallaxFrame({
  children,
  className = '',
  offset = 36,
}: {
  children: React.ReactNode;
  className?: string;
  offset?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.06, 1.01, 1.05]);

  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <motion.div
        style={shouldReduceMotion ? undefined : { y, scale }}
        className="w-full h-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

export interface ChapterItem {
  id: string;
  label: string;
  letter?: string;
  description?: string;
}

/**
 * Windows Media Player / Semantic Zoom inspired bookmarks navigator.
 * Zooms out cleanly so readers can pick a section letter/index and jump straight there.
 */
export function BookmarkZoomOverlay({
  open,
  onClose,
  chapters,
  activeId,
  onSelect,
  locale = 'en',
}: {
  open: boolean;
  onClose: () => void;
  chapters: ChapterItem[];
  activeId?: string;
  onSelect: (id: string) => void;
  locale?: 'en' | 'sw';
}) {
  const isSw = locale === 'sw';
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toUpperCase();
      // Support jumping via number keys (1-9) or section letter
      const numIdx = Number(key);
      if (/^[1-9]$/.test(key) && numIdx >= 1 && numIdx <= chapters.length) {
        e.preventDefault();
        onSelect(chapters[numIdx - 1].id);
        return;
      }
      if (/^[A-Z]$/.test(key)) {
        const match = chapters.find(
          (ch) => (ch.letter || ch.label.charAt(0)).toUpperCase() === key,
        );
        if (match) {
          e.preventDefault();
          onSelect(match.id);
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose, chapters, onSelect]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={isSw ? 'Alamisho za ukurasa' : 'Page bookmarks'}
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#07152B]/94 backdrop-blur-md flex flex-col overflow-y-auto no-scrollbar"
        >
          <motion.div
            initial={shouldReduceMotion ? false : { scale: 1.07, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { scale: 0.94, opacity: 0, y: -8 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8 sm:py-12 my-auto space-y-8 sm:space-y-10"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-5">
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-300">
                  {isSw ? 'Alamisho za Ukurasa' : 'Quick Jump Index'}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight">
                  {isSw ? 'Chagua sehemu unayotaka kufungua' : 'Jump straight to any section'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300/90">
                  {isSw
                    ? 'Bofya herufi au namba (1–8) kwenye kibodi yako au chagua kadi hapa chini.'
                    : 'Click any tile below, or press a letter or number (1–8) on your keyboard to jump immediately.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={isSw ? 'Funga alamisho' : 'Close bookmarks'}
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Semantic Zoom Tile Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
              {chapters.map((ch, idx) => {
                const isActive = ch.id === activeId;
                const letter = (ch.letter || ch.label.charAt(0)).toUpperCase();
                const num = String(idx + 1).padStart(2, '0');
                return (
                  <motion.button
                    key={ch.id}
                    type="button"
                    initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.92, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{
                      duration: 0.28,
                      delay: shouldReduceMotion ? 0 : idx * 0.03,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    onClick={() => onSelect(ch.id)}
                    className={`group text-left p-5 sm:p-6 rounded-2xl transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[145px] sm:min-h-[175px] focus-visible:outline-2 focus-visible:outline-cyan-300 ${
                      isActive
                        ? 'bg-[#06B6D4] text-[#07152B] shadow-xl shadow-cyan-500/20'
                        : 'bg-white/[0.06] hover:bg-white/[0.14] text-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 w-full">
                      <span
                        className={`font-display text-5xl sm:text-6xl font-extrabold leading-none tracking-tight transition-transform duration-200 group-hover:scale-105 ${
                          isActive ? 'text-[#07152B]' : 'text-cyan-300'
                        }`}
                      >
                        {letter}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[11px] font-mono tabular-nums ${
                            isActive ? 'text-[#07152B]/75 font-bold' : 'text-slate-400'
                          }`}
                        >
                          {num}
                        </span>
                        <ArrowUpRight
                          className={`w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                            isActive ? 'text-[#07152B]' : 'text-slate-400 group-hover:text-white'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                    </div>

                    <div className="space-y-1 pt-4">
                      <p
                        className={`font-display text-base sm:text-lg font-bold leading-snug ${
                          isActive ? 'text-[#07152B]' : 'text-white'
                        }`}
                      >
                        {ch.label}
                      </p>
                      {ch.description && (
                        <p
                          className={`text-xs leading-relaxed line-clamp-2 ${
                            isActive ? 'text-[#07152B]/80' : 'text-slate-300/85'
                          }`}
                        >
                          {ch.description}
                        </p>
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Minimal floating right-edge chapter rail, bookmarks index trigger, and back-to-top button
 * making navigation across long pages effortless even with a hidden browser scrollbar.
 */
export function ChapterRail({
  chapters,
  onOpenBookmarks,
}: {
  chapters: ChapterItem[];
  onOpenBookmarks?: () => void;
}) {
  const [activeId, setActiveId] = useState(chapters[0]?.id ?? '');
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 520);
      const midpoint = window.innerHeight * 0.42;
      let current = chapters[0]?.id ?? '';
      for (const ch of chapters) {
        const el = document.getElementById(ch.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= midpoint) {
          current = ch.id;
        }
      }
      setActiveId(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [chapters]);

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <nav
        aria-label="Page sections"
        className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-2.5 pointer-events-auto"
      >
        {chapters.map((ch) => {
          const active = ch.id === activeId;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => jumpTo(ch.id)}
              aria-label={ch.label}
              aria-current={active ? 'location' : undefined}
              className="group flex items-center gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded-full py-0.5 pl-2"
            >
              <span
                className={`text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full transition-all duration-200 ${
                  active
                    ? 'opacity-100 bg-[#102B55] text-white shadow-sm'
                    : 'opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 bg-white/95 text-[#102B55] border border-slate-200 shadow-xs'
                }`}
              >
                {ch.label}
              </span>
              <span
                className={`block rounded-full transition-all duration-200 ${
                  active
                    ? 'w-2.5 h-2.5 bg-[#06B6D4] ring-2 ring-[#102B55]/40'
                    : 'w-2 h-2 bg-slate-400/70 group-hover:bg-[#2563EB] group-hover:scale-125'
                }`}
              />
            </button>
          );
        })}

        {onOpenBookmarks && (
          <button
            type="button"
            onClick={onOpenBookmarks}
            aria-label="Open section bookmarks"
            title="Open bookmarks index"
            className="mt-1 w-7 h-7 rounded-full bg-[#102B55]/85 hover:bg-[#102B55] text-cyan-300 flex items-center justify-center shadow-md transition-transform hover:scale-105 cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </nav>

      {showTop && (
        <div className="fixed right-5 bottom-5 z-30 flex items-center gap-2">
          {onOpenBookmarks && (
            <button
              type="button"
              onClick={onOpenBookmarks}
              aria-label="Open section bookmarks"
              title="Jump to section"
              className="xl:hidden w-10 h-10 rounded-full bg-[#102B55]/90 hover:bg-[#102B55] text-cyan-300 shadow-lg border border-white/15 backdrop-blur-xs flex items-center justify-center transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            className="w-10 h-10 rounded-full bg-[#102B55]/90 hover:bg-[#102B55] text-white shadow-lg border border-white/15 backdrop-blur-xs flex items-center justify-center transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
