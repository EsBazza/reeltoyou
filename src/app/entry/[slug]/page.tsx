import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import LetterView from '@/components/LetterView';
import { getEntryBySlug } from '@/lib/entries';

// Always read the entry fresh, so a hidden one disappears right away
export const dynamic = 'force-dynamic';

interface EntryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: EntryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = await getEntryBySlug(slug);
  if (!entry) return {};

  const title = `A letter for ${entry.recipient_name} — Reel To You`;
  const description = `A moment from ${entry.movie_title}, saved for ${entry.recipient_name}.`;
  const images = [{ url: `/api/og?slug=${entry.slug}`, width: 1200, height: 630, alt: title }];

  return {
    title,
    description,
    openGraph: { title, description, images, url: `/entry/${entry.slug}`, type: 'article' },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default async function EntryPage({ params }: EntryPageProps) {
  const { slug } = await params;
  const entry = await getEntryBySlug(slug);
  if (!entry) notFound();

  return <LetterView entry={entry} />;
}
