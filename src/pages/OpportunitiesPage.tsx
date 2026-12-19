import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchPublishedOpportunities } from '../lib/public-data.ts';
import { OpportunityCard } from '../components/cards/OpportunityCard.tsx';
import { PageHeader } from '../components/sections/PageHeader.tsx';
import { EmptyState } from '../components/sections/EmptyState.tsx';
import { PageContainer, SkeletonCard } from '../components/ui/index.ts';
import type { OpportunityRecord } from '../types/database.ts';

export function OpportunitiesPage() {
  const { locale, t } = useLanguage();
  usePageSeo(t.meta.opportunitiesTitle, t.sections.opportunitiesSub);

  const [items, setItems] = useState<OpportunityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | OpportunityRecord['type']>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    fetchPublishedOpportunities().then((res) => {
      if (!active) return;
      setItems(res.items);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(() => {
    return items.filter((o) => {
      if (filter !== 'all' && o.type !== filter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${o.titleEn} ${o.titleSw} ${o.summaryEn} ${o.summarySw}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filter, search]);

  return (
    <PageContainer maxWidth="6xl" className="space-y-10">
      <PageHeader title={t.nav.opportunities} description={t.sections.opportunitiesSub} />

      <div className="bg-[#F4F7FB] border border-slate-200 rounded-2xl p-5 sm:p-6">
        <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-3xl">
          {locale === 'sw'
            ? 'Tunachapisha wito wa maombi, nafasi za uwezeshaji, ufadhili wa masomo, na fursa za ushirikiano pale tu zinapokuwa zimefunguliwa na kuthibitishwa rasmi. Kila tangazo linaonyesha vigezo muhimu na muda wa mwisho wa kutuma maombi.'
            : 'We publish facilitation calls, vacancies, scholarships, and partnership invitations only when they are formally confirmed and open. Every listing clearly highlights who can apply, what to expect, and the official deadline so you never have to guess.'}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(['all', 'call', 'vacancy', 'scholarship', 'partnership'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilter(type)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg capitalize transition-colors ${
                filter === type
                  ? 'bg-[#102B55] text-white'
                  : 'bg-[#F4F7FB] text-[#64748B] hover:text-[#102B55]'
              }`}
            >
              {type === 'all' ? t.common.allCategories : type}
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
        <div className="space-y-4">
          <SkeletonCard heightClass="h-36" />
          <SkeletonCard heightClass="h-36" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          onReset={() => {
            setFilter('all');
            setSearch('');
          }}
        />
      ) : (
        <div className="space-y-4">
          {visible.map((opp) => (
            <OpportunityCard key={opp.id} opportunity={opp} surface="white" />
          ))}
        </div>
      )}
    </PageContainer>
  );
}
