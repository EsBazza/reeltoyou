'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { Clip } from '@/lib/clips';
import type { Featured } from '@/lib/featured';
import type { Quote } from '@/lib/quotes';
import { getTMDBImageUrl, type Movie } from '@/lib/tmdb';
import ClipPicker from './ClipPicker';
import DeleteLinkCard from './DeleteLinkCard';
import FeelingPicker from './FeelingPicker';
import LinePicker from './LinePicker';
import MoviePicker from './MoviePicker';
import NoteForm, { type Note } from './NoteForm';
import ShareButton from './ShareButton';
import SiteFooter from './SiteFooter';
import SiteHeader from './SiteHeader';
import StillPicker from './StillPicker';
import SubtitleFrame from './SubtitleFrame';
import StoryButton from './StoryButton';
import { Button, buttonStyles } from './ui/Button';

const STEPS = ['movie', 'line', 'scene', 'note'] as const;
type Step = (typeof STEPS)[number] | 'sent';
const HEADINGS = { line: 'Choose a line', scene: 'Choose a scene', note: 'Address your letter' };
const EMPTY_NOTE: Note = { recipientName: '', dedication: '' };

export default function SendFlow({ featured }: { featured: Featured }) {
  const [step, setStep] = useState<Step>('movie');
  const [movie, setMovie] = useState<Movie | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [still, setStill] = useState<string | null>(null);
  const [clip, setClip] = useState<Clip | null>(null);
  const [note, setNote] = useState<Note>(EMPTY_NOTE);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [deleteKey, setDeleteKey] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Each step is a history entry, so the phone's back button goes back one step
  useEffect(() => {
    const onPopState = (event: PopStateEvent) => setStep((event.state?.step as Step | undefined) ?? 'movie');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const go = (next: Step) => {
    setStep(next);
    window.history.pushState({ step: next }, '');
  };

  // Back after sending, or forward after a reset, can point at a step with nothing to show
  const canShow = {
    movie: true,
    line: movie && !slug,
    scene: movie && quote && !slug,
    note: movie && quote && !slug,
    sent: movie && quote && slug,
  };
  const current: Step = canShow[step] ? step : 'movie';

  useEffect(() => {
    if (current === 'movie') return;
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [current]);

  const startOver = () => {
    setMovie(null);
    setQuote(null);
    setStill(null);
    setClip(null);
    setNote(EMPTY_NOTE);
    setSlug(null);
    setError(null);
    setStep('movie');
  };

  /** With a line already chosen, the line step is skipped. */
  const chooseMovie = (next: Movie, line?: Quote) => {
    if (slug) setNote(EMPTY_NOTE);
    if (slug || next.id !== movie?.id) {
      setQuote(null);
      setStill(next.backdrop_path);
      setClip(null);
    }
    setSlug(null);
    setError(null);
    setMovie(next);
    if (line) {
      setQuote(line);
      setClip(null);
    }
    go(line ? 'scene' : 'line');
  };

  const send = async () => {
    if (!movie || !quote || !note.recipientName.trim() || isSending) return;
    setIsSending(true);
    setError(null);
    try {
      const response = await fetch('/api/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient_name: note.recipientName,
          tmdb_id: movie.id,
          quote_text: quote.text,
          character_name: quote.character,
          dedication: note.dedication,
          still_path: still ?? undefined,
          gif_url: clip?.src ?? '',
          has_sound: clip?.hasSound ?? false,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Your letter wasn't sent. Try again.");
      setSlug(data.slug);
      setDeleteKey(data.delete_key);
      go('sent');
    } catch (caught) {
      setError(caught instanceof TypeError ? "You seem to be offline. Your letter wasn't sent." : (caught as Error).message);
    } finally {
      setIsSending(false);
    }
  };

  if (current === 'movie' || !movie) {
    const { hero, movies, feelings } = featured;
    return (
      <>
        <SiteHeader onHome={startOver} />
        <main className="mx-auto w-full max-w-5xl px-5">
          <div className="grid items-center gap-8 pt-6 pb-12 md:grid-cols-2 md:gap-12 md:pt-12">
            <div className="space-y-4">
              <h1 className="font-display text-4xl leading-tight sm:text-5xl">Say it with a movie line</h1>
              <p className="max-w-md text-lg leading-relaxed text-muted">
                Pick a line and a scene, and address it to someone. They find it by searching their name.
              </p>
            </div>
            {hero && (
              <SubtitleFrame
                quote={hero.quote.text}
                character={hero.quote.character}
                movieTitle={hero.movie.title}
                backdropUrl={getTMDBImageUrl(hero.movie.backdrop_path, 'w780')}
                posterUrl={getTMDBImageUrl(hero.movie.poster_path, 'w342')}
                priority
              />
            )}
          </div>
          <MoviePicker featured={movies} onSelect={(next) => chooseMovie(next)}>
            {feelings.length > 0 && <FeelingPicker feelings={feelings} onSelect={chooseMovie} />}
          </MoviePicker>
        </main>
        <SiteFooter />
      </>
    );
  }

  const frame = quote && (
    <SubtitleFrame
      quote={quote.text}
      character={quote.character}
      movieTitle={movie.title}
      clipUrl={clip?.src}
      hasSound={clip?.hasSound}
      backdropUrl={getTMDBImageUrl(still, 'w780')}
      posterUrl={getTMDBImageUrl(movie.poster_path, 'w342')}
    />
  );

  if (current === 'sent') {
    return (
      <>
        <SiteHeader onHome={startOver} />
        <main className="appear mx-auto w-full max-w-2xl space-y-8 px-5 pt-6 pb-16">
          <div className="space-y-2">
            <h1 ref={headingRef} tabIndex={-1} className="font-display text-4xl wrap-anywhere outline-none">Sent to {note.recipientName.trim()}</h1>
            <p className="text-lg text-muted">Share the link, or let them find it by searching their name.</p>
          </div>
          {frame}
          <div className="flex flex-col gap-3 sm:flex-row">
            <ShareButton className="sm:flex-1" path={`/entry/${slug}`} title="A movie line for you">Share the letter</ShareButton>
            <Link href={`/entry/${slug}`} className={buttonStyles('outline', 'sm:flex-1')}>Open the letter</Link>
          </div>
          {slug && <StoryButton className="w-full" slug={slug} />}
          {slug && deleteKey && <DeleteLinkCard slug={slug} deleteKey={deleteKey} />}
          <Button variant="ghost" onClick={startOver}>Send another</Button>
        </main>
      </>
    );
  }

  const index = STEPS.indexOf(current);
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader onHome={startOver} />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pt-2">
        <div className="space-y-4 pb-6">
          <div className="flex items-center justify-between gap-4 text-base text-muted">
            <button type="button" onClick={() => window.history.back()} className="-ml-2 flex min-h-11 cursor-pointer items-center gap-2 px-2 font-medium hover:text-foreground">
              <ArrowLeft className="size-5" aria-hidden /> Back
            </button>
            <span>Step {index + 1} of {STEPS.length}</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5" aria-hidden>
            {STEPS.map((name, position) => (
              <div key={name} className={`h-1 rounded-full ${position <= index ? 'bg-fill' : 'bg-line'}`} />
            ))}
          </div>
          <h1 ref={headingRef} tabIndex={-1} className="pt-2 font-display text-3xl outline-none">{HEADINGS[current]}</h1>
          {current === 'line' && <p className="text-base text-muted">From {movie.title}</p>}
        </div>

        <div key={current} className="appear flex-1 space-y-8 pb-8">
          {current === 'line' && (
            <LinePicker
              tmdbId={movie.id}
              movieTitle={movie.title}
              onSelect={(next) => {
                if (next.text !== quote?.text) setClip(null);
                setQuote(next);
                go('scene');
              }}
            />
          )}
          {current === 'scene' && quote && (
            <>
              {frame}
              {clip && <Button variant="outline" onClick={() => setClip(null)}>Go back to the still</Button>}
              <StillPicker
                tmdbId={movie.id}
                movieTitle={movie.title}
                selected={clip ? null : still}
                onSelect={(path) => {
                  setStill(path);
                  setClip(null);
                }}
              />
              <ClipPicker movieTitle={movie.title} quote={quote.text} selected={clip} onSelect={setClip} />
            </>
          )}
          {current === 'note' && (
            <>
              {frame}
              <NoteForm id="note-form" note={note} error={error} disabled={isSending} onChange={setNote} onSubmit={send} />
            </>
          )}
        </div>

        {current !== 'line' && (
          <div className="sticky bottom-0 z-10 -mx-5 flex gap-3 border-t border-line bg-background px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {current === 'scene' ? (
              <Button className="flex-1" onClick={() => go('note')}>Continue</Button>
            ) : (
              <Button type="submit" form="note-form" className="flex-1" isLoading={isSending} disabled={!note.recipientName.trim()}>
                Send the letter
              </Button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
