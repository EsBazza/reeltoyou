import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { listEntries } from '@/lib/entries';
import { generateRecipientKey } from '@/lib/validation';

export async function GET(request: NextRequest) {
  const key = generateRecipientKey(request.nextUrl.searchParams.get('name') ?? '');
  const cursor = request.nextUrl.searchParams.get('cursor');

  if (!key) {
    return NextResponse.json({ error: 'Name parameter is required' }, { status: 400 });
  }
  if (cursor && !z.guid().safeParse(cursor).success) {
    return NextResponse.json({ error: 'Invalid cursor' }, { status: 400 });
  }

  try {
    return NextResponse.json(await listEntries(key, cursor || null));
  } catch (error) {
    console.error('Fetch entries error:', error);
    return NextResponse.json({ error: 'Failed to fetch entries' }, { status: 500 });
  }
}
