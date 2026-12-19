# Reel To You — "Movie Quote Time Capsule"
## Project Context (give this file to your AI CLI)

---

## 1. Concept

A mobile-first web app where anyone can send a movie quote, addressed to a
name, as a permanent public message. No accounts, no login.

**Flow:**
1. Search for a movie (TMDb)
2. Pick a line (curated ones first, then Wikiquote), or write your own
3. Pick a still from the movie (TMDb; the main one is already chosen), or swap
   it for a KLIPY clip. A clip is only suggested when it closely matches the line
4. Write a short dedication
5. Type a recipient's name
6. Submit — the entry is stored permanently and the sender gets a direct
   share link

Separately, anyone can type a name into a search box and see every entry
ever addressed to that name, newest first, infinite scroll — like a public
guestbook indexed by name. This is the core inspiration (a "time capsule"
model similar to sendthesong.xyz, where you select a song and write a message for someone, and search by name reveals messages written with that person in mind).

**This is a publicly searchable system, and letters never expire.** Only the
sender's private delete link, or a request from the person named, removes one. That has real implications for moderation (see §7).

---

## 2. Stack

| Layer | Choice |
|---|---|
| Frontend/Backend | Next.js 15, App Router, TypeScript, Tailwind CSS |
| Database | Neon (Postgres), through `pg` — primary, persistent store |
| Movie search, posters, stills | TMDb API (free for non-commercial use only; keep the logo and notice in the footer) |
| Clips | KLIPY: clips (with sound) and GIFs (silent scenes) |
| Rate limiting | Fixed-window counters in the `rate_limits` table (Neon) |
| Quotes | Curated `src/data/quotes.json`, then Wikiquote, saved in `movie_quotes` |
| Profanity check | `obscenity` (TypeScript-first, actively maintained) — used server-side on dedication, custom quote text, and recipient name at submit time |
| Slugs | `nanoid(8)` |
| Hosting | Vercel |

**Do not introduce:** user accounts/auth, a second database, OpenSubtitles,
email/Resend, cron jobs, or any other "movie quotes" API. Wikiquote is the one
exception: each movie is looked up once and saved (90 days, or 14 if nothing was
found), and curated lines still work when it is down. Its text is CC BY-SA, so
keep the credit under the list. It has almost no Filipino films; those lines need
to be added to `src/data/quotes.json` by hand, never from memory.

---

## 3. Database schema (Neon / Postgres)

The schema lives in `db/migrations/`. Run `npm run db:migrate` to apply it.
The `entries` table looks like this; `reports` (one row per reporter per
entry), `rate_limits` and `movie_quotes` (saved Wikiquote lines) sit next to it.

```sql
create table entries (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  recipient_name text not null,          -- as typed, for display
  recipient_name_key text not null,      -- lowercased + trimmed, for search
  movie_title text not null,
  tmdb_id integer,
  quote_text text not null,
  character_name text,
  dedication text,
  gif_url text,
  poster_url text,
  backdrop_url text,                     -- the chosen still, shown when there is no clip
  has_sound boolean not null default false,
  created_at timestamptz default now(),
  is_hidden boolean default false,
  report_count integer default 0
);

create index idx_entries_recipient on entries (recipient_name_key, created_at desc, id desc);
create index idx_entries_slug on entries (slug);

```

The browser never talks to the database. Server Components and API routes use
`src/lib/entries.ts`, which only returns visible entries and leaves out the
moderation fields.

---

## 4. Validation rules for `recipient_name`

- Trim whitespace, collapse internal multiple spaces to one
- 1–50 characters after trimming
- `recipient_name_key` = lowercased version of the above
- Reject if it fails the profanity check (see §7)
- No special handling for "is this really their name" — it's a pseudonymous
  label, not an identity, and the UI copy should make that clear

---

## 5. Routes

| Route | Method | Purpose |
|---|---|---|
| `/` | — | create flow: movie → line → scene → recipient name and dedication |
| `/name` | — | search for a name |
| `/entry/[slug]/delete#key` | — | the sender's private delete page; the key never reaches the server in the URL |
| `/name/[name]` | — | paginated feed of entries where `recipient_name_key` matches |
| `/entry/[slug]` | — | direct view of a single entry (the share link) |
| `/api/search?q=` | GET | TMDb proxy |
| `/api/quotes?tmdb_id=` | GET | curated and Wikiquote lines, with the source to credit |
| `/api/stills?tmdb_id=` | GET | textless TMDb stills, main one first |
| `/api/clips?kind=line\|scenes&q=` | GET | KLIPY proxy |
| `/api/create` | POST | rate-limited, profanity-checked, sanitized → inserts into `entries`, returns `slug` |
| `/api/entries?name=&cursor=` | GET | keyset-paginated feed for `/name/[name]` |
| `/api/report` | POST | `kind: abuse` counts one report per person and hides at 3; `kind: about_me` hides at once (3 a day per person) |
| `/api/delete` | POST | deletes a letter when the key's SHA-256 matches `delete_key_hash` |
| `/api/story?slug=` | GET | 1080×1920 image for Stories, without the note |

