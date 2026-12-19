import type { Metadata } from 'next';
import NameSearch from '@/components/NameSearch';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = { title: 'Find a name — Reel To You' };

export default function FindNamePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-[60dvh] w-full max-w-2xl space-y-8 px-5 pt-8">
        <div className="space-y-3">
          <h1 className="font-display text-4xl leading-tight">Has someone written to you?</h1>
          <p className="text-lg text-muted">Search your name, or a nickname they call you. Anyone can search any name.</p>
        </div>
        <NameSearch />
      </main>
      <SiteFooter />
    </>
  );
}
