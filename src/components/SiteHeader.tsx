import Link from 'next/link';
import { ThemeToggle } from './ThemeToggle';

export default function SiteHeader({ onHome }: { onHome?: () => void }) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-3">
      <Link href="/" onClick={onHome} className="flex min-h-11 items-center font-display text-xl">
        Reel To You
      </Link>
      <div className="flex items-center gap-1">
        <Link href="/name" className="flex min-h-11 items-center px-3 text-base font-medium text-muted hover:text-foreground">
          Find a name
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
}
