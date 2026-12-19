import { cache } from 'react';
import { getDb } from './db';
import type { Entry } from './types';

const PUBLIC_COLUMNS = `id, slug, recipient_name, recipient_name_key, movie_title, quote_text,
  character_name, dedication, poster_url, backdrop_url, gif_url, has_sound, created_at`;

export const PAGE_SIZE = 10;
const REPORTS_TO_HIDE = 3;

type EntryRow = Omit<Entry, 'created_at'> & { created_at: Date };

function toEntry(row: EntryRow): Entry {
  return { ...row, created_at: row.created_at.toISOString() };
}

/** Visible entries only: hidden ones behave as if they don't exist. */
export const getEntryBySlug = cache(async (slug: string): Promise<Entry | null> => {
  if (!/^[\w-]{8}$/.test(slug)) return null;
  const { rows } = await getDb().query<EntryRow>(
    `select ${PUBLIC_COLUMNS} from entries where slug = $1 and not is_hidden`,
    [slug]
  );
  return rows[0] ? toEntry(rows[0]) : null;
});

/**
 * Newest first. The cursor is the id of the last entry already shown; its
 * timestamp is looked up here because JS dates drop Postgres microseconds.
 */
export async function listEntries(recipientKey: string, cursor: string | null) {
  const { rows } = await getDb().query<EntryRow>(
    `select ${PUBLIC_COLUMNS} from entries
     where recipient_name_key = $1 and not is_hidden
       and ($2::uuid is null or (created_at, id) < (select c.created_at, c.id from entries c where c.id = $2::uuid))
     order by created_at desc, id desc
     limit $3`,
    [recipientKey, cursor, PAGE_SIZE + 1]
  );
  const entries = rows.slice(0, PAGE_SIZE).map(toEntry);
  return { entries, nextCursor: rows.length > PAGE_SIZE ? entries[entries.length - 1].id : null };
}

export interface NewEntry {
  slug: string;
  recipient_name: string;
  recipient_name_key: string;
  movie_title: string;
  tmdb_id: number;
  quote_text: string;
  character_name: string | null;
  dedication: string | null;
  poster_url: string | null;
  backdrop_url: string | null;
  gif_url: string | null;
  has_sound: boolean;
  delete_key_hash: string;
}

export async function insertEntry(entry: NewEntry): Promise<void> {
  await getDb().query(
    `insert into entries (slug, recipient_name, recipient_name_key, movie_title, tmdb_id,
       quote_text, character_name, dedication, poster_url, backdrop_url, gif_url, has_sound, delete_key_hash)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    [
      entry.slug, entry.recipient_name, entry.recipient_name_key, entry.movie_title, entry.tmdb_id,
      entry.quote_text, entry.character_name, entry.dedication, entry.poster_url,
      entry.backdrop_url, entry.gif_url, entry.has_sound, entry.delete_key_hash,
    ]
  );
}

/** Counts each reporter once per entry and hides it at the threshold, in one atomic statement. */
export async function reportEntry(slug: string, reporterHash: string): Promise<void> {
  await getDb().query(
    `with new_report as (
       insert into reports (entry_id, reporter_hash)
       select id, $2 from entries where slug = $1
       on conflict do nothing
       returning entry_id
     )
     update entries e
     set report_count = e.report_count + 1,
         is_hidden = e.is_hidden or e.report_count + 1 >= $3
     from new_report r
     where e.id = r.entry_id`,
    [slug, reporterHash, REPORTS_TO_HIDE]
  );
}

/** Hides an entry at once for the person it is about, and keeps a record so it can be reviewed. */
export async function hideForSubject(slug: string, reporterHash: string): Promise<void> {
  await getDb().query(
    `with request as (
       insert into reports (entry_id, reporter_hash, kind)
       select id, $2, 'about_me' from entries where slug = $1
       on conflict (entry_id, reporter_hash) do update set kind = excluded.kind
       returning entry_id
     )
     update entries e set is_hidden = true from request r where e.id = r.entry_id`,
    [slug, reporterHash]
  );
}

/** False when the key doesn't match. Works on hidden entries too. */
export async function deleteEntry(slug: string, deleteKeyHash: string): Promise<boolean> {
  const { rowCount } = await getDb().query('delete from entries where slug = $1 and delete_key_hash = $2', [slug, deleteKeyHash]);
  return rowCount === 1;
}
