'use client';

import { Share2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from './ui/Button';

interface ShareButtonProps {
  path: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}

export default function ShareButton({ path, title, children, className }: ShareButtonProps) {
  const share = async () => {
    const url = window.location.origin + path;
    if (navigator.share) {
      // Rejects when the person closes the share sheet, which is fine
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied');
    } catch {
      toast.error("Couldn't copy the link. Open the letter and copy its address.");
    }
  };

  return (
    <Button className={className} onClick={share}>
      <Share2 className="size-5" aria-hidden /> {children}
    </Button>
  );
}
