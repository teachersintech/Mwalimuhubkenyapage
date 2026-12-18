import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { isStaffRole } from '../lib/supabase/auth.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchPublishedArticles } from '../lib/public-data.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { PageContainer, SkeletonCard, SkeletonLine } from '../components/ui/index.ts';
import type { ArticleRecord } from '../types/database.ts';

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const { roles } = useAuth();
  const allowStaffPreview = searchParams.get('preview') === 'true' && isStaffRole(roles);
  const { locale, t, localizedPath, pickText } = useLanguage();
  const [article, setArticle] = useState<ArticleRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchPublishedArticles({ includeDrafts: allowStaffPreview }).then((res) => {
      if (!active) return;
      const found = res.items.find((item) => item.slug === slug) ?? null;
      setArticle(found);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [slug, allowStaffPreview]);

  const title = article ? pickText(article.titleEn, article.titleSw) : t.nav.news;
  const excerpt = article ? pickText(article.excerptEn, article.excerptSw) : t.sections.newsSub;

  const articleJsonLd = useMemo(() => {
    if (!article) return undefined;
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: pickText(article.titleEn, article.titleSw),
      description: pickText(article.excerptEn, article.excerptSw),
      datePublished: article.publishedAt || undefined,
      image: article.imageUrl || undefined,
      author: article.authorName
        ? {
            '@type': 'Person',
            name: article.authorName,
          }
        : undefined,
      publisher: {
        '@type': 'Organization',
        name: 'Hart Technologies',
      },
    };
  }, [article, locale]);

  usePageSeo(`${title} – ${t.brandName}`, excerpt, articleJsonLd, {
    ogType: 'article',
    ogImage: article?.imageUrl,
  });

  if (loading) {
    return (
      <PageContainer maxWidth="4xl" className="space-y-6">
        <SkeletonLine widthClass="w-32" />
        <SkeletonLine widthClass="w-3/4" />
        <SkeletonCard heightClass="h-72" />
      </PageContainer>
    );
  }

  if (!article) {
    return (
      <PageContainer maxWidth="4xl" className="space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#102B55]">
          {locale === 'sw' ? 'Makala hayakupatikana' : 'Article not found'}
        </h1>
        <Link
          to={localizedPath('/news')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#2563EB] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.backToList}</span>
        </Link>
      </PageContainer>
    );
  }

  return (
    <PageContainer maxWidth="4xl" className="space-y-8">
      {allowStaffPreview && article.status !== 'published' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
          <span>
            Staff Preview Mode ({article.status}) — Unpublished articles remain hidden from public visitors.
          </span>
          <Link to="/admin" className="font-semibold text-[#102B55] underline">
            Return to Admin Dashboard
          </Link>
        </div>
      )}
      <Link
        to={localizedPath('/news')}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#2563EB] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{t.common.backToList}</span>
      </Link>

      <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {article.imageUrl && (
          <div className="aspect-[16/9] bg-slate-100">
            <SafeImage
              src={article.imageUrl}
              alt={title}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="p-6 sm:p-10 space-y-6">
          <header className="space-y-3 border-b border-slate-200 pb-6">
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
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#102B55] text-balance leading-tight">
              {title}
            </h1>
            <p className="text-base sm:text-lg text-[#64748B] leading-relaxed">{excerpt}</p>
          </header>

          <div className="max-w-prose text-base text-[#172033] leading-relaxed whitespace-pre-line">
            {pickText(article.bodyEn, article.bodySw)}
          </div>
        </div>
      </article>
    </PageContainer>
  );
}
