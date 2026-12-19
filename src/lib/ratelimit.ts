import { createHmac } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { getDb } from './db';

/** Salted hash, so raw IPs are never stored. The scope keeps hashes from being linked across uses. */
export function hashIp(request: NextRequest, scope: string): string {
  const salt = process.env.IP_HASH_SALT;
  if (!salt) throw new Error('IP_HASH_SALT is not defined');
  const ip =
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    '127.0.0.1';
  return createHmac('sha256', salt).update(`${scope}:${ip}`).digest('hex');
}

/** Fixed-window limit. Counts this request and returns false once the window is over the limit. */
export async function allowRequest(
  request: NextRequest,
  action: 'create' | 'report' | 'about_me' | 'delete' | 'quotes',
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  const db = getDb();
  const { rows } = await db.query<{ count: number }>(
    `insert into rate_limits (key, window_start, count)
     values ($1, date_bin(make_interval(secs => $2), now(), 'epoch'::timestamptz), 1)
     on conflict (key, window_start) do update set count = rate_limits.count + 1
     returning count`,
    [`${action}:${hashIp(request, action)}`, windowSeconds]
  );

  if (Math.random() < 0.02) {
    await db.query(`delete from rate_limits where window_start < now() - interval '1 day'`);
  }

  return rows[0].count <= limit;
}
