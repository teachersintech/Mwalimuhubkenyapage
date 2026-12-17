import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionTo?: string;
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  actionTo,
}: SectionHeaderProps) {
  const { localizedPath } = useLanguage();

  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="space-y-1.5 max-w-2xl">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55] text-balance">
          {title}
        </h2>
        {subtitle && <p className="text-sm sm:text-base text-[#64748B]">{subtitle}</p>}
      </div>
      {actionLabel && actionTo && (
        <Link
          to={localizedPath(actionTo)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline whitespace-nowrap shrink-0"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
