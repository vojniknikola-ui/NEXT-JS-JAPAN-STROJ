import crypto from 'node:crypto';
import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { limiter } from '@/lib/sales/limits';

const MAX_FAILURES = 8;
const perInstance = limiter(10);
let ready: Promise<unknown> | undefined;

function ensureAttempts() {
  return ready ??= db.execute(sql`CREATE TABLE IF NOT EXISTS shop_login_failures (
    visitor text NOT NULL, failed_at timestamptz NOT NULL DEFAULT now()
  )`).catch(error => { ready = undefined; throw error; });
}

// Store a digest. The address itself is not needed to count attempts.
function visitor(request: Request) {
  const ip = (request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  return crypto.createHash('sha256').update(`JapanStroj/login/${process.env.ADMIN_PASSWORD ?? ''}/${ip}`).digest('hex');
}

export async function loginBlocked(request: Request) {
  if (!perInstance(request)) return true;
  try {
    await ensureAttempts();
    const result = await db.execute(sql`SELECT count(*)::int AS failures FROM shop_login_failures
      WHERE visitor = ${visitor(request)} AND failed_at > now() - interval '15 minutes'`);
    return Number(result.rows[0]?.failures ?? 0) >= MAX_FAILURES;
  } catch {
    return false; // The per-instance limit still applies when the database is down.
  }
}

export async function recordLoginFailure(request: Request) {
  try {
    await ensureAttempts();
    await db.execute(sql`INSERT INTO shop_login_failures (visitor) VALUES (${visitor(request)})`);
    await db.execute(sql`DELETE FROM shop_login_failures WHERE failed_at < now() - interval '1 day'`);
  } catch { /* The per-instance limit still applies. */ }
}

export function sameSecret(given: string, expected: string | undefined) {
  if (!expected) return false;
  const digest = (value: string) => crypto.createHash('sha256').update(value).digest();
  return crypto.timingSafeEqual(digest(given), digest(expected));
}
