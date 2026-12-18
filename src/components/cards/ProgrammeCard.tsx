import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { SafeImage } from '../SafeImage.tsx';
import type { ProgrammeRecord } from '../../types/database.ts';

interface ProgrammeCardProps {
  programme: ProgrammeRecord;
  surface?: 'white' | 'soft';
}

export function ProgrammeCard({ programme, surface = 'white' }: ProgrammeCardProps) {
  const { t, localizedPath, pickText } = useLanguage();
  const title = pickText(programme.titleEn, programme.titleSw);
  const summary = pickText(programme.summaryEn, programme.summarySw);

  return (
    <article
      className={`group ${
        surface === 'soft' ? 'bg-[#F4F7FB]' : 'bg-white'
      } border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-[#2563EB]/60 hover:-translate-y-1 transition-all duration-300`}
    >
      <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
        <SafeImage
          src={programme.imageUrl}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      </div>
      <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <span className="capitalize">{programme.category.replace('-', ' ')}</span>
          </div>
          <h3 className="font-display text-lg font-bold text-[#102B55] leading-snug">{title}</h3>
          <p className="text-sm text-[#64748B] leading-relaxed">{summary}</p>
        </div>
        <Link
          to={localizedPath('/our-work')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
        >
          <span>{t.common.learnMore}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
