import { useLanguage } from '../i18n/LanguageContext.tsx';
import { BRAND_CONFIG, resolveBrandLogoUrl, resolveLocalBrandAsset } from '../config/brand.ts';

interface BrandMarkProps {
  logoUrl?: string;
  compact?: boolean;
  tone?: 'light' | 'dark';
}

export function BrandMark({ logoUrl, compact = false, tone = 'light' }: BrandMarkProps) {
  const { t } = useLanguage();
  const resolvedLogoUrl = resolveBrandLogoUrl(logoUrl);
  const isFullLockup =
    Boolean(resolvedLogoUrl?.includes('mwalimu-hub-logo-horizontal'));

  if (resolvedLogoUrl) {
    if (isFullLockup) {
      const displaySrc =
        tone === 'dark'
          ? resolveLocalBrandAsset(BRAND_CONFIG.defaultHorizontalLogoDarkPath)
          : resolvedLogoUrl;
      return (
        <span className="inline-flex items-center whitespace-nowrap shrink-0">
          <img
            src={displaySrc}
            alt={t.brandName}
            referrerPolicy="no-referrer"
            className={
              compact
                ? 'h-8 sm:h-9 w-auto max-w-[175px] sm:max-w-[195px] object-contain'
                : 'h-10 sm:h-12 w-auto max-w-[240px] object-contain'
            }
          />
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0">
        <img
          src={resolvedLogoUrl}
          alt={t.brandName}
          referrerPolicy="no-referrer"
          className={compact ? 'h-7 sm:h-8 w-auto object-contain' : 'h-9 sm:h-10 w-auto object-contain'}
        />
        <span
          className={`font-display text-sm sm:text-base lg:text-lg font-bold tracking-tight whitespace-nowrap shrink-0 ${
            tone === 'dark' ? 'text-white' : 'text-[#102B55]'
          }`}
        >
          {t.brandName}
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0">
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-[10px] sm:text-xs font-display font-bold tracking-tight shrink-0 ${
          tone === 'dark' ? 'bg-white/20 text-white' : 'bg-[#102B55] text-white'
        }`}
      >
        MH
      </span>
      <span
        className={`font-display text-sm sm:text-base lg:text-lg font-bold tracking-tight whitespace-nowrap shrink-0 ${
          tone === 'dark' ? 'text-white' : 'text-[#102B55]'
        }`}
      >
        {t.brandName}
      </span>
    </span>
  );
}
