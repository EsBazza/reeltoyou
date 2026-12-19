import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { hashDeleteKey } from '@/lib/delete-key';
import { deleteEntry } from '@/lib/entries';
import { allowRequest } from '@/lib/ratelimit';

const deleteSchema = z.object({ slug: z.string().min(1).max(20), key: z.string().min(1).max(100) });

export async function POST(request: NextRequest) {
  try {
    const result = deleteSchema.safeParse(await request.json().catch(() => null));
    if (!result.success) return NextResponse.json({ error: 'This delete link is incomplete.' }, { status: 400 });

    if (!(await allowRequest(request, 'delete', 10, 600))) {
      return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
    }

    // The same answer for a wrong key and a missing letter, so neither can be probed
    if (!(await deleteEntry(result.data.slug, hashDeleteKey(result.data.key)))) {
      return NextResponse.json({ error: "This link doesn't match a letter. It may already be deleted." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
