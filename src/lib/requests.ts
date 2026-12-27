import { sql } from 'drizzle-orm';
import { db } from '@/db';

let ready: Promise<void> | undefined;
export function ensureRequests() {
  if (!ready) {
    ready = db.execute(sql`CREATE TABLE IF NOT EXISTS shop_requests (
      id serial PRIMARY KEY,
      kind text NOT NULL CHECK(kind IN ('quote','stock')),
      part_id integer,
      details text NOT NULL,
      contact text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      resolved_at timestamptz
    )`).then(() => undefined).catch(error => { ready = undefined; throw error; });
  }
  return ready;
}
