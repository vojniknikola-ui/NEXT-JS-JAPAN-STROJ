import { configured, MODEL, dailyLimit } from '@/lib/sales/deepseek';
import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { requireAdminRole } from '@/lib/auth/adminSession';
import { ensureConversations } from '@/lib/sales/conversations';
import { ensureRequests } from '@/lib/requests';

export async function GET(request: Request) {
  const auth = requireAdminRole(request, ['admin', 'editor', 'read_only']);
  if ('response' in auth) return auth.response;
  try {
    await ensureRequests();
    const [stock, list, count, chats] = await Promise.all([
      db.execute(sql`SELECT count(*)::int AS total,
        count(*) FILTER (WHERE stock <= 0)::int AS empty,
        count(*) FILTER (WHERE stock BETWEEN 1 AND 3)::int AS low,
        count(*) FILTER (WHERE stock > 3)::int AS normal
        FROM parts WHERE deleted_at IS NULL AND is_active`),
      db.execute(sql`SELECT r.id, r.kind, r.details, r.contact, r.created_at, r.resolved_at, p.stock, p.title
        FROM shop_requests r LEFT JOIN parts p ON p.id = r.part_id AND p.is_active AND p.deleted_at IS NULL
        ORDER BY (r.resolved_at IS NOT NULL), (r.kind = 'stock' AND COALESCE(p.stock,0) > 0) DESC,
          r.created_at DESC LIMIT 100`),
      db.execute(sql`SELECT count(*)::int AS pending FROM shop_requests WHERE resolved_at IS NULL`),
      auth.role === 'read_only' ? null : ensureConversations().then(() =>
        db.execute(sql`SELECT count(*)::int AS unread FROM shop_conversations WHERE resolved_at IS NULL`)
      ).catch(()=>null),
    ]);
    return Response.json({ ...stock.rows[0], ...count.rows[0], requests: auth.role === 'read_only' ? [] : list.rows, openChats: chats?.rows[0]?.unread,
      assistant: {configured:configured(), model:MODEL, dailyLimit} }, {headers: {'Cache-Control':'private, no-store'}});
  } catch {
    return Response.json({error: 'Pregled upita trenutno nije dostupan.'}, {status: 503});
  }
}
