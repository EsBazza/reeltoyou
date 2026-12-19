# Reel To You

A time capsule of movie quotes. Pick a movie, a line and a clip, write a short note, and address it to a
name. Anyone can search a name and read every letter sent to it. Letters are public; senders get a private
link to delete theirs.

Live at https://reeltoyou.vercel.app. The full spec is in
[REELANON_V3_PROJECT_CONTEXT.md](REELANON_V3_PROJECT_CONTEXT.md).

**Stack:** Next.js 15, TypeScript, Tailwind CSS, Neon (Postgres), TMDb, KLIPY, Wikiquote, Vercel.

## Run it locally

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill it in.
3. `npm run db:migrate` creates the tables. It is safe to run again.
   Use the Neon `preview` branch here, not `production`. Vercel previews use it too. When a migration is
   ready, run it on production with that branch's direct URL in `DATABASE_URL_UNPOOLED`, then deploy.
4. Optional: `npm run quotes:fill -- 200` saves Wikiquote lines for the 200 most-voted movies. Needs Node 22.18
   or newer. It slows down when Wikiquote asks, and can be stopped and run again.
5. `npm run dev`, then open http://localhost:3000.

## Checks and upkeep

- `npm run lint` and `npm test`. The database tests need `TEST_DATABASE_URL`, a throwaway database with the
  migrations applied. GitHub runs all of it on every pull request.
- `npm run letters` lists hidden letters, and can restore or delete them.
- GitHub checks the live site every hour and emails you if it is down.

## Where things are

| Path | What it does |
|---|---|
| `db/migrations/` | Database schema, applied in order by `scripts/migrate.mjs` |
| `src/lib/entries.ts` | Every query on letters and reports |
| `src/lib/ratelimit.ts` | Request limits, with hashed IPs |
| `src/data/quotes.json` | Curated quotes, matched by TMDb movie ID. Shown before Wikiquote's |
| `src/lib/wikiquote.ts` | Finds a movie's Wikiquote page and picks usable lines from it |
| `src/lib/movie-quotes.ts` | Joins both, and saves Wikiquote's lines in the database |
| `src/components/SendFlow.tsx` | The four steps of sending a letter |
| `src/components/SubtitleFrame.tsx` | The movie frame with the line as its subtitle |
