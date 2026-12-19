import { NextRequest, NextResponse } from 'next/server';
import { getCuratedQuotes } from '@/lib/quotes';

export async function GET(request: NextRequest) {
  const tmdbId = request.nextUrl.searchParams.get('tmdb_id');

  if (!tmdbId) {
    return NextResponse.json({ error: 'tmdb_id is required' }, { status: 400 });
  }

  return NextResponse.json({ quotes: getCuratedQuotes(parseInt(tmdbId, 10)) });
}
