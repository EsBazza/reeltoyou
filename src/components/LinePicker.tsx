'use client';

import { useEffect, useState } from 'react';
import { PenLine } from 'lucide-react';
import type { MovieQuotes, Quote } from '@/lib/quotes';
import { Button } from './ui/Button';
import { Input, fieldStyles } from './ui/Input';

const PAGE = 8;

interface LinePickerProps {
  tmdbId: number;
  movieTitle: string;
  onSelect: (quote: Quote) => void;
}

export default function LinePicker({ tmdbId, movieTitle, onSelect }: LinePickerProps) {
  const [data, setData] = useState<MovieQuotes | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [isWriting, setIsWriting] = useState(false);
  const [ownLine, setOwnLine] = useState('');
  const [ownCharacter, setOwnCharacter] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/quotes?tmdb_id=${tmdbId}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`Quotes failed: ${response.status}`))))
      .then(setData)
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setData({ quotes: [], source: null, isPartial: true });
      });
    return () => controller.abort();
  }, [tmdbId, attempt]);

  if (!data) {
    return (
      <div className="space-y-3">
        <p role="status" className="text-base text-muted">Finding lines from {movieTitle}…</p>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-20 animate-pulse rounded-2xl bg-line" />
        ))}
      </div>
    );
  }

  const words = filter.trim().toLowerCase();
  const matches = data.quotes.filter((quote) => `${quote.text} ${quote.character}`.toLowerCase().includes(words));
  const showWriter = isWriting || data.quotes.length === 0;

  return (
    <div className="space-y-6">
      {data.isPartial && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper p-5">
          <p className="text-base">We couldn&apos;t load {data.quotes.length > 0 ? 'every line' : 'the lines'} just now.</p>
          <Button
            variant="outline"
            onClick={() => {
              setData(null);
              setAttempt(attempt + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}
      {showWriter ? (
        <form
          className="space-y-4 rounded-2xl border border-line bg-paper p-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (ownLine.trim()) onSelect({ text: ownLine.trim(), character: ownCharacter.trim() });
          }}
        >
          {data.quotes.length === 0 && (
            <p className="text-base">
              {data.isPartial ? 'Or type the one you remember.' : "We don't have lines for this one yet. Type the one you remember."}
            </p>
          )}
          <div className="space-y-2">
            <label htmlFor="own-line" className="block text-base font-semibold">The line</label>
            <textarea
              id="own-line"
              autoFocus
              rows={3}
              maxLength={200}
              value={ownLine}
              onChange={(event) => setOwnLine(event.target.value)}
              aria-describedby="own-line-count"
              className={`${fieldStyles} resize-none`}
            />
            <p id="own-line-count" className="text-right text-sm text-muted">{ownLine.length} of 200</p>
          </div>
          <div className="space-y-2">
            <label htmlFor="own-character" className="block text-base font-semibold">
              Who says it? <span className="font-normal text-muted">(optional)</span>
            </label>
            <Input id="own-character" maxLength={50} value={ownCharacter} onChange={(event) => setOwnCharacter(event.target.value)} />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={!ownLine.trim()}>Use this line</Button>
            {data.quotes.length > 0 && <Button variant="ghost" onClick={() => setIsWriting(false)}>Cancel</Button>}
          </div>
        </form>
      ) : (
        <Button variant="outline" onClick={() => setIsWriting(true)}>
          <PenLine className="size-5" aria-hidden /> Write your own line
        </Button>
      )}

      {data.quotes.length > PAGE && (
        <div className="space-y-2">
          <label htmlFor="line-filter" className="block text-base font-semibold">Look for a word or character</label>
          <Input
            id="line-filter"
            type="search"
            autoComplete="off"
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value);
              setShown(PAGE);
            }}
          />
        </div>
      )}

      {matches.length > 0 && (
        <ul className="space-y-3">
          {matches.slice(0, shown).map((quote) => (
            <li key={quote.text}>
              <button
                type="button"
                onClick={() => onSelect(quote)}
                className="w-full cursor-pointer rounded-2xl border border-line bg-paper p-5 text-left transition-[border-color,transform] duration-150 hover:border-accent active:scale-[0.99]"
              >
                <span className="block text-lg leading-snug font-medium text-pretty wrap-anywhere">{quote.text}</span>
                {quote.character && <span className="mt-2 block text-sm text-muted">{quote.character}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {words && matches.length === 0 && <p className="text-base text-muted">No lines with “{filter.trim()}”. You can write it yourself above.</p>}
      {matches.length > shown && (
        <Button variant="outline" className="w-full" onClick={() => setShown(shown + PAGE)}>Show more lines</Button>
      )}
      {data.source && (
        <p className="text-sm text-muted">
          Some lines come from{' '}
          <a href={data.source.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
            “{data.source.title}” on Wikiquote
          </a>{' '}
          and may not be word for word.
        </p>
      )}
    </div>
  );
}
