import { useState } from 'react';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { SafeImage } from './SafeImage.tsx';

function getEmbedUrl(rawUrl: string): { type: 'iframe' | 'video'; src: string } | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '');

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id = url.searchParams.get('v');
      if (id) {
        return {
          type: 'iframe',
          src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`,
        };
      }
      if (url.pathname.startsWith('/embed/')) {
        return { type: 'iframe', src: `${trimmed}${trimmed.includes('?') ? '&' : '?'}autoplay=1` };
      }
      if (url.pathname.startsWith('/shorts/')) {
        const shortId = url.pathname.split('/')[2];
        if (shortId) {
          return {
            type: 'iframe',
            src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(shortId)}?autoplay=1&rel=0`,
          };
        }
      }
    }

    if (host === 'youtu.be') {
      const id = url.pathname.slice(1);
      if (id) {
        return {
          type: 'iframe',
          src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`,
        };
      }
    }

    if (host === 'vimeo.com') {
      const id = url.pathname.replace(/\//g, '');
      if (/^\d+$/.test(id)) {
        return { type: 'iframe', src: `https://player.vimeo.com/video/${id}?autoplay=1` };
      }
    }

    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url.pathname)) {
      return { type: 'video', src: trimmed };
    }
  } catch {
    return null;
  }

  return null;
}

interface VideoFeatureCardProps {
  posterSrc: string;
  posterAlt: string;
  title: string;
  caption?: string;
  videoUrl?: string;
  aspectClass?: string;
}

/**
 * Low-bandwidth poster-first video card.
 * Never downloads video bytes or third-party iframe scripts until the user clicks Play.
 */
export function VideoFeatureCard({
  posterSrc,
  posterAlt,
  title,
  caption,
  videoUrl,
  aspectClass = 'aspect-[16/9]',
}: VideoFeatureCardProps) {
  const [playing, setPlaying] = useState(false);
  const parsed = videoUrl ? getEmbedUrl(videoUrl) : null;

  if (playing && parsed) {
    return (
      <div className={`relative w-full ${aspectClass} rounded-2xl overflow-hidden bg-[#07152B]`}>
        {parsed.type === 'iframe' ? (
          <iframe
            src={parsed.src}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
          <video
            src={parsed.src}
            poster={posterSrc}
            controls
            autoPlay
            preload="metadata"
            playsInline
            className="w-full h-full object-cover"
          />
        )}
      </div>
    );
  }

  return (
    <figure className="space-y-3">
      <div className={`relative w-full ${aspectClass} rounded-2xl overflow-hidden bg-[#07152B]`}>
        <SafeImage
          src={posterSrc}
          alt={posterAlt}
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07152B]/80 via-[#07152B]/18 to-transparent" />

        {parsed && (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play video: ${title}`}
            className="absolute inset-0 flex items-center justify-center group cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            <span className="w-16 h-16 rounded-full bg-white/95 text-[#07152B] flex items-center justify-center shadow-lg transition-transform duration-150 group-hover:scale-105">
              <Play className="w-6 h-6 ml-0.5 fill-current" aria-hidden="true" />
            </span>
          </button>
        )}

        <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 pointer-events-none">
          <p className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
            {title}
          </p>
          {caption && (
            <p className="text-xs sm:text-sm text-slate-200/95 mt-1 max-w-2xl leading-relaxed">
              {caption}
            </p>
          )}
        </div>
      </div>
    </figure>
  );
}

export interface StoryFrame {
  id: string;
  src: string;
  alt: string;
  chapter: string;
  title: string;
  caption: string;
}

/**
 * Lightweight, zero-video-data photo story reel allowing visitors on slow connections
 * to step through realistic documentary scenes without downloading heavy video files.
 */
export function PhotoStoryReel({
  frames,
  locale = 'en',
  eyebrow,
  heading,
}: {
  frames: StoryFrame[];
  locale?: 'en' | 'sw';
  eyebrow?: string;
  heading?: string;
}) {
  const [index, setIndex] = useState(0);
  const current = frames[index];
  const isSw = locale === 'sw';

  if (!current) return null;

  const prev = () => setIndex((i) => (i - 1 + frames.length) % frames.length);
  const next = () => setIndex((i) => (i + 1) % frames.length);

  return (
    <div className="space-y-4">
      {(eyebrow || heading) && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            {eyebrow && (
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {eyebrow}
              </p>
            )}
            {heading && (
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#102B55] tracking-tight">
                {heading}
              </h3>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={prev}
              aria-label={isSw ? 'Picha iliyotangulia' : 'Previous scene'}
              className="w-10 h-10 rounded-full border border-slate-300 bg-white text-[#102B55] hover:bg-slate-50 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="text-xs font-mono tabular-nums text-[#52627A] min-w-[3.2rem] text-center">
              {String(index + 1).padStart(2, '0')} / {String(frames.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={next}
              aria-label={isSw ? 'Picha inayofuata' : 'Next scene'}
              className="w-10 h-10 rounded-full border border-slate-300 bg-white text-[#102B55] hover:bg-slate-50 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-[#07152B]">
        <SafeImage
          key={current.id}
          src={current.src}
          alt={current.alt}
          className="w-full h-full object-cover object-center transition-opacity duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07152B]/85 via-[#07152B]/18 to-transparent" />
        <div className="absolute bottom-0 inset-x-0 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-amber-300">
              {current.chapter}
            </p>
            <h4 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
              {current.title}
            </h4>
            <p className="text-xs sm:text-sm text-slate-200/95 leading-relaxed">
              {current.caption}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0" role="tablist">
            {frames.map((frame, i) => (
              <button
                key={frame.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={frame.title}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  i === index ? 'w-7 bg-amber-300' : 'w-2.5 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Compact thumbnail selector strip — lazy loaded */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {frames.map((frame, i) => {
          const active = i === index;
          return (
            <button
              key={frame.id}
              type="button"
              onClick={() => setIndex(i)}
              className={`group text-left rounded-xl overflow-hidden transition-colors cursor-pointer ${
                active ? 'ring-2 ring-[#2563EB] bg-white' : 'opacity-75 hover:opacity-100'
              }`}
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-slate-200">
                <SafeImage
                  src={frame.src}
                  alt={frame.alt}
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <p className="px-2.5 py-2 text-xs font-semibold text-[#102B55] truncate">
                {frame.title}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
