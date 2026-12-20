import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchPublishedProgrammes } from '../lib/public-data.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { ProgrammeCard } from '../components/cards/ProgrammeCard.tsx';
import { EditorialPageBanner } from '../components/sections/EditorialPageBanner.tsx';
import { EmptyState } from '../components/sections/EmptyState.tsx';
import { PageContainer, SkeletonCard } from '../components/ui/index.ts';
import type { ProgrammeRecord } from '../types/database.ts';

type ProgrammeFilter = 'all' | ProgrammeRecord['category'];

export function OurWorkPage() {
  const { locale, t } = useLanguage();
  usePageSeo(t.meta.ourWorkTitle, t.sections.programmesSub);

  const [programmes, setProgrammes] = useState<ProgrammeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ProgrammeFilter>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    fetchPublishedProgrammes().then((res) => {
      if (!active) return;
      setProgrammes(res.items);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const categories: { id: ProgrammeFilter; labelEn: string; labelSw: string }[] = [
    { id: 'all', labelEn: 'All Initiatives', labelSw: 'Miradi Yote' },
    { id: 'teacher-development', labelEn: 'Teacher Development', labelSw: 'Maendeleo ya Walimu' },
    { id: 'digital-education', labelEn: 'Digital Education', labelSw: 'Elimu ya Kidijitali' },
    { id: 'innovation', labelEn: 'Innovation Projects', labelSw: 'Miradi ya Ubunifu' },
    { id: 'collaboration', labelEn: 'Collaborations', labelSw: 'Ushirikiano' },
  ];

  const visible = useMemo(() => {
    return programmes.filter((p) => {
      if (filter !== 'all' && p.category !== filter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${p.titleEn} ${p.titleSw} ${p.summaryEn} ${p.summarySw}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [programmes, filter, search]);

  return (
    <div className="bg-[#F4F7FB]">
      <EditorialPageBanner
        eyebrow={locale === 'sw' ? 'Miradi na Programu' : 'Programmes & Initiatives'}
        title={t.nav.ourWork}
        description={t.sections.programmesSub}
        imageSrc={GENERATED_MEDIA.teacherDev}
      />

      <PageContainer maxWidth="7xl" className="space-y-10">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-3xl">
          {locale === 'sw'
            ? 'Badala ya kutekeleza miradi iliyotengwa, kazi yetu inaunganisha maeneo manne yanayotegemeana: kuwajengea walimu ujuzi wa vitendo wa kidijitali na AI, kuimarisha usimamizi wa shule kupitia Mwalimu Hub, kukuza ubunifu wa pamoja kati ya walimu na wanafunzi, na kujenga ushirikiano wa kweli na wadau wa elimu.'
            : 'Rather than running isolated projects, our work connects four reinforcing pillars: building practical digital and AI confidence among teachers, strengthening everyday school administration through Mwalimu Hub, encouraging teacher–learner innovation, and collaborating carefully with committed education partners.'}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilter(cat.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                filter === cat.id
                  ? 'bg-[#102B55] text-white'
                  : 'bg-[#F4F7FB] text-[#64748B] hover:text-[#102B55]'
              }`}
            >
              {locale === 'sw' ? cat.labelSw : cat.labelEn}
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <SkeletonCard heightClass="h-80" />
          <SkeletonCard heightClass="h-80" />
          <SkeletonCard heightClass="h-80" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          onReset={() => {
            setFilter('all');
            setSearch('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visible.map((prog) => (
            <ProgrammeCard key={prog.id} programme={prog} surface="white" />
          ))}
        </div>
      )}
      </PageContainer>
    </div>
  );
}
