import Image from 'next/image';

const link = 'underline underline-offset-2 hover:text-foreground';

export default function SiteFooter() {
  return (
    <footer className="mx-auto mt-20 w-full max-w-5xl space-y-2 border-t border-line px-5 py-8 text-sm text-muted">
      <p>Letters are public, and anyone can search any name. If one is about you, open it and choose “Report this letter” to have it hidden.</p>
      <p>
        Movie data and pictures from <a className={link} href="https://www.themoviedb.org">TMDB</a>, clips from{' '}
        <a className={link} href="https://klipy.com">KLIPY</a>, and lines from{' '}
        <a className={link} href="https://en.wikiquote.org">Wikiquote</a> (
        <a className={link} href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>). This product uses the
        TMDB API but is not endorsed or certified by TMDB.
      </p>
      <a href="https://www.themoviedb.org" className="inline-flex min-h-11 items-center">
        <Image src="/tmdb.svg" alt="TMDB" width={56} height={40} />
      </a>
    </footer>
  );
}
