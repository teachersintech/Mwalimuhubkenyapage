import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, Bookmark } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { useNetworkProfile } from '../hooks/useNetworkProfile.ts';

interface HeroSlide {
  id: string;
  src: string;
  chapter: string;
  watermark: string;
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
  onSecondaryClick?: () => void;
  primaryCaption: string;
  nextSectionId?: string;
  onOpenBookmarks?: () => void;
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
  onSecondaryClick,
  primaryCaption,
  nextSectionId = 'ecosystem',
  onOpenBookmarks,
}: HeroShowcaseProps) {
  const isSw = locale === 'sw';
  const sectionRef = useRef<HTMLElement>(null);
  const { isLowBandwidth, shouldReduceMotion, isLargeScreen } = useNetworkProfile();
  const useParallax = !shouldReduceMotion && isLargeScreen;
  const [activeIndex, setActiveIndex] = useState(0);
  const [mountedIndices, setMountedIndices] = useState<number[]>([0]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.04]);
  const watermarkY = useTransform(scrollYProgress, [0, 1], ['0%', '-12%']);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -32]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.82], [1, 0.25]);

  const slides: HeroSlide[] = useMemo(
    () => [
      {
        id: 'educators',
        src: GENERATED_MEDIA.heroEducators,
        chapter: '01',
        watermark: '01',
        title: isSw ? 'Ushirikiano wa Walimu' : 'Connected Educators',
        caption: primaryCaption,
        kbClass: 'hero-kb-a',
      },
      {
        id: 'development',
        src: GENERATED_MEDIA.teacherDev,
        chapter: '02',
        watermark: '02',
        title: isSw ? 'Maendeleo ya Kitaaluma' : 'Professional Mastery',
        caption: isSw
          ? 'Mafunzo ya vitendo yanayowasaidia walimu kutumia teknolojia na AI kwa ujasiri na uwajibikaji darasani.'
          : 'Hands-on training helping educators adopt classroom technology and responsible AI with confidence.',
        kbClass: 'hero-kb-b',
      },
      {
        id: 'digital',
        src: GENERATED_MEDIA.digitalEd,
        chapter: '03',
        watermark: '03',
        title: isSw ? 'Elimu ya Kidijitali' : 'Digital Classrooms',
        caption: isSw
          ? 'Mwalimu Hub hurahisisha tathmini za CBC/CBE, kadi za ripoti, ratiba na rekodi za kila siku za shule.'
          : 'Mwalimu Hub streamlines CBC/CBE assessments, report cards, timetables, and daily school records.',
        kbClass: 'hero-kb-a',
      },
      {
        id: 'summit',
        src: GENERATED_MEDIA.summitNairobi,
        chapter: '04',
        watermark: '04',
        title: isSw ? 'Makongamano na Matukio' : 'National Convenings',
        caption: isSw
          ? 'Kuunganisha shule, viongozi wa elimu na wabunifu katika majukwaa ya kubadilishana maarifa.'
          : 'Bringing schools, educators, and innovators together to share ideas and shape better learning.',
        kbClass: 'hero-kb-b',
      },
    ],
    [isSw, primaryCaption],
  );

  // Ensure the active slide is mounted; on fast connections preload the next slide only after first paint.
  useEffect(() => {
    setMountedIndices((prev) => (prev.includes(activeIndex) ? prev : [...prev, activeIndex]));
    if (isLowBandwidth) return;
    const nextIdx = (activeIndex + 1) % slides.length;
    const timer = window.setTimeout(() => {
      setMountedIndices((prev) => (prev.includes(nextIdx) ? prev : [...prev, nextIdx]));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isLowBandwidth, slides.length]);

  // Single lightweight interval, skipped on reduced-motion or low-bandwidth save-data connections
  useEffect(() => {
    if (shouldReduceMotion) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(id);
  }, [slides.length, shouldReduceMotion]);

  const current = slides[activeIndex];

  const handleExploreClick = () => {
    if (onOpenBookmarks) {
      onOpenBookmarks();
      return;
    }
    const target = document.getElementById(nextSectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative w-full h-[100vh] supports-[height:100dvh]:h-[100dvh] min-h-[560px] flex flex-col overflow-hidden bg-[#07152B]"
    >
      {/* Only slide 0 loads eagerly; subsequent slides mount progressively to conserve mobile data */}
      <motion.div
        aria-hidden="true"
        style={useParallax ? { y: bgY, scale: bgScale } : undefined}
        className={`absolute inset-0 overflow-hidden pointer-events-none select-none ${
          useParallax ? 'will-change-transform' : ''
        }`}
      >
        {slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          const isMounted = mountedIndices.includes(idx);
          return (
            <div
              key={slide.id}
              style={{
                opacity: isActive ? 1 : 0,
                transition: shouldReduceMotion
                  ? 'opacity 0.25s ease'
                  : 'opacity 0.9s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="absolute inset-0"
            >
              {isMounted && (
                <img
                  src={slide.src}
                  alt=""
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  fetchPriority={idx === 0 ? 'high' : 'low'}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover object-center ${
                    shouldReduceMotion || !isActive ? '' : slide.kbClass
                  }`}
                />
              )}
            </div>
          );
        })}

        {/* Measured contrast scrims for crisp foreground text legibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#07152B]/90 via-[#07152B]/62 to-[#07152B]/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07152B]/95 via-[#07152B]/22 to-[#07152B]/35" />
      </motion.div>

      {/* Oversized editorial chapter watermark */}
      <motion.div
        aria-hidden="true"
        style={useParallax ? { y: watermarkY } : undefined}
        className="hidden md:block absolute right-6 lg:right-14 top-1/2 -translate-y-1/2 z-[2] pointer-events-none select-none"
      >
        <span
          key={current.id}
          className="font-serif-accent text-white/[0.08] leading-none tracking-tight block transition-opacity duration-500"
          style={{ fontSize: 'clamp(8rem, 18vw, 16rem)' }}
        >
          {current.watermark}
        </span>
      </motion.div>

      {/* Foreground Hero Copy */}
      <motion.div
        style={useParallax ? { y: copyY, opacity: copyOpacity } : undefined}
        className="relative z-10 flex-1 min-h-0 flex items-center max-w-[1620px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 2xl:px-16 pt-20 sm:pt-24 pb-4 sm:pb-6"
      >
        <div className="max-w-3xl space-y-4 sm:space-y-5 lg:space-y-6">
          <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-cyan-300">
            {eyebrow}
          </p>

          <h1
            className="font-display font-bold tracking-tight text-white text-balance leading-[1.06]"
            style={{ fontSize: 'clamp(1.9rem, 4.1vw, 3.85rem)' }}
          >
            {headline}
          </h1>

          <p className="text-sm sm:text-base lg:text-lg xl:text-xl text-slate-100/95 leading-relaxed max-w-2xl">
            {subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1 sm:pt-2">
            <Link
              to={primaryCtaTo}
              className="inline-flex items-center gap-2 px-6 sm:px-7 py-3 sm:py-3.5 bg-[#06B6D4] text-[#07152B] text-sm sm:text-base font-bold rounded-lg hover:bg-cyan-300 transition-colors min-h-[44px] sm:min-h-[48px] whitespace-nowrap shrink-0 shadow-lg shadow-[#07152B]/40"
            >
              <span>{primaryCtaLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to={secondaryCtaTo}
              onClick={onSecondaryClick}
              className="inline-flex items-center gap-2 px-6 sm:px-7 py-3 sm:py-3.5 bg-white/12 text-white border border-white/35 backdrop-blur-xs text-sm sm:text-base font-semibold rounded-lg hover:bg-white/22 transition-colors min-h-[44px] sm:min-h-[48px] whitespace-nowrap shrink-0"
            >
              <span>{secondaryCtaLabel}</span>
            </Link>
          </div>
        </div>
      </motion.div>

      {/* Bottom Dock (shrink-0 so loader & caption are always visible across mobile, laptop, and full desktop) */}
      <div className="shrink-0 relative z-10 max-w-[1620px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 2xl:px-16 pb-5 sm:pb-6 lg:pb-7 pt-2 flex flex-col gap-3 sm:gap-3.5">
        {/* Borderless changing words aligned directly above the clickable bookmark zoom-out trigger */}
        <div className="flex justify-start sm:justify-end">
          <div className="w-full sm:w-auto sm:max-w-[340px] md:max-w-[380px] lg:max-w-[430px] sm:text-right flex flex-col sm:items-end gap-2">
            <div className="pointer-events-none space-y-1 drop-shadow-[0_2px_10px_rgba(7,21,43,0.85)]">
              <p className="text-[11px] font-mono font-semibold text-amber-300 tabular-nums tracking-[0.12em] uppercase">
                {current.chapter} · {current.title}
              </p>
              <p className="text-xs sm:text-[13px] text-slate-100/95 leading-snug">
                {current.caption}
              </p>
            </div>

            <button
              type="button"
              onClick={handleExploreClick}
              aria-haspopup={onOpenBookmarks ? 'dialog' : undefined}
              className="inline-flex items-center gap-2 py-1 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] text-white hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap shrink-0 group focus-visible:outline-2 focus-visible:outline-cyan-300 rounded"
            >
              {onOpenBookmarks && (
                <Bookmark
                  className="w-3.5 h-3.5 text-cyan-300/90 group-hover:text-cyan-300 transition-colors"
                  aria-hidden="true"
                />
              )}
              <span>{isSw ? 'Chagua sehemu' : 'Scroll to explore'}</span>
              <ArrowDown
                className={`w-4 h-4 ${shouldReduceMotion ? '' : 'scroll-cue-drift'}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Clean, borderless 4-segment loader line — always visible on every screen size */}
        <div
          className="grid grid-cols-4 gap-2 sm:gap-3.5 w-full"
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
                className="py-2 group cursor-pointer focus-visible:outline-2 focus-visible:outline-white rounded"
              >
                <span className="block h-[3px] sm:h-[4px] w-full bg-white/30 rounded-full overflow-hidden">
                  {active ? (
                    <span
                      key={`${slide.id}-${activeIndex}`}
                      className="block h-full w-full bg-amber-300 hero-progress-bar rounded-full"
                    />
                  ) : (
                    <span
                      className={`block h-full w-full transition-colors duration-200 rounded-full ${
                        completed ? 'bg-white/85' : 'bg-transparent group-hover:bg-white/50'
                      }`}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
