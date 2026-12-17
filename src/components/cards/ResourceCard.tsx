import { Download, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import type { ResourceRecord } from '../../types/database.ts';

export function ResourceCard({ resource }: { resource: ResourceRecord }) {
  const { locale, t, localizedPath, pickText } = useLanguage();
  const title = pickText(resource.titleEn, resource.titleSw);
  const description = pickText(resource.descriptionEn, resource.descriptionSw);

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
          <FileText className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
          <span className="capitalize">{resource.category.replace('-', ' ')}</span>
          {resource.fileType && (
            <>
              <span aria-hidden="true">·</span>
              <span>{resource.fileType}</span>
            </>
          )}
        </div>
        <h3 className="font-display text-lg font-bold text-[#102B55] leading-snug">{title}</h3>
        <p className="text-sm text-[#64748B] leading-relaxed">{description}</p>
      </div>

      <div>
        {resource.fileUrl ? (
          <a
            href={resource.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8] min-h-[40px]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.common.downloadResource}</span>
          </a>
        ) : (
          <Link
            to={localizedPath('/contact')}
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            {locale === 'sw'
              ? 'Omba Nakala ya Kidijitali'
              : 'Request Institutional Copy'}
          </Link>
        )}
      </div>
    </article>
  );
}
