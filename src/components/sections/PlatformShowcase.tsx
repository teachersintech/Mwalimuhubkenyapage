import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Settings } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useAuth } from '../../context/AuthContext.tsx';
import { isAdminRole } from '../../lib/supabase/auth.ts';
import { DEFAULT_MWALIMU_HUB_TOOL_URL } from '../../lib/supabase/config.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { GENERATED_MEDIA } from '../../data/previewContent.ts';
import { trackEvent } from '../../lib/analytics.ts';
import { SafeImage } from '../SafeImage.tsx';
import type { SiteSettingsPublic } from '../../types/database.ts';

interface PlatformShowcaseProps {
  settings: SiteSettingsPublic;
  variant?: 'navy' | 'light';
}

export function PlatformShowcase({ settings, variant = 'navy' }: PlatformShowcaseProps) {
  const { locale, t, localizedPath } = useLanguage();
  const { roles } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const isAdmin = isAdminRole(roles);
  const externalUrl = settings.externalPlatformUrl?.trim() || DEFAULT_MWALIMU_HUB_TOOL_URL;
  const openNewTab = settings.externalPlatformOpenNewTab !== false;
  const isNavy = variant === 'navy';

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const frameY = useTransform(scrollYProgress, [0, 0.5, 1], [36, 0, -28]);
  const frameScale = useTransform(scrollYProgress, [0, 0.45, 1], [0.95, 1.0, 0.98]);

  return (
    <section
      ref={sectionRef}
      className={
        isNavy
          ? 'py-16 lg:py-22 bg-[#102B55] text-white overflow-x-clip'
          : 'py-16 lg:py-22 bg-white border-y border-slate-200 text-[#172033] overflow-x-clip'
      }
    >
      <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-5 space-y-5">
            <p
              className={`text-xs font-semibold uppercase tracking-wider ${
                isNavy ? 'text-cyan-300' : 'text-[#2563EB]'
              }`}
            >
              {t.nav.platform}
            </p>
            <h2
              className={`font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-balance leading-tight ${
                isNavy ? 'text-white' : 'text-[#102B55]'
              }`}
            >
              {t.sections.platformHeading}
            </h2>
            <p
              className={`text-base leading-relaxed ${
                isNavy ? 'text-slate-200' : 'text-[#64748B]'
              }`}
            >
              {t.sections.platformSub}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {externalUrl ? (
                <>
                  <a
                    href={externalUrl}
                    target={openNewTab ? '_blank' : '_self'}
                    rel={openNewTab ? 'noopener noreferrer' : undefined}
                    onClick={() => trackEvent('mwalimu_hub_platform_click', { source: 'platform_showcase' })}
                    className={`inline-flex items-center gap-2 px-6 py-3 text-sm font-bold rounded-lg transition-all hover:-translate-y-0.5 min-h-[46px] ${
                      isNavy
                        ? 'bg-[#06B6D4] text-[#0A1B36] hover:bg-cyan-300'
                        : 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                    }`}
                  >
                    <span>{t.sections.platformCta}</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <Link
                    to={localizedPath('/products/mwalimu-hub')}
                    className={`inline-flex items-center gap-1.5 px-5 py-3 text-sm font-semibold rounded-lg border min-h-[46px] transition-colors ${
                      isNavy
                        ? 'border-white/25 text-white hover:bg-white/10'
                        : 'border-slate-300 text-[#102B55] hover:bg-[#F4F7FB]'
                    }`}
                  >
                    <span>{locale === 'sw' ? 'Maelezo ya Bidhaa' : 'View Product Details'}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </>
              ) : (
                <Link
                  to={localizedPath('/products/mwalimu-hub')}
                  className={`inline-flex items-center gap-2 px-6 py-3 text-sm font-bold rounded-lg transition-all hover:-translate-y-0.5 min-h-[46px] ${
                    isNavy
                      ? 'bg-[#06B6D4] text-[#0A1B36] hover:bg-cyan-300'
                      : 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                  }`}
                >
                  <span>{locale === 'sw' ? 'Gundua Mwalimu Hub' : 'Explore Mwalimu Hub'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              )}
              {isAdmin && (
                <Link
                  to="/admin?section=settings"
                  className={`inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold rounded-lg border min-h-[46px] ${
                    isNavy
                      ? 'border-white/25 text-white hover:bg-white/10'
                      : 'border-slate-300 text-[#102B55] hover:bg-[#F4F7FB]'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{externalUrl ? 'Edit Tool URL' : 'Link Sign-In URL'}</span>
                </Link>
              )}
            </div>
            <p className={`text-xs ${isNavy ? 'text-slate-300' : 'text-[#64748B]'}`}>
              {t.sections.platformUrlNote}
            </p>
          </div>

          <div className="lg:col-span-7">
            <motion.div
              style={shouldReduceMotion ? undefined : { y: frameY, scale: frameScale }}
              className={`group aspect-[16/9] rounded-2xl overflow-hidden border will-change-transform transition-shadow duration-300 ${
                isNavy
                  ? 'border-white/15 bg-[#0A1B36] shadow-2xl shadow-[#050D1A]/40'
                  : 'border-slate-200 bg-[#F4F7FB] shadow-lg'
              }`}
            >
              <SafeImage
                src={GENERATED_MEDIA.academicPlatform}
                alt={t.sections.platformHeading}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
