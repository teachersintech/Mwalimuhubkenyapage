import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchPublishedResources } from '../lib/public-data.ts';
import { ResourceCard } from '../components/cards/ResourceCard.tsx';
import { PageHeader } from '../components/sections/PageHeader.tsx';
import { EmptyState } from '../components/sections/EmptyState.tsx';
import { PageContainer, SkeletonCard } from '../components/ui/index.ts';
import type { ResourceRecord } from '../types/database.ts';

export function ResourcesPage() {
  const { locale, t } = useLanguage();
  usePageSeo(t.meta.resourcesTitle, t.nav.resources);

  const [resources, setResources] = useState<ResourceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | ResourceRecord['category']>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    fetchPublishedResources().then((res) => {
      if (!active) return;
      setResources(res.items);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(() => {
    return resources.filter((r) => {
      if (filter !== 'all' && r.category !== filter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${r.titleEn} ${r.titleSw} ${r.descriptionEn} ${r.descriptionSw}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [resources, filter, search]);

  return (
    <PageContainer maxWidth="6xl" className="space-y-10">
      <PageHeader
        title={t.nav.resources}
        description={
          locale === 'sw'
            ? 'Gundua machapisho ya elimu, ripoti, miongozo ya vitendo, na nyenzo za kujifunzia zilizoundwa kuwasaidia walimu, wakuu wa shule, na wanafunzi kutumia teknolojia kwa ujasiri na matokeo mazuri darasani.'
            : 'Explore educational publications, reports, practical guides, and classroom learning materials designed to help teachers, school leaders, and learners put modern technology to work with confidence.'
        }
      />

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(['all', 'publication', 'report', 'guide', 'learning-material'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg capitalize transition-colors ${
                filter === cat
                  ? 'bg-[#102B55] text-white'
                  : 'bg-[#F4F7FB] text-[#64748B] hover:text-[#102B55]'
              }`}
            >
              {cat === 'all' ? t.common.allCategories : cat.replace('-', ' ')}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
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
          <SkeletonCard heightClass="h-56" />
          <SkeletonCard heightClass="h-56" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          onReset={() => {
            setFilter('all');
            setSearch('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visible.map((res) => (
            <ResourceCard key={res.id} resource={res} />
          ))}
        </div>
      )}
    </PageContainer>
  );
}
