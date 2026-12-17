import { Video } from 'lucide-react';
import { SafeImage } from './SafeImage.tsx';

export type ParsedEventVideo =
  | { kind: 'youtube'; src: string }
  | { kind: 'vimeo'; src: string }
  | { kind: 'video'; src: string };

export function parseVideoEmbedUrl(rawUrl: string | null | undefined): ParsedEventVideo | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Reject unsafe schemes immediately
  if (!trimmed.startsWith('/')) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return null;
      }

      const host = parsed.hostname.toLowerCase();

      // Strictly allowlisted YouTube hosts -> privacy-enhanced nocookie embed
      if (
        host === 'youtube.com' ||
        host === 'www.youtube.com' ||
        host === 'm.youtube.com' ||
        host === 'youtu.be'
      ) {
        let videoId = '';
        if (host === 'youtu.be') {
          videoId = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
        } else if (parsed.pathname.startsWith('/watch')) {
          videoId = parsed.searchParams.get('v') ?? '';
        } else if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/')) {
          videoId = parsed.pathname.split('/')[2] ?? '';
        }
        if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
          return {
            kind: 'youtube',
            src: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
          };
        }
        return null;
      }

      // Strictly allowlisted Vimeo hosts -> player.vimeo.com embed
      if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
        const segments = parsed.pathname.split('/').filter(Boolean);
        const numericId = [...segments].reverse().find((seg) => /^\d{5,15}$/.test(seg));
        if (numericId) {
          return {
            kind: 'vimeo',
            src: `https://player.vimeo.com/video/${numericId}`,
          };
        }
        return null;
      }

      return { kind: 'video', src: parsed.toString() };
    } catch {
      return null;
    }
  }

  return { kind: 'video', src: trimmed };
}

interface EventMediaProps {
  imageUrl?: string;
  videoUrl?: string;
  title: string;
  mode?: 'card' | 'detail';
  className?: string;
}

export function EventMedia({
  imageUrl,
  videoUrl,
  title,
  mode = 'card',
  className = 'w-full h-full object-cover',
}: EventMediaProps) {
  const parsedVideo = parseVideoEmbedUrl(videoUrl);

  if (parsedVideo) {
    if (mode === 'card') {
      if (parsedVideo.kind === 'video') {
        return (
          <div className="relative w-full h-full bg-[#0A1B36]">
            <video
              src={parsedVideo.src}
              poster={imageUrl || undefined}
              muted
              playsInline
              preload="metadata"
              aria-label={title}
              className={className}
            />
            <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-md bg-[#0A1B36]/85 px-2.5 py-1 text-[11px] font-semibold text-white">
              <Video className="w-3 h-3" aria-hidden="true" />
              <span>Video</span>
            </span>
          </div>
        );
      }

      return (
        <div className="relative w-full h-full bg-[#0A1B36]">
          <SafeImage src={imageUrl} alt={title} className={className} />
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-md bg-[#0A1B36]/85 px-2.5 py-1 text-[11px] font-semibold text-white">
            <Video className="w-3 h-3" aria-hidden="true" />
            <span>Video</span>
          </span>
        </div>
      );
    }

    if (parsedVideo.kind === 'youtube' || parsedVideo.kind === 'vimeo') {
      return (
        <iframe
          src={parsedVideo.src}
          title={title}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="w-full h-full border-0 bg-[#0A1B36]"
        />
      );
    }

    return (
      <video
        src={parsedVideo.src}
        poster={imageUrl || undefined}
        controls
        playsInline
        preload="metadata"
        aria-label={title}
        className="w-full h-full object-cover bg-[#0A1B36]"
      />
    );
  }

  return <SafeImage src={imageUrl} alt={title} className={className} />;
}
