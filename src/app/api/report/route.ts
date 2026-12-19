import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getEntryBySlug, hideForSubject, reportEntry } from '@/lib/entries';
import { allowRequest, hashIp } from '@/lib/ratelimit';

const reportSchema = z.object({ slug: z.string().min(1).max(20), kind: z.enum(['abuse', 'about_me']).default('abuse') });
const ONE_DAY = 86_400;

export async function POST(request: NextRequest) {
  try {
    const result = reportSchema.safeParse(await request.json().catch(() => null));
    if (!result.success) return NextResponse.json({ error: 'Slug is required' }, { status: 400 });
    const { slug, kind } = result.data;

    // "About me" hides a letter at once, so each person gets only a few a day
    const isAllowed = await (kind === 'about_me' ? allowRequest(request, 'about_me', 3, ONE_DAY) : allowRequest(request, 'report', 10, 600));
    if (!isAllowed) {
      return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
    }

    if (!(await getEntryBySlug(slug))) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
    }

    const reporter = hashIp(request, `report:${slug}`);
    await (kind === 'about_me' ? hideForSubject(slug, reporter) : reportEntry(slug, reporter));
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Report API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
