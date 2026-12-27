import type { CartItem } from '@/types';

type Amount = number | string | null | undefined;
export type Priced = { price?: Amount; priceWithVAT?: Amount; discount?: Amount };
export const FREE_SHIPPING = 500;

// Round each discounted unit once, to the nearest fening, before multiplying.
export function unitCents(part: Priced): number {
  const base = Math.round(Number(part.priceWithVAT ?? part.price ?? 0) * 100);
  const rate = Math.round(Number(part.discount ?? 0) * 100);
  if (!Number.isSafeInteger(base) || base < 0 || !Number.isFinite(rate) || rate < 0 || rate > 10000) return 0;
  return Math.floor((base * (10000 - rate) + 5000) / 10000);
}
export const unitPrice = (part: Priced) => unitCents(part) / 100;
export const linePrice = ({ part, quantity }: CartItem) => unitCents(part) * quantity / 100;
export const totalPrice = (items: CartItem[]) =>
  items.reduce((sum, item) => sum + unitCents(item.part) * item.quantity, 0) / 100;
export const savings = (items: CartItem[]) =>
  items.reduce((sum, {part, quantity}) => sum + (Math.round(part.priceWithVAT * 100) - unitCents(part)) * quantity, 0) / 100;
export function available(part: { stock?: number | null }) {
  return Number.isSafeInteger(part.stock) ? Math.max(0, part.stock ?? 0) : 0;
}
export function orderable(part: Priced & { currency?: string }) {
  return unitCents(part) > 0 && (part.currency ?? 'BAM') === 'BAM';
}
