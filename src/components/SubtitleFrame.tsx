'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/lib/cn';

interface SubtitleFrameProps {
  quote: string;
  character?: string | null;
  movieTitle: string;
  clipUrl?: string | null;
  backdropUrl?: string | null;
  posterUrl?: string | null;
  hasSound?: boolean;
  /** Start with sound on; only works right after a tap */
  startWithSound?: boolean;
  priority?: boolean;
  compact?: boolean;
  /** Let the subtitle arrive after the picture, for opening a letter */
  reveal?: boolean;
  className?: string;
}

/**
 * The heart of the app: a movie frame with the line as its subtitle. The subtitle
 * sits on the black bar below the picture, so it is readable at any length.
 */
export default function SubtitleFrame({
  quote, character, movieTitle, clipUrl, backdropUrl, posterUrl, hasSound, startWithSound, priority, compact, reveal, className,
}: SubtitleFrameProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(!startWithSound);
  const [failedClip, setFailedClip] = useState<string | null>(null);
  const still = backdropUrl ?? posterUrl;
  const showClip = Boolean(clipUrl) && failedClip !== clipUrl;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = isMuted;
    // With reduced motion the clip waits for a tap, unless sound was asked for
    if (isMuted && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    video.play().catch((error: DOMException) => {
      if (error.name !== 'NotAllowedError') return;
      // Sound was blocked: play silently rather than not at all
      video.muted = true;
      setIsMuted(true);
      video.play().catch(() => {});
    });
  }, [isMuted, clipUrl]);

  return (
    <figure className={cn('overflow-hidden rounded-2xl bg-black', className)}>
      <div className="relative aspect-video w-full">
        {showClip ? (
          <>
            <video
              key={clipUrl}
              ref={videoRef}
              src={clipUrl!}
              muted={isMuted}
              loop
              playsInline
              onError={() => setFailedClip(clipUrl!)}
              className="h-full w-full object-contain"
            />
            <button
              type="button"
              aria-label="Play or pause the scene"
              onClick={() => {
                const video = videoRef.current;
                if (video?.paused) video.play().catch(() => {});
                else video?.pause();
              }}
              className="absolute inset-0 cursor-pointer -outline-offset-4"
            />
          </>
        ) : still ? (
          <Image
            src={still}
            alt={`Still from ${movieTitle}`}
            fill
            priority={priority}
            sizes="(max-width: 672px) 100vw, 672px"
            className={backdropUrl ? 'object-cover' : 'object-contain'}
          />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center font-display text-2xl text-white/80">{movieTitle}</div>
        )}

        {showClip && hasSound && (
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            className="absolute right-3 bottom-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-black/75 px-4 text-sm font-semibold text-white hover:bg-black"
          >
            {isMuted ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
            {isMuted ? 'Turn sound on' : 'Mute'}
          </button>
        )}
        {showClip && <span className="pointer-events-none absolute top-3 left-3 rounded bg-black/75 px-2 py-1 text-xs text-white">via KLIPY</span>}
      </div>

      <figcaption className={cn('px-5 text-center wrap-anywhere', reveal && 'subtitle-in', compact ? 'pt-3 pb-4' : 'pt-4 pb-6 sm:px-10')}>
        <blockquote className={cn('font-medium text-pretty text-subtitle', compact ? 'line-clamp-3 text-base leading-snug' : 'text-lg leading-snug sm:text-xl')}>
          {quote}
        </blockquote>
        <p className="mt-2 text-sm text-white/75">
          {character ? `${character}, ` : ''}
          <cite className="not-italic">{movieTitle}</cite>
        </p>
      </figcaption>
    </figure>
  );
}
