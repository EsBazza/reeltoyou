'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import { Button, buttonStyles } from '@/components/ui/Button';

/** The key sits after the "#", which browsers never send to a server. */
export default function DeletePage() {
  const { slug } = useParams<{ slug: string }>();
  const [key, setKey] = useState<string | null>(null);
  const [status, setStatus] = useState<'ready' | 'deleting' | 'deleted'>('ready');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setKey(window.location.hash.slice(1)), []);

  const deleteLetter = async () => {
    setStatus('deleting');
    setError(null);
    try {
      const response = await fetch('/api/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, key }),
      });
      if (!response.ok) throw new Error((await response.json().catch(() => null))?.error);
      setStatus('deleted');
    } catch (caught) {
      const message = caught instanceof TypeError ? '' : (caught as Error).message;
      setError(message || "Your letter wasn't deleted. Check your connection and try again.");
      setStatus('ready');
    }
  };

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-md space-y-6 px-5 pt-12">
        {status === 'deleted' ? (
          <div role="status" className="space-y-6">
            <h1 className="font-display text-4xl leading-tight">Your letter is deleted</h1>
            <p className="text-lg text-muted">Its link no longer works, and it won&apos;t show up when someone searches the name.</p>
            <Link href="/" className={buttonStyles('outline')}>Go to the home page</Link>
          </div>
        ) : (
          <>
            <h1 className="font-display text-4xl leading-tight">Delete your letter?</h1>
            <p className="text-lg text-muted">It will be gone for everyone, and it can&apos;t be brought back.</p>
            {key === '' && <p role="alert" className="text-base text-accent">This delete link is incomplete. Copy the whole link and open it again.</p>}
            {error && <p role="alert" className="text-base text-accent">{error}</p>}
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button disabled={!key} isLoading={status === 'deleting'} onClick={deleteLetter}>Delete the letter</Button>
              <Link href={`/entry/${slug}`} className={buttonStyles('outline')}>Keep it</Link>
            </div>
          </>
        )}
      </main>
    </>
  );
}
