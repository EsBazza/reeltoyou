'use client';

import { useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/cn';
import type { Feeling } from '@/lib/featured';
import type { Quote } from '@/lib/quotes';
import { getTMDBImageUrl, type Movie } from '@/lib/tmdb';

interface FeelingPickerProps {
  feelings: Feeling[];
  onSelect: (movie: Movie, quote: Quote) => void;
}

export default function FeelingPicker({ feelings, onSelect }: FeelingPickerProps) {
  const [chosen, setChosen] = useState<string | null>(null);
  const lines = feelings.find((feeling) => feeling.label === chosen)?.lines;

  return (
    <section aria-labelledby="feelings-heading" className="space-y-4">
      <h2 id="feelings-heading" className="font-display text-2xl">Or start with what you want to say</h2>
      <div className="flex flex-wrap gap-2">
        {feelings.map(({ label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={label === chosen}
            onClick={() => setChosen(label === chosen ? null : label)}
            className={cn(
              'min-h-11 cursor-pointer rounded-full border px-5 text-base font-medium transition-colors duration-150',
              label === chosen ? 'border-foreground bg-foreground text-background' : 'border-line bg-paper hover:border-accent'
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {lines && (
        <ul key={chosen} className="appear grid gap-3 md:grid-cols-2">
          {lines.map(({ movie, quote }) => {
            const poster = getTMDBImageUrl(movie.poster_path, 'w154');
            return (
              <li key={quote.text}>
                <button
                  type="button"
                  onClick={() => onSelect(movie, quote)}
                  className="flex h-full w-full cursor-pointer gap-4 rounded-2xl border border-line bg-paper p-4 text-left transition-[border-color,transform] duration-150 hover:border-accent active:scale-[0.99]"
                >
                  <span className="relative h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-line">
                    {poster && <Image src={poster} alt="" fill sizes="56px" className="object-cover" />}
                  </span>
                  <span className="min-w-0 self-center">
                    <span className="block text-base leading-snug font-medium text-pretty">{quote.text}</span>
                    <span className="mt-1 block text-sm text-muted">{quote.character}, {movie.title}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
