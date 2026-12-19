import { attachDatabasePool } from '@vercel/functions';
import { Pool } from 'pg';

const globalForDb = globalThis as unknown as { dbPool?: Pool };

/** Created on first use, so builds don't need a database. Kept on globalThis to survive dev reloads. */
export function getDb(): Pool {
  if (!globalForDb.dbPool) {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not defined');
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 10_000,
    });
    pool.on('error', (error) => console.error('Idle database connection error:', error));
    attachDatabasePool(pool);
    globalForDb.dbPool = pool;
  }
  return globalForDb.dbPool;
}
