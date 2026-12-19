import { createHash } from 'node:crypto';

/** Only the hash is stored, so the database alone can't be used to delete letters. */
export function hashDeleteKey(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}
