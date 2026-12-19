import quotesData from '@/data/quotes.json';

export interface Quote {
  text: string;
  character: string;
}

export function getCuratedQuotes(tmdbId: number): Quote[] {
  return quotesData.find((movie) => movie.tmdb_id === tmdbId)?.quotes ?? [];
}
