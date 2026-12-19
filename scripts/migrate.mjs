// Applies db/migrations/*.sql in order, each once, in its own transaction.
// Uses the direct (non-pooled) connection when there is one.
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  console.error('Set DATABASE_URL_UNPOOLED or DATABASE_URL first.');
  process.exit(1);
}

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'db', 'migrations');
const client = new pg.Client({ connectionString });
await client.connect();
console.log(`Database: ${client.host}/${client.database}`);

try {
  await client.query('select pg_advisory_lock(727001)');
  await client.query(
    'create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())'
  );
  const { rows } = await client.query('select name from schema_migrations');
  const applied = new Set(rows.map((row) => row.name));

  for (const name of (await readdir(dir)).filter((file) => file.endsWith('.sql')).sort()) {
    if (applied.has(name)) continue;
    await client.query('begin');
    try {
      await client.query(await readFile(path.join(dir, name), 'utf8'));
      await client.query('insert into schema_migrations (name) values ($1)', [name]);
      await client.query('commit');
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
    console.log(`Applied ${name}`);
  }
  console.log('Up to date.');
} finally {
  await client.end();
}
