import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { SafeImage } from '../SafeImage.tsx';
import type { ArticleRecord } from '../../types/database.ts';

export function ArticleCard({ article }: { article: ArticleRecord }) {
  const { t, localizedPath, pickText } = useLanguage();
  const title = pickText(article.titleEn, article.titleSw);
  const excerpt = pickText(article.excerptEn, article.excerptSw);

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-[#2563EB]/50 transition-colors">
      {article.imageUrl && (
        <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
          <SafeImage
            src={article.imageUrl}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        </div>
      )}
      <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <span className="capitalize">{article.category}</span>
            {article.authorName && (
              <>
                <span aria-hidden="true">·</span>
                <span>{article.authorName}</span>
              </>
            )}
            {article.publishedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{article.publishedAt}</span>
              </>
            )}
          </div>
          <h3 className="font-display text-xl font-bold text-[#102B55] leading-snug">
            <Link
              to={localizedPath(`/news/${article.slug}`)}
              className="group-hover:text-[#2563EB] transition-colors"
            >
              {title}
            </Link>
          </h3>
          <p className="text-sm text-[#64748B] leading-relaxed">{excerpt}</p>
        </div>
        <Link
          to={localizedPath(`/news/${article.slug}`)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
        >
          <span>{t.common.readArticle}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
