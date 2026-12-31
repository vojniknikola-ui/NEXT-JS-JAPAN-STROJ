import { z } from 'zod';

const field = (max = 100) => z.union([z.string(), z.number()]).nullish().catch(null)
  .transform(value => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max));
export const line = z.object({
  title: field(200), sku: field(64), catalogNumber: field(), brand: field(), model: field(),
  application: field(500), description: field(2000),
  specs: z.array(field(255)).nullish().catch(null).transform(list => (list ?? []).filter(Boolean).slice(0, 7)),
  category: field(120), origin: field(20),
  // Quantity is copied to stock for checking. The purchase cost is shown to the admin and never saved on the part.
  quantity: field(40), cost: field(60), price: field(40), priceWithoutVat: z.boolean().catch(false).default(false),
  unsure: z.array(z.string()).catch([]).default([]), warning: field(300),
}).refine(value => value.title || value.sku || value.catalogNumber);
export type Line = z.infer<typeof line>;

export const result = z.object({
  items: z.array(line).min(1).max(30), partial: z.boolean().catch(false).default(false),
  // Every marking on the label as printed, and what each photo shows.
  text: z.string().catch('').default(''), photos: z.array(z.string()).catch([]).default([]),
});
export type Reading = z.infer<typeof result>;

// Rows pasted from Excel: SKU, name, make, model, OEM number, quantity, purchase cost.
export function manual(text: string): Line[] {
  return z.array(line).min(1).max(30).parse(text.trim().split(/\r?\n/).filter(row => row.trim()).map(row => {
    const [sku, title, brand, model, catalogNumber, quantity, cost, ...extra] = row.split(/[;\t]/);
    if (!title?.trim() || extra.some(value => value.trim())) throw Error('format');
    return { sku, title, brand, model, catalogNumber, quantity, cost };
  }));
}
