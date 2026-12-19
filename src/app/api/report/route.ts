import { NextRequest, NextResponse } from 'next/server';
import { getEntryBySlug, reportEntry } from '@/lib/entries';
import { allowRequest, hashIp } from '@/lib/ratelimit';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const slug = body?.slug;
    if (typeof slug !== 'string' || !slug) {
      return NextResponse.json({ error: 'Slug is required' }, { status: 400 });
    }

    if (!(await allowRequest(request, 'report', 10, 600))) {
      return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
    }

    if (!(await getEntryBySlug(slug))) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
    }

    await reportEntry(slug, hashIp(request, `report:${slug}`));
    return NextResponse.json({ success: true, message: 'Report submitted.' });
  } catch (error) {
    console.error('Report API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
