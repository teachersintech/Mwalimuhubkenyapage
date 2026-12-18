import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { GENERATED_MEDIA } from '../data/previewContent.ts';

interface HeroSlide {
  id: string;
  src: string;
  chapter: string;
  title: string;
  caption: string;
  kbClass: 'hero-kb-a' | 'hero-kb-b';
}

interface HeroShowcaseProps {
  locale: 'en' | 'sw';
  eyebrow: string;
  headline: string;
  subtitle: string;
  primaryCtaLabel: string;
  primaryCtaTo: string;
  secondaryCtaLabel: string;
  secondaryCtaTo: string;
  primaryCaption: string;
}

const SLIDE_DURATION_MS = 6000;

export function HeroShowcase({
  locale,
  eyebrow,
  headline,
  subtitle,
  primaryCtaLabel,
  primaryCtaTo,
  secondaryCtaLabel,
  secondaryCtaTo,
  primaryCaption,
}: HeroShowcaseProps) {
  const isSw = locale === 'sw';
  const [activeIndex, setActiveIndex] = useState(0);

  const slides: HeroSlide[] = useMemo(
    () => [
      {
        id: 'educators',
        src: GENERATED_MEDIA.heroEducators,
        chapter: '01',
        title: isSw ? 'Ushirikiano wa Walimu' : 'Connected Educators',
        caption: primaryCaption,
        kbClass: 'hero-kb-a',
      },
      {
        id: 'development',
        src: GENERATED_MEDIA.teacherDev,
        chapter: '02',
        title: isSw ? 'Maendeleo ya Kitaaluma' : 'Professional Mastery',
        caption: isSw
          ? 'Warsha za vitendo na mafunzo endelevu ya mtaala wa CBC kwa walimu wa Kenya.'
          : 'Practice-led CBC workshops and coaching cohorts strengthening classroom leadership.',
        kbClass: 'hero-kb-b',
      },
      {
        id: 'digital',
        src: GENERATED_MEDIA.digitalEd,
        chapter: '03',
        title: isSw ? 'Elimu ya Kidijitali' : 'Digital Classrooms',
        caption: isSw
          ? 'Teknolojia ya kisasa inayorahisisha ufundishaji, tathmini, na usimamizi wa shule.'
          : 'Purpose-built school technology unifying attendance, assessments, and academic records.',
        kbClass: 'hero-kb-a',
      },
      {
        id: 'summit',
        src: GENERATED_MEDIA.summitNairobi,
        chapter: '04',
        title: isSw ? 'Makongamano na Matukio' : 'National Convenings',
        caption: isSw
          ? 'Kuunganisha shule, viongozi wa elimu, na wadau katika majukwaa ya ubunifu nchini Kenya.'
          : 'Physical, virtual, and hybrid symposia bringing education leaders together across Kenya.',
        kbClass: 'hero-kb-b',
      },
    ],
    [isSw, primaryCaption],
  );

  // Single lightweight interval, zero parent re-renders
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(id);
  }, [slides.length]);

  const current = slides[activeIndex];

  return (
    <section className="relative w-full h-[calc(100svh-4rem)] min-h-[540px] flex flex-col justify-between overflow-hidden bg-[#07152B]">
      {/* Pre-mounted, GPU-composited background layers (zero image remount lag) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden pointer-events-none select-none"
        style={{ contain: 'layout paint' }}
      >
        {slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={slide.id}
              style={{
                opacity: isActive ? 1 : 0,
                transition: 'opacity 1.05s cubic-bezier(0.22, 1, 0.36, 1)',
                willChange: 'opacity',
              }}
              className="absolute inset-0"
            >
              <img
                src={slide.src}
                alt=""
                loading="eager"
                decoding="async"
                fetchPriority={idx === 0 ? 'high' : 'low'}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover ${slide.kbClass}`}
              />
            </div>
          );
        })}

        {/* Measured contrast scrims for crisp foreground text legibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#07152B]/88 via-[#07152B]/56 to-[#07152B]/28" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07152B]/90 via-[#07152B]/14 to-[#07152B]/32" />
      </div>

      {/* Foreground Hero Words */}
      <div className="relative z-10 flex-1 flex items-center max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 pt-10 pb-24 sm:pb-20">
        <div className="max-w-3xl space-y-5 sm:space-y-6">
          <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-amber-300">
            {eyebrow}
          </p>

          <h1
            className="font-display font-bold tracking-tight text-white text-balance leading-[1.06]"
            style={{ fontSize: 'clamp(2.25rem, 4.6vw, 4.25rem)' }}
          >
            {headline}
          </h1>

          <p className="text-base sm:text-lg lg:text-xl text-slate-100/95 leading-relaxed max-w-2xl">
            {subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-2">
            <Link
              to={primaryCtaTo}
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#2563EB] text-white text-sm sm:text-base font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors min-h-[48px] whitespace-nowrap shrink-0 shadow-lg shadow-[#07152B]/40"
            >
              <span>{primaryCtaLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to={secondaryCtaTo}
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-white/12 text-white border border-white/35 backdrop-blur-xs text-sm sm:text-base font-semibold rounded-lg hover:bg-white/22 transition-colors min-h-[48px] whitespace-nowrap shrink-0"
            >
              <span>{secondaryCtaLabel}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Stationary Bottom Progress Bar — Captions Anchored Above It & Extend Upward Only */}
      <div className="relative z-10 max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 pb-6 sm:pb-7">
        <div className="relative">
          {/* Caption grows strictly UPWARD from the progress bar so bar never shifts */}
          <div className="absolute bottom-full inset-x-0 pb-3 pointer-events-none">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5 sm:gap-6">
              <p className="text-xs font-mono font-medium text-amber-300 tabular-nums tracking-wide shrink-0">
                {current.chapter} · {current.title}
              </p>
              <p className="text-xs sm:text-sm text-slate-100/90 sm:text-right max-w-2xl leading-snug">
                {current.caption}
              </p>
            </div>
          </div>

          {/* Stationary 4-Segment Compositor Progress Track */}
          <div
            className="grid grid-cols-4 gap-2 sm:gap-3"
            role="tablist"
            aria-label={isSw ? 'Matukio ya onyesho' : 'Background scenes'}
          >
            {slides.map((slide, idx) => {
              const active = idx === activeIndex;
              const completed = idx < activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`${slide.chapter} ${slide.title}`}
                  onClick={() => setActiveIndex(idx)}
                  className="py-1.5 group cursor-pointer focus-visible:outline-2 focus-visible:outline-white rounded"
                >
                  <span className="block h-[2.5px] w-full bg-white/25 rounded-full overflow-hidden">
                    {active ? (
                      <span
                        key={`${slide.id}-${activeIndex}`}
                        className="block h-full w-full bg-amber-300 hero-progress-bar"
                      />
                    ) : (
                      <span
                        className={`block h-full w-full transition-colors duration-200 ${
                          completed ? 'bg-white/75' : 'bg-transparent group-hover:bg-white/40'
                        }`}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
