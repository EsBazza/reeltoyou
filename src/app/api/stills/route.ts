import { NextRequest, NextResponse } from 'next/server';
import { getStills } from '@/lib/tmdb';

export async function GET(request: NextRequest) {
  const tmdbId = Number(request.nextUrl.searchParams.get('tmdb_id'));

  if (!Number.isInteger(tmdbId) || tmdbId <= 0 || tmdbId > 2_147_483_647) {
    return NextResponse.json({ error: 'tmdb_id is required' }, { status: 400 });
  }

  try {
    return NextResponse.json(await getStills(tmdbId));
  } catch (error) {
    console.error('Stills API Error:', error);
    return NextResponse.json({ error: 'Failed to load stills' }, { status: 502 });
  }
}
