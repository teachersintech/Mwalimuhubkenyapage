import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { EventMedia } from '../EventMedia.tsx';
import type { EventRecord } from '../../types/database.ts';

export function EventCard({ event }: { event: EventRecord }) {
  const { locale, t, localizedPath, pickText } = useLanguage();
  const title = pickText(event.titleEn, event.titleSw);
  const venue = pickText(event.venueEn || '', event.venueSw || '');

  return (
    <Link
      to={localizedPath(`/events/${event.slug}`)}
      className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-[#2563EB]/60 hover:-translate-y-1 transition-all duration-300"
    >
      <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
        <EventMedia
          imageUrl={event.imageUrl}
          videoUrl={event.videoUrl}
          title={title}
          mode="card"
          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-out"
        />
      </div>
      <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <span>{event.category}</span>
            <span aria-hidden="true">·</span>
            <span>{t.common.formatLabels[event.format]}</span>
            {event.featured && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#2563EB] font-semibold">{t.common.featured}</span>
              </>
            )}
          </div>
          <h3 className="font-display text-lg font-bold text-[#102B55] group-hover:text-[#2563EB] transition-colors leading-snug">
            {title}
          </h3>
          <div className="space-y-1 text-xs text-[#64748B] pt-1">
            <p className="flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-[#2563EB] shrink-0" aria-hidden="true" />
              <span>
                {new Date(event.startAt).toLocaleDateString(
                  locale === 'sw' ? 'sw-KE' : 'en-KE',
                  { dateStyle: 'medium' },
                )}
              </span>
            </p>
            {venue && (
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#2563EB] shrink-0" aria-hidden="true" />
                <span className="truncate">{venue}</span>
              </p>
            )}
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB]">
          <span>{t.common.eventDetails}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
