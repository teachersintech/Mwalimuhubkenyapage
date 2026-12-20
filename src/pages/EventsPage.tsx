import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, List, Search } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchPublishedEvents } from '../lib/public-data.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { EventCard } from '../components/cards/EventCard.tsx';
import { EditorialPageBanner } from '../components/sections/EditorialPageBanner.tsx';
import { VideoFeatureCard } from '../components/VideoFeatureCard.tsx';
import { EmptyState } from '../components/sections/EmptyState.tsx';
import { PageContainer, SkeletonCard } from '../components/ui/index.ts';
import type { EventRecord } from '../types/database.ts';

export function EventsPage() {
  const { locale, t, localizedPath, pickText } = useLanguage();
  usePageSeo(t.meta.eventsTitle, t.sections.eventsSub);

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeScope, setTimeScope] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const [formatFilter, setFormatFilter] = useState<'all' | 'physical' | 'virtual' | 'hybrid'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [queryText, setQueryText] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'calendar'>('grid');

  useEffect(() => {
    let active = true;
    fetchPublishedEvents().then((res) => {
      if (!active) return;
      setEvents(res.items);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const categoryOptions = useMemo(() => {
    return Array.from(new Set(events.map((e) => e.category)));
  }, [events]);

  const filtered = useMemo(() => {
    const now = Date.now() - 86400000;
    return events.filter((evt) => {
      const startMs = new Date(evt.startAt).getTime();
      if (timeScope === 'upcoming' && startMs < now) return false;
      if (timeScope === 'past' && startMs >= now) return false;
      if (formatFilter !== 'all' && evt.format !== formatFilter) return false;
      if (categoryFilter !== 'all' && evt.category !== categoryFilter) return false;
      if (queryText.trim()) {
        const q = queryText.trim().toLowerCase();
        const hay = `${evt.titleEn} ${evt.titleSw} ${evt.category} ${evt.venueEn || ''} ${evt.venueSw || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, timeScope, formatFilter, categoryFilter, queryText]);

  const groupedByMonth = useMemo(() => {
    const map = new Map<string, EventRecord[]>();
    const sorted = [...filtered].sort(
      (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime(),
    );
    for (const evt of sorted) {
      const monthLabel = new Date(evt.startAt).toLocaleDateString(
        locale === 'sw' ? 'sw-KE' : 'en-KE',
        { month: 'long', year: 'numeric' },
      );
      const bucket = map.get(monthLabel) ?? [];
      bucket.push(evt);
      map.set(monthLabel, bucket);
    }
    return Array.from(map.entries());
  }, [filtered, locale]);

  const resetFilters = () => {
    setTimeScope('all');
    setFormatFilter('all');
    setCategoryFilter('all');
    setQueryText('');
  };

  const featuredVideoEvent = useMemo(
    () => events.find((e) => Boolean(e.videoUrl?.trim())),
    [events],
  );

  return (
    <div className="bg-[#F4F7FB]">
      <EditorialPageBanner
        eyebrow={locale === 'sw' ? 'Makongamano na Warsha' : 'Workshops & Convenings'}
        title={t.nav.events}
        description={t.sections.eventsSub}
        imageSrc={GENERATED_MEDIA.summitNairobi}
      >
        <Link
          to={localizedPath('/contact')}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold rounded-lg transition-colors min-h-[44px]"
        >
          <span>{locale === 'sw' ? 'Uliza kuhusu ushiriki wa shule' : 'Ask about school group attendance'}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </EditorialPageBanner>

      <PageContainer maxWidth="7xl" className="space-y-8">
      {featuredVideoEvent && featuredVideoEvent.videoUrl && (
        <VideoFeatureCard
          posterSrc={featuredVideoEvent.imageUrl || GENERATED_MEDIA.summitNairobi}
          posterAlt={pickText(featuredVideoEvent.titleEn, featuredVideoEvent.titleSw)}
          title={pickText(featuredVideoEvent.titleEn, featuredVideoEvent.titleSw)}
          caption={pickText(featuredVideoEvent.descriptionEn, featuredVideoEvent.descriptionSw)}
          videoUrl={featuredVideoEvent.videoUrl}
        />
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-3xl">
          {locale === 'sw'
            ? 'Kila tukio linaeleza wazi ikiwa ni la ana kwa ana, mtandaoni, au mseto, pamoja na tarehe, mahali, na mwongozo wa usajili. Baada ya kuhifadhi tiketi kupitia akaunti yako, unapata uthibitisho wa kidijitali na msimbo wa QR kwa ajili ya kuingia kwa urahisi.'
            : 'Every listing clearly shows whether a session is in-person, virtual, or hybrid, along with its schedule, venue, and registration details. When you book through your member account, your ticket is saved with a QR pass for smooth check-in on the day.'}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['upcoming', 'past', 'all'] as const).map((scope) => (
            <button
              key={scope}
              type="button"
              onClick={() => setTimeScope(scope)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                timeScope === scope
                  ? 'bg-[#102B55] text-white'
                  : 'bg-[#F4F7FB] text-[#64748B] hover:text-[#102B55]'
              }`}
            >
              {scope === 'upcoming'
                ? t.common.upcoming
                : scope === 'past'
                  ? t.common.past
                  : t.common.allCategories}
            </button>
          ))}

          <select
            aria-label={locale === 'sw' ? 'Chuja kwa kategoria' : 'Filter by category'}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-[#F4F7FB] border border-slate-200 rounded-lg text-[#102B55]"
          >
            <option value="all">{t.common.allCategories}</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label={locale === 'sw' ? 'Chuja kwa muundo' : 'Filter by event format'}
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value as typeof formatFilter)}
            className="px-3 py-2 text-xs font-semibold bg-[#F4F7FB] border border-slate-200 rounded-lg text-[#102B55]"
          >
            <option value="all">{locale === 'sw' ? 'Miundo Yote' : 'All Formats'}</option>
            <option value="physical">{t.common.formatLabels.physical}</option>
            <option value="virtual">{t.common.formatLabels.virtual}</option>
            <option value="hybrid">{t.common.formatLabels.hybrid}</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={t.common.searchPlaceholder}
              aria-label={t.common.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F4F7FB] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="inline-flex p-1 bg-[#F4F7FB] border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md ${
                viewMode === 'grid' ? 'bg-white text-[#102B55] shadow-sm' : 'text-[#64748B]'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{locale === 'sw' ? 'Orodha' : 'Grid'}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md ${
                viewMode === 'calendar' ? 'bg-white text-[#102B55] shadow-sm' : 'text-[#64748B]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{locale === 'sw' ? 'Kalenda' : 'Calendar'}</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <SkeletonCard heightClass="h-80" />
          <SkeletonCard heightClass="h-80" />
          <SkeletonCard heightClass="h-80" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState onReset={resetFilters} />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((evt) => (
            <EventCard key={evt.id} event={evt} />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {groupedByMonth.map(([monthLabel, monthEvents]) => (
            <section key={monthLabel} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#102B55] border-b border-slate-200 pb-3">
                {monthLabel}
              </h2>
              <div className="divide-y divide-slate-200">
                {monthEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-14 shrink-0 text-center bg-[#F4F7FB] border border-slate-200 rounded-lg py-2">
                        <p className="text-xs font-semibold text-[#2563EB] uppercase">
                          {new Date(evt.startAt).toLocaleDateString(
                            locale === 'sw' ? 'sw-KE' : 'en-KE',
                            { weekday: 'short' },
                          )}
                        </p>
                        <p className="text-lg font-bold text-[#102B55] tabular-nums">
                          {new Date(evt.startAt).getDate()}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <div className="text-xs text-[#64748B]">
                          {evt.category} · {t.common.formatLabels[evt.format]}
                        </div>
                        <h3 className="font-display text-base font-bold text-[#102B55]">
                          {pickText(evt.titleEn, evt.titleSw)}
                        </h3>
                        <p className="text-xs text-[#64748B]">
                          {pickText(evt.venueEn || '', evt.venueSw || '')}
                        </p>
                      </div>
                    </div>
                    <Link
                      to={localizedPath(`/events/${evt.slug}`)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 self-start sm:self-center"
                    >
                      <span>{t.common.eventDetails}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      </PageContainer>
    </div>
  );
}
