'use client';

import { useRef, useState } from 'react';
import { Flag } from 'lucide-react';
import { Button } from './ui/Button';

type Kind = 'about_me' | 'abuse';
const REASONS: { kind: Kind; label: string; help: string }[] = [
  { kind: 'about_me', label: "It's about me", help: "It's hidden right away, and no one is told who asked." },
  { kind: 'abuse', label: "It's hurtful or spam", help: "It's hidden once several people report it." },
];

export default function ReportButton({ slug }: { slug: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [sending, setSending] = useState<Kind | null>(null);
  const [done, setDone] = useState<Kind | null>(null);
  const [error, setError] = useState<string | null>(null);

  const report = async (kind: Kind) => {
    setSending(kind);
    setError(null);
    try {
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, kind }),
      });
      // 404: someone else already had it hidden
      if (!response.ok && response.status !== 404) throw new Error((await response.json().catch(() => null))?.error);
      setDone(kind);
      dialogRef.current?.close();
    } catch (caught) {
      const message = caught instanceof TypeError ? '' : (caught as Error).message;
      setError(message || "That didn't go through. Try again.");
    } finally {
      setSending(null);
    }
  };

  if (done) {
    return (
      <p role="status" className="flex min-h-11 items-center text-base text-muted">
        {done === 'about_me' ? 'This letter is now hidden.' : 'Reported. Thank you.'}
      </p>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="flex min-h-11 cursor-pointer items-center gap-2 text-base text-muted hover:text-foreground"
      >
        <Flag className="size-4" aria-hidden /> Report this letter
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="report-heading"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className="m-auto w-[calc(100%-2.5rem)] max-w-md rounded-2xl border border-line bg-background text-foreground backdrop:bg-black/60"
      >
        <div className="space-y-4 p-6">
          <h2 id="report-heading" className="font-display text-2xl">What&apos;s wrong with this letter?</h2>
          {REASONS.map(({ kind, label, help }) => (
            <button
              key={kind}
              type="button"
              disabled={sending !== null}
              onClick={() => report(kind)}
              className="w-full cursor-pointer rounded-xl border border-line bg-paper p-4 text-left hover:border-accent disabled:opacity-60"
            >
              <span className="block text-base font-semibold">{sending === kind ? 'Sending…' : label}</span>
              <span className="block text-base text-muted">{help}</span>
            </button>
          ))}
          {error && <p role="alert" className="text-base text-accent">{error}</p>}
          <Button variant="ghost" onClick={() => dialogRef.current?.close()}>Cancel</Button>
        </div>
      </dialog>
    </>
  );
}
