import { NextRequest, NextResponse } from 'next/server';
import { getMovieQuotes } from '@/lib/movie-quotes';
import { allowRequest } from '@/lib/ratelimit';

export async function GET(request: NextRequest) {
  const tmdbId = Number(request.nextUrl.searchParams.get('tmdb_id'));

  if (!Number.isInteger(tmdbId) || tmdbId <= 0 || tmdbId > 2_147_483_647) {
    return NextResponse.json({ error: 'tmdb_id is required' }, { status: 400 });
  }

  return NextResponse.json(await getMovieQuotes(tmdbId, () => allowRequest(request, 'quotes', 30, 600)));
}
