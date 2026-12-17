import { useLanguage } from '../i18n/LanguageContext.tsx';
import { resolveBrandLogoUrl } from '../config/brand.ts';

interface BrandMarkProps {
  logoUrl?: string;
  compact?: boolean;
}

export function BrandMark({ logoUrl, compact = false }: BrandMarkProps) {
  const { t } = useLanguage();
  const resolvedLogoUrl = resolveBrandLogoUrl(logoUrl);

  if (resolvedLogoUrl) {
    return (
      <span className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0">
        <img
          src={resolvedLogoUrl}
          alt={t.brandName}
          referrerPolicy="no-referrer"
          className={compact ? 'h-7 sm:h-8 w-auto object-contain' : 'h-9 sm:h-10 w-auto object-contain'}
        />
        <span className="font-display text-sm sm:text-base lg:text-lg font-bold tracking-tight text-[#102B55] whitespace-nowrap shrink-0">
          {t.brandName}
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0">
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#102B55] text-[10px] sm:text-xs font-display font-bold tracking-tight text-white shrink-0"
      >
        MH
      </span>
      <span className="font-display text-sm sm:text-base lg:text-lg font-bold tracking-tight text-[#102B55] whitespace-nowrap shrink-0">
        {t.brandName}
      </span>
    </span>
  );
}
