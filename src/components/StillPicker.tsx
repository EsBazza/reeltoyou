'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import { getTMDBImageUrl } from '@/lib/tmdb';
import { Button } from './ui/Button';

const PAGE = 6;

interface StillPickerProps {
  tmdbId: number;
  movieTitle: string;
  /** The still on show, or null while a clip is shown instead */
  selected: string | null;
  onSelect: (path: string) => void;
}

export default function StillPicker({ tmdbId, movieTitle, selected, onSelect }: StillPickerProps) {
  const [stills, setStills] = useState<string[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/stills?tmdb_id=${tmdbId}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`Stills failed: ${response.status}`))))
      .then(setStills)
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setHasFailed(true);
      });
    return () => controller.abort();
  }, [tmdbId]);

  if (hasFailed) return <p role="status" className="text-base text-muted">More stills aren&apos;t loading right now. You can carry on with this one.</p>;
  if (stills?.length === 0) return <p className="text-base text-muted">There are no stills for this movie, so your letter shows its poster.</p>;
  if (stills?.length === 1) return null;

  return (
    <section aria-labelledby="stills-heading" aria-busy={!stills} className="space-y-4">
      <h2 id="stills-heading" className="text-lg font-semibold">Choose a still</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {!stills &&
          Array.from({ length: PAGE }, (_, index) => <li key={index} className="aspect-video animate-pulse rounded-xl bg-line" />)}
        {stills?.slice(0, shown).map((path, index) => {
          const isSelected = path === selected;
          return (
            <li key={path}>
              <button
                type="button"
                aria-pressed={isSelected}
                aria-label={`Still ${index + 1} from ${movieTitle}`}
                onClick={() => onSelect(path)}
                className={cn(
                  'relative block aspect-video w-full cursor-pointer overflow-hidden rounded-xl bg-line transition-transform duration-150 active:scale-[0.97]',
                  isSelected && 'ring-4 ring-fill ring-offset-2 ring-offset-background'
                )}
              >
                <Image src={getTMDBImageUrl(path, 'w342')!} alt="" fill sizes="(max-width: 640px) 50vw, 210px" className="object-cover" />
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
      {stills && stills.length > shown && (
        <Button variant="outline" className="w-full" onClick={() => setShown(shown + PAGE)}>Show more stills</Button>
      )}
    </section>
  );
}
