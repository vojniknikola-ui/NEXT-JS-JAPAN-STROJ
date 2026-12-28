import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { requireAdminRole } from '@/lib/auth/adminSession';
import { ensureConversations } from '@/lib/sales/conversations';

function send(value:unknown,status=200) {
  return Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}});
}
const query = z.object({
  page:z.coerce.number().int().min(1).max(100000).default(1),
  status:z.enum(['all','open','done']).default('all'),
  kind:z.enum(['all','order','sourcing','quote','stock']).default('all'),
});

export async function GET(request:Request) {
  const auth = requireAdminRole(request,['admin','editor']);
  if ('response' in auth) return auth.response;
  const params = query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!params.success) return send({error:'Provjerite filtere.'},400);
  const {page,status,kind} = params.data;
  const limit = 15;
  try {
    await ensureConversations();
    const result = await db.execute(sql`
      SELECT c.id,c.kind,c.part_id,c.contact,c.details,c.transcript,c.created_at,c.resolved_at,p.stock
      FROM shop_conversations c LEFT JOIN parts p ON p.id=c.part_id AND p.is_active AND p.deleted_at IS NULL
      WHERE (${kind}::text='all' OR c.kind=${kind})
        AND (${status}::text='all' OR (c.resolved_at IS NULL)=(${status}::text='open'))
      ORDER BY (c.resolved_at IS NOT NULL),c.id DESC LIMIT ${limit+1} OFFSET ${(page-1)*limit}`);
    return send({items:result.rows.slice(0,limit),more:result.rows.length>limit});
  } catch {
    return send({error:'Razgovori trenutno nisu dostupni.'},503);
  }
}
export async function PATCH(request:Request) {
  const auth = requireAdminRole(request,['admin','editor']);
  if ('response' in auth) return auth.response;
  if (request.headers.get('sec-fetch-site')==='cross-site') return send({ok:false},403);
  const body = z.object({id:z.number().int().positive().max(2147483647),done:z.boolean()})
    .safeParse(await request.json().catch(()=>null));
  if (!body.success) return send({ok:false},400);
  try {
    await ensureConversations();
    const result = await db.execute(sql`UPDATE shop_conversations
      SET resolved_at = CASE WHEN ${body.data.done}::boolean THEN now() ELSE NULL END
      WHERE id=${body.data.id} RETURNING id`);
    return result.rows.length ? send({ok:true}) : send({ok:false},404);
  } catch { return send({ok:false},503); }
}
