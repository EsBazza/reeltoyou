import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { hashDeleteKey } from '@/lib/delete-key';
import { getDb } from '@/lib/db';
import { PAGE_SIZE, deleteEntry, getEntryBySlug, hideForSubject, insertEntry, listEntries, reportEntry } from '@/lib/entries';

const url = process.env.TEST_DATABASE_URL;
const NAME = `test ${process.pid}`;
let made = 0;

async function send(): Promise<string> {
  const slug = String(process.pid % 10_000).padStart(4, '0') + String(made++).padStart(4, '0');
  await insertEntry({
    slug, recipient_name: NAME, recipient_name_key: NAME, movie_title: 'Test Film', tmdb_id: 1, quote_text: 'A line.',
    character_name: null, dedication: null, poster_url: null, backdrop_url: null, gif_url: null, has_sound: false,
    delete_key_hash: hashDeleteKey(`key-${slug}`),
  });
  return slug;
}

// A throwaway database only, never the one in .env
describe.skipIf(!url)('letters in the database', () => {
  beforeAll(() => {
    process.env.DATABASE_URL = url;
  });
  afterAll(async () => {
    await getDb().query('delete from entries where recipient_name_key = $1', [NAME]);
    await getDb().end();
  });

  it('pages through every letter once', async () => {
    for (let i = 0; i < PAGE_SIZE * 2 + 3; i++) await send();
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const page = await listEntries(NAME, cursor);
      seen.push(...page.entries.map((entry) => entry.slug));
      cursor = page.nextCursor;
    } while (cursor);
    expect(seen).toHaveLength(PAGE_SIZE * 2 + 3);
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('keeps private fields private', async () => {
    const entry = await getEntryBySlug(await send());
    expect(Object.keys(entry!)).not.toEqual(expect.arrayContaining([expect.stringMatching(/delete|hidden|report/)]));
  });

  it('hides a letter after three different people report it, not one person three times', async () => {
    const slug = await send();
    for (const person of ['a', 'a', 'a', 'b']) await reportEntry(slug, person);
    expect((await getDb().query('select is_hidden from entries where slug = $1', [slug])).rows[0].is_hidden).toBe(false);
    await reportEntry(slug, 'c');
    expect((await getDb().query('select is_hidden from entries where slug = $1', [slug])).rows[0].is_hidden).toBe(true);
  });

  it('hides a letter at once for the person it is about, even if they reported it before', async () => {
    const slug = await send();
    await reportEntry(slug, 'a');
    await hideForSubject(slug, 'a');
    expect(await getEntryBySlug(slug)).toBeNull();
  });

  it('deletes only with the right key, and even when hidden', async () => {
    const slug = await send();
    await hideForSubject(slug, 'a');
    expect(await deleteEntry(slug, hashDeleteKey('wrong'))).toBe(false);
    expect(await deleteEntry(slug, hashDeleteKey(`key-${slug}`))).toBe(true);
    expect(await deleteEntry(slug, hashDeleteKey(`key-${slug}`))).toBe(false);
  });
});
