import { getCuratedQuotes, type Quote } from './quotes';
import { getMovie, type Movie } from './tmdb';

// Movies with curated lines, so a first-time visitor always finds something to send
const FEATURED_IDS = [597, 11036, 88, 4348, 38, 332562, 1402, 639, 222935, 157336, 4951, 10096];
const HERO_ID = 88;

export interface Featured {
  movies: Movie[];
  hero: { movie: Movie; quote: Quote } | null;
}

export async function getFeatured(): Promise<Featured> {
  const results = await Promise.allSettled(FEATURED_IDS.map((id) => getMovie(id)));
  const movies = results.flatMap((result) => (result.status === 'fulfilled' && result.value ? [result.value] : []));
  const heroMovie = movies.find((movie) => movie.id === HERO_ID) ?? movies[0];
  const lines = heroMovie ? getCuratedQuotes(heroMovie.id) : [];
  const quote = lines.find((line) => line.text.length <= 80) ?? lines[0];
  return { movies, hero: heroMovie && quote ? { movie: heroMovie, quote } : null };
}
