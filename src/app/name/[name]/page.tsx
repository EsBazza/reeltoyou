'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import NameSearch from '@/components/NameSearch';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import SubtitleFrame from '@/components/SubtitleFrame';
import { Button, buttonStyles } from '@/components/ui/Button';
import type { Entry } from '@/lib/types';

/** Route params arrive URL-encoded; a stray "%" must not crash the page. */
function decodeParam(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default function NamePage() {
  const name = decodeParam(useParams<{ name: string }>().name);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'done' | 'error'>('loading');
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async (after: string | null) => {
    setStatus('loading');
    try {
      const response = await fetch(`/api/entries?name=${encodeURIComponent(name)}${after ? `&cursor=${after}` : ''}`);
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      const data: { entries: Entry[]; nextCursor: string | null } = await response.json();
      setEntries((previous) => (after ? [...previous, ...data.entries] : data.entries));
      setCursor(data.nextCursor);
      setStatus('done');
    } catch (error) {
      console.error('Failed to fetch entries:', error);
      setStatus('error');
    }
  }, [name]);

  useEffect(() => {
    load(null);
  }, [load]);

  // Load the next page when the end of the list comes into view
  useEffect(() => {
    const end = endRef.current;
    if (!end || !cursor || status !== 'done') return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) load(cursor);
    }, { rootMargin: '400px' });
    observer.observe(end);
    return () => observer.disconnect();
  }, [cursor, status, load]);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-[60dvh] w-full max-w-5xl space-y-8 px-5 pt-6">
        <div className="max-w-xl space-y-6">
          <h1 className="font-display text-4xl leading-tight wrap-anywhere">
            Letters for <span className="capitalize">{name}</span>
          </h1>
          <NameSearch key={name} initialName={name} />
        </div>

        {entries.length > 0 && (
          <ul className="grid gap-6 sm:grid-cols-2">
            {entries.map((entry) => (
              <li key={entry.id}>
                <Link href={`/entry/${entry.slug}`} className="block space-y-3 rounded-2xl transition-transform duration-150 active:scale-[0.99]">
                  <SubtitleFrame
                    compact
                    quote={entry.quote_text}
                    character={entry.character_name}
                    movieTitle={entry.movie_title}
                    backdropUrl={entry.backdrop_url}
                    posterUrl={entry.poster_url}
                  />
                  <div className="space-y-1 px-1">
                    {entry.dedication && <p className="line-clamp-2 text-base wrap-anywhere">{entry.dedication}</p>}
                    <p className="text-sm text-muted">
                      {new Date(entry.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {status === 'loading' && (
          <div className="grid gap-6 sm:grid-cols-2" role="status" aria-label="Loading letters">
            <div className="aspect-[4/3] animate-pulse rounded-2xl bg-line" />
            <div className="hidden aspect-[4/3] animate-pulse rounded-2xl bg-line sm:block" />
          </div>
        )}
        {status === 'error' && (
          <div role="alert" className="space-y-4">
            <p className="text-lg">We couldn&apos;t load these letters.</p>
            <Button variant="outline" onClick={() => load(entries.length > 0 ? cursor : null)}>Try again</Button>
          </div>
        )}
        {status === 'done' && entries.length === 0 && (
          <div className="max-w-xl space-y-4 rounded-2xl border border-line bg-paper p-6">
            <p className="text-lg">No letters for this name yet. Try a nickname, or send the first one.</p>
            <Link href="/" className={buttonStyles()}>Send a letter</Link>
          </div>
        )}
        <div ref={endRef} />
      </main>
      <SiteFooter />
    </>
  );
}
