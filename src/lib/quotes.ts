import quotesData from '@/data/quotes.json';

export interface Quote {
  text: string;
  character: string;
}

export interface MovieQuotes {
  quotes: Quote[];
  /** The Wikiquote page the extra lines came from, for credit */
  source: { title: string; url: string } | null;
  /** Wikiquote couldn't be asked just now, so there may be more lines later */
  isPartial: boolean;
}

export function getCuratedQuotes(tmdbId: number): Quote[] {
  return quotesData.find((movie) => movie.tmdb_id === tmdbId)?.quotes ?? [];
}
