import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchPublishedArticles } from '../lib/public-data.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { ArticleCard } from '../components/cards/ArticleCard.tsx';
import { EditorialPageBanner } from '../components/sections/EditorialPageBanner.tsx';
import { EmptyState } from '../components/sections/EmptyState.tsx';
import { PageContainer, SkeletonCard } from '../components/ui/index.ts';
import type { ArticleRecord } from '../types/database.ts';

export function NewsPage() {
  const { locale, t } = useLanguage();
  usePageSeo(t.meta.newsTitle, t.sections.newsSub);

  const [articles, setArticles] = useState<ArticleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<'all' | ArticleRecord['category']>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    fetchPublishedArticles().then((res) => {
      if (!active) return;
      setArticles(res.items);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(() => {
    return articles.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${a.titleEn} ${a.titleSw} ${a.excerptEn} ${a.excerptSw}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [articles, category, search]);

  return (
    <div className="bg-[#F4F7FB]">
      <EditorialPageBanner
        eyebrow={locale === 'sw' ? 'Habari na Uchambuzi' : 'News & Insights'}
        title={t.nav.news}
        description={t.sections.newsSub}
        imageSrc={GENERATED_MEDIA.documentStudio}
      />

      <PageContainer maxWidth="6xl" className="space-y-10">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-3xl">
          {locale === 'sw'
            ? 'Tumia vichujio vilivyo hapa chini kuchagua matangazo rasmi, uchambuzi wa elimu na AI, taarifa za matukio, au habari za jumuiya. Kila makala imeandikwa ili kuwapa walimu, wakuu wa shule, na wazazi uelewa ulio wazi na wa vitendo.'
            : 'Use the filters below to explore official notices, practical commentary on education and AI, programme announcements, and stories from across our network. Articles are written to give teachers, school leaders, and partners clear, grounded insight they can actually use.'}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(['all', 'news', 'insight', 'notice', 'announcement'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg capitalize transition-colors ${
                category === cat
                  ? 'bg-[#102B55] text-white'
                  : 'bg-[#F4F7FB] text-[#64748B] hover:text-[#102B55]'
              }`}
            >
              {cat === 'all' ? t.common.allCategories : cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.searchPlaceholder}
            aria-label={t.common.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F4F7FB] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <SkeletonCard heightClass="h-80" />
          <SkeletonCard heightClass="h-80" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          onReset={() => {
            setCategory('all');
            setSearch('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visible.map((art) => (
            <ArticleCard key={art.id} article={art} />
          ))}
        </div>
      )}
      </PageContainer>
    </div>
  );
}
