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
  created_at timestamptz not null default now(),
  is_hidden boolean not null default false,
  report_count integer not null default 0
);

create index idx_entries_recipient on entries (recipient_name_key, created_at desc, id desc);

-- One row per reporter per entry, so one person can't hide an entry alone.
-- reporter_hash is a salted hash of the IP and the entry, never the raw IP.
create table reports (
  entry_id uuid not null references entries (id) on delete cascade,
  reporter_hash text not null,
  created_at timestamptz not null default now(),
  primary key (entry_id, reporter_hash)
);

-- Fixed-window request counters. Rows older than a day are deleted by the app.
create table rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null,
  primary key (key, window_start)
);

create index idx_rate_limits_window on rate_limits (window_start);
