import { getDb } from './db';
import { getCuratedQuotes, type MovieQuotes, type Quote } from './quotes';
import { getMovie } from './tmdb';
import { isClean } from './validation';
import { findWikiQuotes } from './wikiquote';

interface CachedRow {
  source_title: string | null;
  quotes: Quote[];
  is_fresh: boolean;
}

const sameLine = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/**
 * Our curated lines first, then lines from Wikiquote. Wikiquote is asked once per
 * movie and the answer is kept in the database. `mayFetch` guards that outside request.
 */
export async function getMovieQuotes(tmdbId: number, mayFetch: () => Promise<boolean>): Promise<MovieQuotes> {
  const curated = getCuratedQuotes(tmdbId);
  let found: { source_title: string | null; quotes: Quote[] } = { source_title: null, quotes: [] };
  let isPartial = false;
  try {
    found = await loadWikiQuotes(tmdbId, mayFetch);
  } catch (error) {
    // Curated and custom lines still work without Wikiquote
    isPartial = true;
    console.error('Wikiquote lookup failed:', error);
  }

  const known = new Set(curated.map((quote) => sameLine(quote.text)));
  return {
    quotes: [...curated, ...found.quotes.filter((quote) => !known.has(sameLine(quote.text)))],
    source: found.source_title
      ? {
          title: found.source_title,
          url: `https://en.wikiquote.org/wiki/${encodeURIComponent(found.source_title.replace(/ /g, '_'))}`,
        }
      : null,
    isPartial,
  };
}

async function loadWikiQuotes(tmdbId: number, mayFetch: () => Promise<boolean>) {
  const { rows } = await getDb().query<CachedRow>(
    `select source_title, quotes,
            fetched_at > now() - case when source_title is null then interval '14 days' else interval '90 days' end as is_fresh
     from movie_quotes where tmdb_id = $1`,
    [tmdbId]
  );
  const cached = rows[0];
  if (cached?.is_fresh) return cached;

  if (!(await mayFetch())) {
    if (cached) return cached;
    throw new Error('Too many lookups from one visitor');
  }

  try {
    const movie = await getMovie(tmdbId);
    const year = Number(movie?.release_date?.slice(0, 4));
    if (!movie || !year) return cached ?? { source_title: null, quotes: [] };

    const result = await findWikiQuotes(movie.title, year);
    const quotes = result.quotes.filter((quote) => isClean(quote.text) && isClean(quote.character));
    await getDb().query(
      `insert into movie_quotes (tmdb_id, source_title, quotes) values ($1, $2, $3)
       on conflict (tmdb_id) do update
       set source_title = excluded.source_title, quotes = excluded.quotes, fetched_at = now()`,
      [tmdbId, result.title, JSON.stringify(quotes)]
    );
    return { source_title: result.title, quotes };
  } catch (error) {
    if (!cached) throw error;
    console.error('Wikiquote refresh failed, using saved lines:', error);
    return cached;
  }
}
