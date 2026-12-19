'use client';

import { useState } from 'react';
import { Flag } from 'lucide-react';

export default function ReportButton({ slug }: { slug: string }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');

  const report = async () => {
    if (!window.confirm('Report this letter? Letters reported by several people are hidden.')) return;
    setStatus('sending');
    try {
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
      setStatus(response.ok ? 'sent' : 'failed');
    } catch {
      setStatus('failed');
    }
  };

  if (status === 'sent') return <p role="status" className="flex min-h-11 items-center text-base text-muted">Reported. Thank you.</p>;
  return (
    <button
      type="button"
      disabled={status === 'sending'}
      onClick={report}
      className="flex min-h-11 cursor-pointer items-center gap-2 text-base text-muted hover:text-foreground"
    >
      <Flag className="size-4" aria-hidden />
      {status === 'failed' ? "Report didn't go through. Try again" : 'Report this letter'}
    </button>
  );
}
