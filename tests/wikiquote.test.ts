import { afterEach, expect, it, vi } from 'vitest';
import { cleanWikitext, findWikiQuotes, isRightFilm, parseQuotes } from '@/lib/wikiquote';

// Invented lines, in the layouts Wikiquote pages use
const PAGE = `'''''[[w:Test Film|Test Film]]''''' is a 1999 film about tests.
== Ana ==
* '''I will always remember the [[w:home|home]] you gave me.'''<ref>script</ref>
* Um, okay, pass the salt to them.
== Dialogue ==
:'''Ben''': [''smiling''] You are the life I hoped for, and I love you.
:'''Ana''': OVER HERE!
== Taglines ==
* A love story you will never forget.
== Cast ==
* Someone as the heart of the home forever`;

const respond = (body: unknown, init?: ResponseInit) => vi.stubGlobal('fetch', vi.fn(async () => Response.json(body, init)));
afterEach(() => vi.unstubAllGlobals());

it('keeps sendable lines with their speaker, and skips taglines, cast and filler', () => {
  expect(parseQuotes(PAGE)).toEqual(
    expect.arrayContaining([
      { text: 'I will always remember the home you gave me.', character: 'Ana' },
      { text: 'You are the life I hoped for, and I love you.', character: 'Ben' },
    ])
  );
  expect(parseQuotes(PAGE)).toHaveLength(2);
});

it('removes markup', () => {
  expect(cleanWikitext("'''Hi''' {{w|page|there}}, [[a|friend]] &amp; co<br>")).toBe('Hi there, friend & co');
});

it('rejects a page about something else, or a film from another year', () => {
  const page = { title: 'Test Film', revisions: [{ slots: { main: { content: PAGE } } }] };
  expect(isRightFilm(page, 1999)).toBe(true);
  expect(isRightFilm(page, 2023)).toBe(false);
  expect(isRightFilm({ ...page, revisions: [{ slots: { main: { content: 'Test is a doll sold since 1999.' } } }] }, 1999)).toBe(false);
});

it('throws when Wikiquote is busy, with the wait it asked for', async () => {
  respond({}, { status: 429, headers: { 'retry-after': '7' } });
  await expect(findWikiQuotes('Test Film', 1999)).rejects.toMatchObject({ retryAfter: 7 });
});

it('returns nothing when there is no page', async () => {
  respond({ query: { pages: [{ title: 'Test Film', missing: true }], search: [] } });
  await expect(findWikiQuotes('Test Film', 1999)).resolves.toEqual({ title: null, quotes: [] });
});
