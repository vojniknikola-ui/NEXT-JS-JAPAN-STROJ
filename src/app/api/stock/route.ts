import { and, eq, gt, inArray, isNull } from 'drizzle-orm';
import { parts } from '@/db/schema';
import { db } from '@/db';

export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get('ids') || '').split(',').map(Number);
  if (ids.length > 50 || ids.some(id => !Number.isInteger(id) || id < 1 || id > 2147483647)) return Response.json([], {status: 400});
  const rows = await db.select({id: parts.id, title: parts.title}).from(parts)
    .where(and(eq(parts.isActive,true), isNull(parts.deletedAt), gt(parts.stock,0), inArray(parts.id, ids)));
  return Response.json(rows, {headers: {'Cache-Control': 'private, no-store'}});
}
