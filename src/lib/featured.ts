import quotesData from '@/data/quotes.json';
import { getCuratedQuotes, type Quote } from './quotes';
import { getMovie, type Movie } from './tmdb';

// Movies with curated lines, so a first-time visitor always finds something to send
const FEATURED_IDS = [597, 11036, 88, 4348, 38, 332562, 1402, 639, 222935, 157336, 4951, 10096];
const HERO_ID = 88;
/** The "feeling" values in quotes.json, in the order they are shown */
const FEELINGS = ['I love you', 'I like you', 'I miss you', 'Thank you', "You've got this", 'Hang in there'];

export interface Feeling {
  label: string;
  lines: { movie: Movie; quote: Quote }[];
}

export interface Featured {
  movies: Movie[];
  hero: { movie: Movie; quote: Quote } | null;
  feelings: Feeling[];
}

export async function getFeatured(): Promise<Featured> {
  const tagged = quotesData.flatMap(({ tmdb_id, quotes }) =>
    quotes.flatMap((quote) => ('feeling' in quote && quote.feeling ? [{ id: tmdb_id, label: quote.feeling, quote: { text: quote.text, character: quote.character } }] : []))
  );
  const ids = [...new Set([...FEATURED_IDS, ...tagged.map(({ id }) => id)])];
  const results = await Promise.allSettled(ids.map((id) => getMovie(id)));
  const byId = new Map(results.flatMap((result) => (result.status === 'fulfilled' && result.value ? [[result.value.id, result.value] as const] : [])));

  const movies = FEATURED_IDS.flatMap((id) => byId.get(id) ?? []);
  const feelings = FEELINGS.map((label) => ({
    label,
    lines: tagged.flatMap(({ id, label: feeling, quote }) => {
      const movie = byId.get(id);
      return movie && feeling === label ? [{ movie, quote }] : [];
    }),
  })).filter(({ lines }) => lines.length > 0);

  const heroMovie = byId.get(HERO_ID) ?? movies[0];
  const lines = heroMovie ? getCuratedQuotes(heroMovie.id) : [];
  const quote = lines.find((line) => line.text.length <= 80) ?? lines[0];
  return { movies, hero: heroMovie && quote ? { movie: heroMovie, quote } : null, feelings };
}
