'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Film, Search, Volume2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Clip, ClipKind } from '@/lib/clips';
import { Button } from './ui/Button';
import { Input } from './ui/Input';

interface ClipPickerProps {
  movieTitle: string;
  quote: string;
  selected: Clip | null;
  onSelect: (clip: Clip) => void;
}

type Results = { status: 'loading' | 'error' | 'done'; clips: Clip[] };
const LOADING: Results = { status: 'loading', clips: [] };
/** How much of the line a clip's title must contain before we suggest it */
const STRONG_MATCH = 0.8;
const TABS: { kind: ClipKind; label: string }[] = [
  { kind: 'line', label: 'Says your line' },
  { kind: 'scenes', label: 'Scenes' },
];

async function searchClips(kind: ClipKind, query: string, signal: AbortSignal): Promise<Results> {
  try {
    const response = await fetch(`/api/clips?kind=${kind}&q=${encodeURIComponent(query)}`, { signal });
    if (!response.ok) throw new Error(`Clip search failed: ${response.status}`);
    return { status: 'done', clips: await response.json() };
  } catch (error) {
    if (!signal.aborted) console.error(error);
    return { status: 'error', clips: [] };
  }
}

/** Share of the line's words that the clip's title contains */
function similarity(line: string, title: string): number {
  const words = (text: string) => new Set(text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? []);
  const lineWords = [...words(line)];
  const titleWords = words(title);
  return lineWords.length ? lineWords.filter((word) => titleWords.has(word)).length / lineWords.length : 0;
}

/** Plays only while on screen, and never for people who asked for less motion. */
function LoopingPreview({ clip }: { clip: Clip }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.4 });
    observer.observe(video);
    return () => observer.disconnect();
  }, []);
  // Without a still, start half a second in: many clips open on a black frame
  const src = clip.still ? clip.preview : `${clip.preview}#t=0.5`;
  return (
    <video ref={ref} src={src} poster={clip.still ?? undefined} muted loop playsInline preload="metadata" aria-hidden className="h-full w-full object-cover" />
  );
}

/** Optional: the letter already has a still, so nothing here is chosen for the sender. */
export default function ClipPicker({ movieTitle, quote, selected, onSelect }: ClipPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<ClipKind>('line');
  const [results, setResults] = useState<Record<ClipKind, Results>>({ line: LOADING, scenes: LOADING });
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<Results | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    searchClips('line', quote, controller.signal).then((line) => {
      if (!controller.signal.aborted) setResults((previous) => ({ ...previous, line }));
    });
    return () => controller.abort();
  }, [quote]);

  // Scenes are only looked up by people who want a clip
  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    searchClips('scenes', `${movieTitle} movie`, controller.signal).then((scenes) => {
      if (!controller.signal.aborted) setResults((previous) => ({ ...previous, scenes }));
    });
    return () => controller.abort();
  }, [isOpen, movieTitle]);

  useEffect(() => {
    const searchQuery = query.trim();
    if (!searchQuery) {
      setFound(null);
      return;
    }
    const controller = new AbortController();
    setFound(LOADING);
    const timer = setTimeout(async () => {
      const next = await searchClips(tab, searchQuery, controller.signal);
      if (!controller.signal.aborted) setFound(next);
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, tab]);

  const current = found ?? results[tab];
  const spoken = results.line.clips[0];
  const suggestion = spoken && similarity(quote, spoken.title) >= STRONG_MATCH ? spoken : null;

  if (!isOpen) {
    return (
      <section aria-labelledby="clip-heading" className="space-y-4 rounded-2xl border border-line bg-paper p-5">
        <div className="space-y-1">
          <h2 id="clip-heading" className="text-lg font-semibold">
            {suggestion ? 'We found this line with sound' : 'Use a clip instead'}{' '}
            {!suggestion && <span className="font-normal text-muted">(optional)</span>}
          </h2>
          <p className="text-base text-muted">
            {suggestion ? 'Check that it’s the right scene. Clips come from KLIPY.' : 'Short videos from KLIPY, some with sound.'}
          </p>
        </div>
        {suggestion && (
          <div className="aspect-video w-full max-w-64 overflow-hidden rounded-xl bg-black">
            <LoopingPreview clip={suggestion} />
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          {suggestion && (
            <Button variant="outline" disabled={selected?.id === suggestion.id} onClick={() => onSelect(suggestion)}>
              {selected?.id === suggestion.id ? <Check className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
              {selected?.id === suggestion.id ? 'Using this clip' : 'Use this clip'}
            </Button>
          )}
          <Button variant={suggestion ? 'ghost' : 'outline'} onClick={() => setIsOpen(true)}>
            <Film className="size-5" aria-hidden /> {suggestion ? 'See other clips' : 'Find a clip'}
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="clip-heading" className="space-y-5">
      <h2 id="clip-heading" className="text-lg font-semibold">Use a clip instead</h2>
      <div className="grid grid-cols-2 gap-1 rounded-full border border-line bg-paper p-1">
        {TABS.map(({ kind, label }) => (
          <button
            key={kind}
            type="button"
            aria-pressed={tab === kind}
            onClick={() => setTab(kind)}
            className={cn(
              'flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-3 text-base font-semibold transition-colors duration-150',
              tab === kind ? 'bg-foreground text-background' : 'text-muted hover:text-foreground'
            )}
          >
            {kind === 'line' && <Volume2 className="size-4" aria-hidden />}
            {label}
          </button>
        ))}
      </div>
      <p className="text-base text-muted">
        {tab === 'line' ? 'Clips with sound that match your words. They may be from other movies.' : 'Silent moments that match the movie.'}
      </p>

      <div className="relative">
        <label htmlFor="clip-search" className="sr-only">Search KLIPY</label>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <Input id="clip-search" type="search" autoComplete="off" placeholder="Search KLIPY" className="pl-12" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>

      <div aria-busy={current.status === 'loading'}>
        <p role="status" className="text-base text-muted">
          {current.status === 'error' && "Clips aren't loading right now. You can still send your letter with a still."}
          {current.status === 'done' && current.clips.length === 0 && 'Nothing found. Try fewer words, or the other tab.'}
        </p>
        {current.status === 'loading' && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="aspect-video animate-pulse rounded-xl bg-line" />
            ))}
          </div>
        )}
        {current.clips.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {current.clips.map((clip) => {
              const isSelected = selected?.id === clip.id;
              return (
                <li key={clip.id}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={clip.title || 'Untitled clip'}
                    onClick={() => onSelect(clip)}
                    className={cn(
                      'relative block aspect-video w-full cursor-pointer overflow-hidden rounded-xl bg-black transition-transform duration-150 active:scale-[0.97]',
                      isSelected && 'ring-4 ring-fill ring-offset-2 ring-offset-background'
                    )}
                  >
                    <LoopingPreview clip={clip} />
                    {isSelected && (
                      <span className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-fill text-white">
                        <Check className="size-4" aria-hidden />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
