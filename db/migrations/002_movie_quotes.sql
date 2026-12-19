-- Lines found on Wikiquote, kept so each movie is fetched rarely.
-- An empty list means "looked, found nothing".
create table movie_quotes (
  tmdb_id integer primary key,
  source_title text,
  quotes jsonb not null,
  fetched_at timestamptz not null default now()
);

-- A still from the movie, shown when a letter has no clip
alter table entries add column backdrop_url text;
-- KLIPY clips have sound, GIFs don't
alter table entries add column has_sound boolean not null default false;
