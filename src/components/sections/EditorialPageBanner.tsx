import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface EditorialPageBannerProps {
  eyebrow?: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt?: string;
  children?: React.ReactNode;
}

/**
 * Full-bleed dark-navy editorial banner giving every inner page the same visual craft
 * as the homepage while loading only one crisp, priority-fetched photograph.
 */
export function EditorialPageBanner({
  eyebrow,
  title,
  description,
  imageSrc,
  imageAlt = '',
  children,
}: EditorialPageBannerProps) {
  const { t } = useLanguage();

  return (
    <section className="relative w-full overflow-hidden bg-[#07152B] text-white">
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
        <img
          src={imageSrc}
          alt={imageAlt}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07152B]/94 via-[#07152B]/80 to-[#07152B]/50" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07152B]/92 via-transparent to-[#07152B]/40" />
      </div>

      <div className="relative z-10 max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 py-14 sm:py-16 lg:py-22 space-y-5">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] text-cyan-300">
            {eyebrow || t.brandName}
          </p>
          <h1
            className="font-display font-bold tracking-tight text-white text-balance leading-[1.06]"
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3.35rem)' }}
          >
            {title}
          </h1>
          <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
            {description}
          </p>
        </div>

        {children && <div className="pt-1 flex flex-wrap items-center gap-3">{children}</div>}
      </div>
    </section>
  );
}