**Pagination:** use keyset pagination on `(created_at, id)`, not
`OFFSET`/`LIMIT` — pass the last row's `created_at` + `id` as the cursor for
the next page. This stays correct even as new entries are inserted.

---

## 6. Environment variables

```env
TMDB_ACCESS_TOKEN=
KLIPY_API_KEY=

DATABASE_URL=            # pooled (-pooler host), used by the app
DATABASE_URL_UNPOOLED=   # direct, used by npm run db:migrate
IP_HASH_SALT=            # any long random string
WIKIQUOTE_CONTACT=       # optional, sent to Wikiquote with each request

NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

The database URLs and `IP_HASH_SALT` are server-only — never prefix them with
`NEXT_PUBLIC_`.

---

## 7. Moderation & privacy — read before building Phase 6

Because entries are permanent and browsable by name, build moderation in
from the start rather than retrofitting it:

- **Server-side profanity check** on `dedication`, custom `quote_text`, and
  `recipient_name` at submit time in `/api/create`. Reject with a clear
  error rather than silently storing flagged content.
- **`is_hidden` + `report_count`** columns exist from the first migration
  (already in the schema above). `/api/report` increments the count and
  flips `is_hidden` to `true` once it crosses a small threshold (e.g. 3) —
  good enough for an MVP without a moderation dashboard.
- **Review**: `npm run letters` lists hidden letters, and can restore or
  delete them. Check it now and then, since "about me" requests aren't verified.
- **Filipino words**: the Tagalog and Bisaya list is in `src/lib/validation.ts`.
- **Search engines**: letters and name pages send `X-Robots-Tag: noindex`.
- **On-page disclosure**: the create flow and the name-search page should
  both make it clear, in plain language, that entries are public, and that
  anyone can search any name. Don't bury this in a
  terms-of-service page nobody reads.
- **No IP storage** — for rate limiting, hash the IP server-side
  (SHA-256 HMAC with `IP_HASH_SALT`) before using it as a counter key.
  Never store raw IPs alongside entries.
- Keep `dedication` and custom `quote_text` short (enforce a max length,
  e.g. 200 characters) — both for UI reasons and to keep content closer to
  "short note" than "reproduced passage."

---

## 8. Build phases

1. **Scaffold** — Next.js + Tailwind + TypeScript, env setup, TMDb search
   working with poster results (reuse `lib/tmdb.ts`, `app/api/search/route.ts`,
   `components/MovieSearch.tsx` from the previous build if available).
2. **Neon setup** — run `npm run db:migrate`; queries live in
   `lib/entries.ts`, the connection pool in `lib/db.ts`.
3. **Quote bank** — `data/quotes.json`, `/api/quotes`, quote selector UI
   with the custom-quote fallback (reuse from previous build).
4. **Create flow** — dedication field + recipient name input, `/api/create`
   inserts a row and returns `{ slug }`, confirmation screen with the share
   link `/entry/[slug]`.
5. **Clips** — KLIPY search triggered on quote selection, skip/swap UI,
   attribution per KLIPY's branding guidelines.
6. **Name search & feeds** — `/api/entries`, `/name/[name]` page with
   keyset-paginated infinite scroll, `/entry/[slug]` direct view page.
7. **Moderation & rate limiting** — profanity check on submit, `/api/report`
   + auto-hide, rate limiting (hashed IP) on `/api/create` and `/api/report`.
8. **Polish & deploy** — mobile pass (44px touch targets, `next/image`,
   `next/font`), on-page privacy disclosure copy, deploy to Vercel.

---

## 9. Starter prompt for your AI CLI

Paste this into a fresh session, in the project root (with this file saved
as `PROJECT_CONTEXT.md` alongside it).

```
I'm rebuilding "ReelAnon" — read PROJECT_CONTEXT.md in this repo first,
it's the full spec. Follow it closely.

Quick summary: a Next.js 15 (App Router, TypeScript, Tailwind) app where
people anonymously send a movie quote + optional clip + dedication,
addressed to a name. Entries are permanent and stored in Neon
(Postgres). Anyone can search a name and see every entry addressed to it,
paginated. TMDb powers movie search, KLIPY powers clips, and rate limits
are counted in Postgres.

RULES:
- Follow the schema, routes, env vars, and validation rules in
  PROJECT_CONTEXT.md exactly — don't substitute a different database,
  add auth, or introduce new external services without asking me first
  and confirming the service actually exists and what its docs say.
- Work through the build phases in PROJECT_CONTEXT.md §8 in order. After
  finishing a phase, give me a short recap (what was built, what's next)
  and wait for me to say go before starting the next phase.
- Moderation fields (is_hidden, report_count) and the profanity check are
  not optional extras — they're part of the schema and the create flow
  from the start, per §7.
- Mobile-first: 44px minimum touch targets, next/image, next/font.
- If something in the spec seems wrong or you'd do it differently, say so
  and explain your reasoning before changing it — don't silently deviate.

Let's start with Phase 1: project scaffold, environment setup, and TMDb
movie search with poster results. Walk me through it step by step.
```
