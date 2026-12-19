const TMDB_ACCESS_TOKEN = process.env.TMDB_ACCESS_TOKEN;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export interface Movie {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
  overview: string;
}

export async function searchMovies(query: string): Promise<Movie[]> {
  if (!TMDB_ACCESS_TOKEN) {
    console.warn('TMDB_ACCESS_TOKEN is not defined');
    return [];
  }

  const response = await fetch(
    `${TMDB_BASE_URL}/search/movie?query=${encodeURIComponent(query)}&include_adult=false&language=en-US&page=1`,
    {
      headers: {
        Authorization: `Bearer ${TMDB_ACCESS_TOKEN}`,
        accept: 'application/json',
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();
    console.error('TMDB API Error:', error);
    throw new Error('Failed to fetch from TMDb');
  }

  const data = await response.json();
  return data.results || [];
}

/** The movie's own record, so titles and posters never come from the browser. Null if there is no such movie. */
export async function getMovie(id: number): Promise<Movie | null> {
  if (!TMDB_ACCESS_TOKEN) throw new Error('TMDB_ACCESS_TOKEN is not defined');

  const response = await fetch(`${TMDB_BASE_URL}/movie/${id}?language=en-US`, {
    headers: {
      Authorization: `Bearer ${TMDB_ACCESS_TOKEN}`,
      accept: 'application/json',
    },
  });

  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`TMDb returned ${response.status}`);
  return response.json();
}

/** Accepts a TMDb path, or a full TMDb image URL as stored on entries. */
export function getTMDBImageUrl(path: string | null, size: 'w92' | 'w154' | 'w185' | 'w342' | 'w500' | 'w780' | 'original' = 'w342') {
  if (!path) return null;
  if (path.startsWith('https://image.tmdb.org/')) return path;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}
