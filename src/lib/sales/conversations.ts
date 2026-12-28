import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { CartError, checkCart } from '@/lib/checkout';
import { unitCents } from '@/lib/pricing';
import type { SalesLead } from './contact';

let ready:Promise<unknown> | undefined;
export function ensureConversations() {
  return ready ??= db.execute(sql`CREATE TABLE IF NOT EXISTS shop_conversations (
    id serial PRIMARY KEY,
    kind text NOT NULL CHECK(kind IN ('order','sourcing','quote','stock')),
    part_id integer,
    contact text NOT NULL,
    details text NOT NULL,
    transcript jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    resolved_at timestamptz
  )`).catch(error => { ready = undefined; throw error; });
}

async function summary(lead:SalesLead) {
  if (lead.kind==='order') {
    const {cartItems,cartTotal} = await checkCart([{part:{id:lead.partId},quantity:lead.quantity}]);
    const {part} = cartItems[0];
    if (unitCents(part)!==lead.unitCents || part.catalogNumber!==lead.code || part.name!==lead.name)
      throw new CartError('Dio ili cijena su se promijenili. Ponovo otvorite artikal i provjerite podatke.');
    return [
      [part.name,part.catalogNumber,part.brand,part.model].filter(Boolean).join(' · '),
      `${lead.quantity} kom. × ${(lead.unitCents/100).toFixed(2)} BAM = ${cartTotal.toFixed(2)} BAM s PDV-om, bez dostave`,
    ].join('\n');
  }
  if (lead.kind==='sourcing') return [lead.part,lead.machine,`${lead.quantity} kom.`,lead.notes].filter(Boolean).join('\n');
  return lead.details;
}

export async function saveConversation(lead:SalesLead) {
  const {kind,partId,contact,transcript} = lead;
  try {
    const details = await summary(lead);
    await ensureConversations();
    const result = await db.execute(sql`
      INSERT INTO shop_conversations (kind,part_id,contact,details,transcript)
      SELECT ${kind},${partId ?? null}::integer,${contact},${details},${JSON.stringify(transcript)}::jsonb
      WHERE (${kind}::text <> 'stock' OR EXISTS (
        SELECT 1 FROM parts WHERE id=${partId ?? null}::integer AND stock<=0 AND is_active AND deleted_at IS NULL
      )) AND NOT EXISTS (
        SELECT 1 FROM shop_conversations WHERE contact=${contact} AND kind=${kind}
          AND details=${details} AND part_id IS NOT DISTINCT FROM ${partId ?? null}::integer
          AND resolved_at IS NULL AND created_at > now() - interval '5 minutes'
      ) RETURNING id`);
    if (!result.rows.length) return Response.json({error:'Provjerite dostupnost ili već poslani upit.'},{status:409});
    return Response.json({ok:true},{status:201});
  } catch (error) {
    if (error instanceof CartError) return Response.json({error:error.message},{status:409});
    return Response.json({error:'Slanje nije potvrđeno. Pokušajte ponovo ili nazovite prodaju.'},{status:503});
  }
}
