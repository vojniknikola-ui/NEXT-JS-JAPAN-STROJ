import { after } from 'next/server';
import { admin, fail, send } from '@/lib/intake/http';
import { specKeys } from '@/lib/intake/fields';
import { claimForAdding, clearAdded, markAdded, releaseDraft } from '@/lib/intake/store';
import { getCatalogCategories } from '@/lib/parts/categories';
import { createPart } from '@/lib/parts/create';
import { normalizeSku } from '@/lib/parts/naming';

export const runtime = 'nodejs';

export const POST = admin(async (request, id) => {
  const { visible = true } = await request.json().catch(() => ({})) as { visible?: boolean };
  const draft = await claimForAdding(id);
  if (!draft) return fail('Nacrt je već dodan ili se upravo dodaje na drugom uređaju.', 409);
  try {
    const { fields } = draft;
    const category = (await getCatalogCategories()).find(item => item.id === fields.categoryId);
    const [main, ...extra] = draft.images.filter(image => image.position !== null && image.kind !== 'document')
      .map(({ url, thumbUrl, blurData }) => ({ url, thumbUrl: thumbUrl ?? undefined, blurData: blurData ?? undefined }));
    const price = fields.priceWithVAT ?? 0;
    // The same checks as the regular form.
    const response = !category ? fail('Odaberite kategoriju.') : await createPart({
      ...Object.fromEntries(specKeys.map(key => [key, fields[key]])),
      sku: normalizeSku(fields.sku ?? ''), title: fields.title?.trim() ?? '', brand: fields.brand, model: fields.model,
      catalogNumber: fields.catalogNumber, application: fields.application, description: fields.description, delivery: fields.delivery,
      price, priceWithVAT: price, priceWithoutVAT: Math.round(price / 1.17 * 100) / 100, stock: fields.stock ?? 0, currency: 'BAM',
      categoryId: category.id, categorySlug: category.slug, categoryName: category.name,
      imageUrl: main?.url, thumbUrl: main?.thumbUrl, blurData: main?.blurData, additionalImages: extra,
      specJson: fields.partOrigin ? JSON.stringify({ partOrigin: fields.partOrigin }) : undefined, isActive: visible !== false,
    });
    if (!response.ok) { await releaseDraft(id); return response; }
    const { id: partId } = await response.json() as { id: number };
    await markAdded(id, partId);
    after(() => clearAdded(id).catch(error => console.warn('intake clean-up failed', error instanceof Error ? error.message : error)));
    return send({ id: partId }, 201);
  } catch (error) {
    await releaseDraft(id).catch(() => undefined);
    throw error;
  }
});
