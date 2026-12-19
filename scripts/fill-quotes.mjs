// Looks up the most-voted movies on Wikiquote ahead of time, so visitors rarely wait for it.
// Safe to stop and run again: movies that are already saved are skipped.
// Usage: npm run quotes:fill -- 200
import { setTimeout as wait } from 'node:timers/promises';
import pg from 'pg';
import { isClean } from '../src/lib/validation.ts';
import { findWikiQuotes } from '../src/lib/wikiquote.ts';

const PER_PAGE = 20;
const count = Number(process.argv[2] ?? 200);
const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString || !process.env.TMDB_ACCESS_TOKEN || !Number.isInteger(count) || count < 1) {
  console.error('Set DATABASE_URL_UNPOOLED and TMDB_ACCESS_TOKEN, and give a whole number of movies.');
  process.exit(1);
}

async function popularMovies() {
  const movies = [];
  for (let page = 1; movies.length < count && page <= Math.ceil(count / PER_PAGE); page++) {
    const response = await fetch(`https://api.themoviedb.org/3/discover/movie?sort_by=vote_count.desc&include_adult=false&page=${page}`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_ACCESS_TOKEN}` },
    });
    if (!response.ok) throw new Error(`TMDb returned ${response.status}`);
    movies.push(...(await response.json()).results);
  }
  return movies.slice(0, count);
}

/** Waits as long as Wikiquote asks when it says we are going too fast. */
async function lookUp(movie) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await findWikiQuotes(movie.title, Number(movie.release_date.slice(0, 4)));
    } catch (error) {
      if (!error.retryAfter || attempt === 5) throw error;
      await wait((error.retryAfter + 1) * 1000);
    }
  }
}

const client = new pg.Client({ connectionString });
await client.connect();
console.log(`Database: ${client.host}/${client.database}`);
let saved = 0;
let failed = 0;

try {
  const { rows } = await client.query('select tmdb_id from movie_quotes');
  const known = new Set(rows.map((row) => row.tmdb_id));

  for (const movie of await popularMovies()) {
    if (known.has(movie.id) || !movie.release_date) continue;
    try {
      const result = await lookUp(movie);
      const quotes = result.quotes.filter((quote) => isClean(quote.text) && isClean(quote.character));
      await client.query(
        'insert into movie_quotes (tmdb_id, source_title, quotes) values ($1, $2, $3) on conflict (tmdb_id) do nothing',
        [movie.id, result.title, JSON.stringify(quotes)]
      );
      saved++;
      console.log(`${movie.title}: ${quotes.length} lines`);
    } catch (error) {
      failed++;
      console.error(`${movie.title}: ${error.message}`);
    }
  }
  console.log(`Saved ${saved} movies, ${failed} failed.`);
} finally {
  await client.end();
}
