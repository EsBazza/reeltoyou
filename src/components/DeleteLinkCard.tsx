'use client';

import { Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from './ui/Button';

export default function DeleteLinkCard({ slug, deleteKey }: { slug: string; deleteKey: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/entry/${slug}/delete#${deleteKey}`);
      toast.success('Delete link copied');
    } catch {
      toast.error("Couldn't copy the link. Try again.");
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-line bg-paper p-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">Keep your delete link</h2>
        <p className="text-base text-muted">
          It&apos;s the only way to take this letter back, and it&apos;s only shown now. Save it somewhere private: anyone who has it can delete the letter.
        </p>
      </div>
      <Button variant="outline" onClick={copy}>
        <Copy className="size-5" aria-hidden /> Copy delete link
      </Button>
    </section>
  );
}
