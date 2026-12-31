import { z } from 'zod';

// Shared by the server and the admin screen. No database or AI code here.
export const specKeys = ['spec1', 'spec2', 'spec3', 'spec4', 'spec5', 'spec6', 'spec7'] as const;
const text = (max: number) => z.string().max(max);
const spec = text(255);

export const draftFields = z.object({
  title: text(200), brand: text(100), model: text(100), catalogNumber: text(100), sku: text(64),
  application: text(500), description: text(2000),
  priceWithVAT: z.number().min(0).max(9999999).nullable(), stock: z.number().int().min(0).max(999999).nullable(),
  categoryId: z.number().int().positive().max(2147483647),
  delivery: z.enum(['available', '15_days', 'on_request']), partOrigin: z.enum(['', 'original', 'replacement']),
  spec1: spec, spec2: spec, spec3: spec, spec4: spec, spec5: spec, spec6: spec, spec7: spec,
}).partial();
export type Fields = z.infer<typeof draftFields>;
export type FieldName = keyof Fields;

// Where a value came from. The agent never changes a field marked "user".
export type Source = 'photo' | 'note' | 'web' | 'guess' | 'user';
export type Sources = Partial<Record<FieldName, Source>>;

export type DraftImage = {
  id: number; kind: 'photo' | 'web' | 'document'; url: string; thumbUrl: string | null; blurData: string | null;
  pageUrl: string | null; title: string | null; position: number | null;
};
export type Match = { id: number; sku: string; title: string; stock: number; deleted: boolean };
export type Info = {
  check?: FieldName[]; warning?: string; cost?: string; label?: string; error?: string; hint?: string;
  pages?: { title: string; url: string }[]; matches?: Match[]; many?: boolean; partial?: boolean;
};
export type Draft = {
  id: number; rev: number; status: 'reading' | 'ready' | 'failed' | 'adding' | 'added'; step: string | null; note: string;
  fields: Fields; sources: Sources; info: Info; images: DraftImage[]; partId: number | null; createdAt: string;
};
export const MAX_ON_PART = 5;

// "1.250,50 KM" is 1250.5. A separator followed by one or two last digits is the decimal one.
export function amount(value: string): number | null {
  const raw = value.match(/\d[\d.,\s]*/)?.[0].replace(/\s/g, '').replace(/[.,]+$/, '');
  if (!raw) return null;
  const [, whole, cents] = raw.match(/^(.*?)(?:[.,](\d{1,2}))?$/)!;
  const number = Number(`${whole.replace(/[.,]/g, '')}.${cents ?? 0}`);
  return Number.isFinite(number) ? number : null;
}

export function missing(draft: Pick<Draft, 'images'>, fields: Fields) {
  return [
    !fields.priceWithVAT && 'cijena', !fields.stock && 'zaliha',
    !draft.images.some(image => image.position !== null) && 'slika',
  ].filter((name): name is string => Boolean(name));
}
