import { NextRequest, NextResponse } from 'next/server';
import type { Clip, ClipKind } from '@/lib/clips';

const KLIPY_BASE_URL = 'https://api.klipy.com/api/v1';
const MAX_LETTER_VIDEO = 1_500_000; // bytes; bigger GIF videos fall back to the small size

interface KlipyFile {
  url?: string;
  size?: number;
}
type KlipySizes = Record<'hd' | 'md' | 'sm', Record<'mp4' | 'jpg', KlipyFile | undefined> | undefined>;

interface KlipyItem {
  id: number | string;
  slug?: string;
  title?: string;
  file?: { mp4?: string } & Partial<KlipySizes>;
}

function fromSpokenClip(item: KlipyItem): Clip | null {
  const src = item.file?.mp4;
  if (!src) return null;
  return { id: String(item.slug ?? item.id), title: item.title ?? '', src, preview: src, still: null, hasSound: true };
}

function fromGif(item: KlipyItem): Clip | null {
  const { hd, md, sm } = item.file ?? {};
  const large = [hd?.mp4, md?.mp4].find((file) => file?.url && (file.size ?? 0) <= MAX_LETTER_VIDEO);
  const src = large?.url ?? sm?.mp4?.url ?? hd?.mp4?.url;
  if (!src) return null;
  return {
    id: String(item.slug ?? item.id),
    title: item.title ?? '',
    src,
    preview: sm?.mp4?.url ?? src,
    still: sm?.jpg?.url ?? md?.jpg?.url ?? null,
    hasSound: false,
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const query = searchParams.get('q')?.trim().slice(0, 200);
  const kind: ClipKind = searchParams.get('kind') === 'line' ? 'line' : 'scenes';
  const apiKey = process.env.KLIPY_API_KEY;

  if (!apiKey) {
    console.error('KLIPY_API_KEY is not defined');
    return NextResponse.json({ error: 'KLIPY API not configured' }, { status: 500 });
  }
  if (!query) {
    return NextResponse.json({ error: 'Query parameter "q" is required' }, { status: 400 });
  }

  try {
    const params = new URLSearchParams({ q: query, per_page: '12', content_filter: 'medium' });
    const response = await fetch(`${KLIPY_BASE_URL}/${apiKey}/${kind === 'line' ? 'clips' : 'gifs'}/search?${params}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 204) return NextResponse.json([]);
    if (!response.ok) {
      console.error('KLIPY API Error Status:', response.status);
      return NextResponse.json({ error: 'Clip search failed' }, { status: 502 });
    }

    // KLIPY asks for its results to be shown in the order given
    const items: KlipyItem[] = (await response.json()).data?.data ?? [];
    return NextResponse.json(items.map(kind === 'line' ? fromSpokenClip : fromGif).filter((clip) => clip !== null));
  } catch (error) {
    console.error('Clips API Proxy Error:', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ error: 'Clip search failed' }, { status: 502 });
  }
}
