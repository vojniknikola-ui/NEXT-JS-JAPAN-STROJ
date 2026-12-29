import { cache } from 'react';
import { unstable_cache, revalidatePath, revalidateTag } from 'next/cache';
import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';
import { db, withRetry } from '@/db';
import { categories, partImages, parts } from '@/db/schema';
import { cleanBrand, machineKey } from '@/lib/machines/directory';
import { origin } from './origin';
import { slug } from './naming';

const TAG = 'parts';
const visible = and(eq(parts.isActive, true), isNull(parts.deletedAt));

const loadCatalog = unstable_cache(async () => withRetry(async () => {
  const rows = await db.select({
    id: parts.id, sku: parts.sku, title: parts.title, brand: parts.brand, model: parts.model, catalogNumber: parts.catalogNumber,
    application: parts.application, delivery: parts.delivery, price: parts.price, priceWithoutVAT: parts.priceWithoutVAT,
    priceWithVAT: parts.priceWithVAT, discount: parts.discount, currency: parts.currency, stock: parts.stock, categoryId: parts.categoryId,
    imageUrl: parts.imageUrl, thumbUrl: parts.thumbUrl, isActive: parts.isActive, specJson: parts.specJson,
    category: sql<string>`COALESCE(${categories.name}, '')`, updated: sql<string | null>`${parts.updatedAt}::text`,
  }).from(parts).leftJoin(categories, eq(parts.categoryId, categories.id)).where(visible).orderBy(desc(parts.id));
  return rows.map(({ specJson, ...row }) => ({
    ...row, originLabel: origin(specJson), brand: cleanBrand(row.brand, row.title), model: row.model?.trim() ?? '', catalogNumber: row.catalogNumber?.trim() ?? '',
  }));
}, 2, 300), ['catalog-v1'], { revalidate: 300, tags: [TAG] });

export type CatalogPart = Awaited<ReturnType<typeof loadCatalog>>[number];

// Null means "not known": pages then let the browser load the list, as they did before.
export const catalogParts = cache(async (): Promise<CatalogPart[] | null> => {
  if (!process.env.DATABASE_URL) return null;
  try {
    return await loadCatalog();
  } catch (error) {
    console.error('Catalog is not available:', error instanceof Error ? error.message : error);
    return null;
  }
});

// Undefined without a database, null when there is no such part. A failed query throws, so the last good page stays up.
export const partById = cache(async (id: number) => {
  if (!process.env.DATABASE_URL) return undefined;
  return withRetry(async () => {
    const [row] = await db.select().from(parts).where(and(eq(parts.id, id), visible)).limit(1);
    if (!row) return null;
    const images = await db.select({ url: partImages.url, thumbUrl: partImages.thumbUrl, blurData: partImages.blurData })
      .from(partImages).where(eq(partImages.partId, id)).orderBy(asc(partImages.order));
    const { createdAt, updatedAt, deletedAt, ...part } = row;
    void createdAt; void updatedAt; void deletedAt;
    return { ...part, images, brand: cleanBrand(part.brand, part.title), model: part.model?.trim() ?? '', catalogNumber: part.catalogNumber?.trim() ?? '' };
  }, 2, 300);
});

export type ModelGroup = { name: string; slug: string; parts: CatalogPart[] };
export type BrandGroup = ModelGroup & { models: ModelGroup[] };

function group(items: CatalogPart[], field: 'brand' | 'model'): ModelGroup[] {
  const groups = new Map<string, ModelGroup>();
  for (const part of items) {
    const name = part[field];
    const key = machineKey(name);
    if (!key) continue;
    const current = groups.get(key);
    if (current) current.parts.push(part);
    else groups.set(key, { name, slug: slug(name), parts: [part] });
  }
  return [...groups.values()].sort((a, b) => b.parts.length - a.parts.length || a.name.localeCompare(b.name, 'bs', { numeric: true }));
}

export async function brandGroups(): Promise<BrandGroup[] | null> {
  const items = await catalogParts();
  return items && group(items, 'brand').map(brand => ({ ...brand, models: group(brand.parts, 'model') }));
}

export function refreshCatalog() {
  revalidateTag(TAG, { expire: 0 });
  revalidatePath('/', 'layout');
}
