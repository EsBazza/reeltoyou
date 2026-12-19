# Reel To You

A time capsule of movie quotes. Pick a movie, a line and a clip, write a short note, and address it to a
name. Anyone can search a name and read every letter sent to it. Letters are public and permanent.

Live at https://reeltoyou.vercel.app. The full spec is in
[REELANON_V3_PROJECT_CONTEXT.md](REELANON_V3_PROJECT_CONTEXT.md).

**Stack:** Next.js 15, TypeScript, Tailwind CSS, Neon (Postgres), TMDb, KLIPY, Vercel.

## Run it locally

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill it in.
3. `npm run db:migrate` creates the tables. It is safe to run again.
   Use the Neon `preview` branch here, not `production`. Vercel previews use it too. When a migration is
   ready, run it on production with that branch's direct URL in `DATABASE_URL_UNPOOLED`, then deploy.
4. `npm run dev`, then open http://localhost:3000.

## Where things are

| Path | What it does |
|---|---|
| `db/migrations/` | Database schema, applied in order by `scripts/migrate.mjs` |
| `src/lib/entries.ts` | Every query on letters and reports |
| `src/lib/ratelimit.ts` | Request limits, with hashed IPs |
| `src/data/quotes.json` | Curated quotes, matched by TMDb movie ID |
