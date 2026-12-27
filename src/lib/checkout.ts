import { and, eq, inArray, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { parts } from '@/db/schema';
import { Availability, type CartItem } from '@/types';
import { available, orderable, totalPrice, unitCents } from '@/lib/pricing';

const cartSchema = z.array(z.object({
  part: z.object({ id: z.number().int().positive().max(2147483647) }),
  quantity: z.number().int().positive().max(2147483647),
})).min(1).max(200);

export const saleColumns = {
  id: parts.id, sku: parts.sku, title: parts.title, brand: parts.brand, model: parts.model,
  catalogNumber: parts.catalogNumber, price: parts.price, stock: parts.stock, delivery: parts.delivery,
  priceWithVAT: parts.priceWithVAT, priceWithoutVAT: parts.priceWithoutVAT, discount: parts.discount,
  currency: parts.currency, imageUrl: parts.imageUrl, thumbUrl: parts.thumbUrl, application: parts.application,
};

export function asSparePart(row: Pick<typeof parts.$inferSelect, keyof typeof saleColumns>): CartItem['part'] {
  return {
    id: row.id, name: row.title, currency: row.currency, stock: row.stock, model: row.model ?? '', brand: row.brand ?? '',
    catalogNumber: row.catalogNumber || row.sku, application: row.application ?? '',
    priceWithVAT: Number(row.priceWithVAT ?? row.price), priceWithoutVAT: Number(row.priceWithoutVAT ?? row.price),
    discount: Number(row.discount ?? 0), imageUrl: row.imageUrl ?? '', thumbUrl: row.thumbUrl ?? undefined,
    delivery: row.delivery === 'available' ? Availability.Available : row.delivery === '15_days' ? Availability.FifteenDays : Availability.OnRequest,
    technicalSpecs: { spec1: '', spec2: '', spec3: '', spec4: '', spec5: '', spec6: '', spec7: '' },
  };
}

export class CartError extends Error {}
export async function checkCart(input: unknown, mode: 'order' | 'restore' = 'order') {
  const parsed = cartSchema.safeParse(input);
  if (!parsed.success) throw new CartError('Provjerite stavke i količine u košarici.');
  const ids = parsed.data.map(({part}) => part.id);
  if (new Set(ids).size !== ids.length) throw new CartError('Dio je više puta u košarici. Objedinite količine.');
  const rows = await db.select(saleColumns).from(parts).where(and(inArray(parts.id, ids), eq(parts.isActive, true), isNull(parts.deletedAt)));
  const products = new Map(rows.map(row => [row.id, row]));
  const cartItems: CartItem[] = parsed.data.map(({ part, quantity }, index) => {
    const row = products.get(part.id);
    if (!row && mode === 'restore' && Array.isArray(input)) {
      // Keep unavailable rows visible for removal, but never allow checkout.
      return { quantity, part: { ...input[index].part, stock: 0 } };
    }
    if (!row) throw new CartError('Jedan dio više nije u ponudi. Uklonite ga iz košarice.');
    if (mode === 'order' && quantity > available(row)) throw new CartError(`${row.title} — na stanju ${available(row)} kom. Promijenite količinu ili zatražite ponudu.`);
    if (mode === 'order' && !orderable(row)) throw new CartError(`Za dio „${row.title}“ zatražite ponudu.`);
    return { quantity, part: asSparePart(row) };
  });
  const cartTotal = totalPrice(cartItems);
  if (mode === 'order' && (cartTotal <= 0 || cartTotal > 99999999.99)) throw new CartError('Za ovaj iznos zatražite posebnu ponudu.');
  return { cartItems, cartTotal };
}

export function samePrices(old: CartItem[], fresh: CartItem[]) {
  return old.length === fresh.length && fresh.every(({part, quantity}, i) =>
    old[i].part.id === part.id && old[i].quantity === quantity && unitCents(old[i].part) === unitCents(part));
}
