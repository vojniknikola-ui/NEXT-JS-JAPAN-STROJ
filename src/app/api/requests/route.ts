import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { ensureRequests } from '@/lib/requests';
import { requireAdminRole } from '@/lib/auth/adminSession';

import { contactField, salesLead } from '@/lib/sales/contact';
import { saveConversation } from '@/lib/sales/conversations';
import { limiter, read } from '@/lib/sales/limits';

const allowed = limiter(10);
const requestSchema = z.object({
  kind: z.enum(['quote', 'stock']),
  partId: z.number().int().positive().max(2147483647).optional(),
  details: z.string().trim().min(2).max(600),
  contact: contactField,
});

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site' || !request.headers.get('content-type')?.startsWith('application/json'))
    return Response.json({error:'Otvorite obrazac na JapanStroju.'},{status:403});
  if (!allowed(request)) return Response.json({error:'Pokušajte ponovo za minutu.'},{status:429});
  const body = await read(request,128*1024).catch(() => null);
  if (body && typeof body==='object' && 'transcript' in body) {
    const lead = salesLead.safeParse(body);
    if (!lead.success) return Response.json({error:'Provjerite kontakt i podatke o dijelu. Nemojte slati lozinke ili ključeve.'},{status:400});
    return saveConversation(lead.data);
  }
  const valid = requestSchema.safeParse(body);
  if (!valid.success || (valid.data.kind === 'stock' && !valid.data.partId)) {
    return Response.json({ error: 'Unesite opis dijela i ispravan telefon ili email.' }, {status: 400});
  }
  const {kind, partId, details, contact} = valid.data;
  try {
    await ensureRequests();
    const result = await db.execute(sql`
      INSERT INTO shop_requests (kind, part_id, details, contact)
      SELECT ${kind}, ${partId ?? null}::integer, ${details}, ${contact}
      WHERE (${kind}::text = 'quote' OR EXISTS (
        SELECT 1 FROM parts WHERE id = ${partId ?? null}::integer AND is_active AND deleted_at IS NULL AND stock <= 0
      )) AND NOT EXISTS (
        SELECT 1 FROM shop_requests WHERE contact = ${contact} AND kind = ${kind}
        AND details = ${details} AND part_id IS NOT DISTINCT FROM ${partId ?? null}::integer
        AND resolved_at IS NULL AND created_at > now() - interval '5 minutes'
      ) RETURNING id`);
    if (!result.rows.length) return Response.json({error: 'Provjerite dostupnost ili već poslani upit.'}, {status: 409});
    return Response.json({ok: true}, {status: 201});
  } catch {
    return Response.json({error: 'Upit nije potvrđen. Pokušajte ponovo ili pošaljite poruku.'}, {status: 503});
  }
}

export async function PATCH(request: Request) {
  const auth = requireAdminRole(request, ['admin', 'editor']);
  if ('response' in auth) return auth.response;
  const body = z.object({id: z.number().int().positive(), done: z.boolean()}).safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({error: 'Neispravan upit.'}, {status: 400});
  const result = await db.execute(sql`UPDATE shop_requests
    SET resolved_at = CASE WHEN ${body.data.done}::boolean THEN now() ELSE NULL END
    WHERE id = ${body.data.id} RETURNING id`);
  return Response.json({ok: !!result.rows.length}, {status: result.rows.length ? 200 : 404});
}
