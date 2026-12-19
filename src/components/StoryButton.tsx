'use client';

import { useRef, useState } from 'react';
import { ImageDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from './ui/Button';

/** Shares the tall image straight to Stories on phones, and downloads it elsewhere. */
export default function StoryButton({ slug, className }: { slug: string; className?: string }) {
  const [isLoading, setIsLoading] = useState(false);
  const fileRef = useRef<File | null>(null);

  const save = async () => {
    setIsLoading(true);
    try {
      if (!fileRef.current) {
        const response = await fetch(`/api/story?slug=${slug}`);
        if (!response.ok) throw new Error(`Story image failed: ${response.status}`);
        fileRef.current = new File([await response.blob()], 'reel-to-you.png', { type: 'image/png' });
      }
      const file = fileRef.current;

      if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast.success('Image saved');
    } catch (error) {
      const name = (error as Error).name;
      if (name === 'AbortError') return; // closed the share sheet
      // Some phones only allow sharing right after a tap; the image is ready for the next one
      if (name === 'NotAllowedError') toast('Your image is ready. Tap once more.');
      else toast.error("Couldn't make the image. Try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button variant="outline" className={className} isLoading={isLoading} onClick={save}>
      {!isLoading && <ImageDown className="size-5" aria-hidden />} Save as a Story
    </Button>
  );
}
