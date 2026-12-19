'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Search } from 'lucide-react';
import { getTMDBImageUrl, type Movie } from '@/lib/tmdb';
import { Input } from './ui/Input';

interface MoviePickerProps {
  featured: Movie[];
  onSelect: (movie: Movie) => void;
  /** Shown under the search box until someone searches */
  children?: React.ReactNode;
}

const GRID = 'grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-6';

export default function MoviePicker({ featured, onSelect, children }: MoviePickerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Movie[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');

  // Wait for a pause in typing, and drop answers to older searches
  useEffect(() => {
    const searchQuery = query.trim();
    if (!searchQuery) {
      setResults([]);
      setStatus('idle');
      return;
    }

    const controller = new AbortController();
    setStatus('loading');
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Search failed');
        setResults(await response.json());
        setStatus('done');
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('Search error:', error);
        setStatus('error');
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const isSearching = status !== 'idle';
  const movies = isSearching ? results : featured;

  return (
    <section aria-label="Choose a movie" className="space-y-10">
      <div className="max-w-xl space-y-2">
        <label htmlFor="movie-search" className="block text-base font-semibold">Which movie says it best?</label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" aria-hidden />
          <Input
            id="movie-search"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="Search any movie"
            className="pl-12"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>

      {!isSearching && children}

      <div aria-busy={status === 'loading'} className="min-h-40">
        <p role="status" className="text-base text-muted">
          {status === 'error' && "Movie search isn't working right now. Try again in a moment."}
          {status === 'done' && results.length === 0 && 'No movies found. Check the spelling, or try the original title.'}
        </p>
        {status === 'loading' && results.length === 0 && (
          <div className={GRID}>
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="aspect-[2/3] animate-pulse rounded-xl bg-line" />
            ))}
          </div>
        )}
        {status !== 'error' && movies.length > 0 && (
          <>
            {!isSearching && <h2 className="mb-4 font-display text-2xl">Good places to start</h2>}
            <ul className={GRID}>
              {movies.map((movie) => {
                const poster = getTMDBImageUrl(movie.poster_path, 'w342');
                return (
                  <li key={movie.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(movie)}
                      className="group block w-full cursor-pointer space-y-2 rounded-xl text-left transition-transform duration-150 active:scale-[0.97]"
                    >
                      <span className="relative block aspect-[2/3] overflow-hidden rounded-xl bg-line">
                        {poster && <Image src={poster} alt="" fill sizes="(max-width: 640px) 33vw, 160px" className="object-cover" />}
                      </span>
                      <span className="block text-sm leading-snug font-medium group-hover:text-accent">
                        {movie.title}
                        {movie.release_date && <span className="block font-normal text-muted">{movie.release_date.slice(0, 4)}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
