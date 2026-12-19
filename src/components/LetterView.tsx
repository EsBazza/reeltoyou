'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MailOpen, Volume2 } from 'lucide-react';
import type { Entry } from '@/lib/types';
import ReportButton from './ReportButton';
import ShareButton from './ShareButton';
import StoryButton from './StoryButton';
import SiteFooter from './SiteFooter';
import SiteHeader from './SiteHeader';
import SubtitleFrame from './SubtitleFrame';
import { Button, buttonStyles } from './ui/Button';

export default function LetterView({ entry }: { entry: Entry }) {
  const [opened, setOpened] = useState<'no' | 'quietly' | 'with sound'>('no');
  const canPlaySound = Boolean(entry.gif_url && entry.has_sound);

  if (opened === 'no') {
    return (
      <div className="flex min-h-dvh flex-col">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-8 px-5 pb-24 text-center">
          <div className="w-full space-y-3">
            <h1 className="font-display text-4xl leading-tight wrap-anywhere sm:text-5xl">A letter for {entry.recipient_name}</h1>
            <p className="text-lg text-muted">Someone picked a moment from {entry.movie_title} for you.</p>
          </div>
          <div className="flex w-full flex-col gap-3">
            {canPlaySound && (
              <Button onClick={() => setOpened('with sound')}>
                <Volume2 className="size-5" aria-hidden /> Open with sound
              </Button>
            )}
            <Button variant={canPlaySound ? 'outline' : 'primary'} onClick={() => setOpened('quietly')}>
              <MailOpen className="size-5" aria-hidden /> {canPlaySound ? 'Open quietly' : 'Open the letter'}
            </Button>
          </div>
        </main>
      </div>
    );
  }

  const date = new Date(entry.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  return (
    <>
      <SiteHeader />
      <main className="appear mx-auto w-full max-w-2xl space-y-8 px-5 pt-4">
        <SubtitleFrame
          quote={entry.quote_text}
          character={entry.character_name}
          movieTitle={entry.movie_title}
          clipUrl={entry.gif_url}
          hasSound={entry.has_sound}
          startWithSound={opened === 'with sound'}
          backdropUrl={entry.backdrop_url}
          posterUrl={entry.poster_url}
          priority
          reveal
        />
        <article className="space-y-4 rounded-2xl border border-line bg-paper p-6 sm:p-10">
          <h1 className="font-display text-3xl wrap-anywhere">For {entry.recipient_name}</h1>
          {entry.dedication && <p className="text-xl leading-relaxed text-pretty wrap-anywhere">{entry.dedication}</p>}
          <p className="text-sm text-muted">{date}</p>
        </article>
        <div className="flex flex-col gap-3 sm:flex-row">
          <ShareButton className="sm:flex-1" path={`/entry/${entry.slug}`} title={`A movie line for ${entry.recipient_name}`}>Share</ShareButton>
          <StoryButton className="sm:flex-1" slug={entry.slug} />
          <Link href="/" className={buttonStyles('outline', 'sm:flex-1')}>Send one yourself</Link>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href={`/name/${encodeURIComponent(entry.recipient_name_key)}`} className="flex min-h-11 min-w-0 items-center text-base font-medium wrap-anywhere text-accent underline underline-offset-4">
            All letters for {entry.recipient_name}
          </Link>
          <ReportButton slug={entry.slug} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
