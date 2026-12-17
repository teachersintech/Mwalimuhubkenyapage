import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import type { OpportunityRecord } from '../../types/database.ts';

interface OpportunityCardProps {
  opportunity: OpportunityRecord;
  surface?: 'white' | 'soft';
  compact?: boolean;
}

export function OpportunityCard({
  opportunity,
  surface = 'white',
  compact = false,
}: OpportunityCardProps) {
  const { locale, t, localizedPath, pickText } = useLanguage();
  const title = pickText(opportunity.titleEn, opportunity.titleSw);
  const summary = pickText(opportunity.summaryEn, opportunity.summarySw);

  return (
    <article
      className={`${
        surface === 'soft' ? 'bg-[#F4F7FB]' : 'bg-white'
      } border border-slate-200 rounded-xl ${
        compact ? 'p-5 space-y-2.5' : 'p-6 flex flex-col md:flex-row md:items-center justify-between gap-6'
      }`}
    >
      <div className="space-y-2 max-w-3xl">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
          <span className="capitalize">{opportunity.type}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {t.common.deadlineLabel}: {opportunity.deadline}
          </span>
        </div>
        <h3
          className={`font-display font-bold text-[#102B55] leading-snug ${
            compact ? 'text-base' : 'text-xl'
          }`}
        >
          {title}
        </h3>
        <p className="text-sm text-[#64748B] leading-relaxed">{summary}</p>
      </div>

      <div className="shrink-0">
        {opportunity.externalUrl ? (
          <a
            href={opportunity.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8] min-h-[40px] whitespace-nowrap"
          >
            <span>{t.common.applyExternal}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        ) : (
          <Link
            to={compact ? localizedPath('/opportunities') : localizedPath('/contact')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
          >
            <span>
              {compact
                ? t.common.applyExternal
                : locale === 'sw'
                  ? 'Uliza Maelezo'
                  : 'Enquire via Contact'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  );
}
