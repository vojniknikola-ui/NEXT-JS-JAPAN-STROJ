import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { origin } from '@/lib/parts/origin';
import { cleanBrand } from '@/lib/machines/directory';

export async function GET(request: Request) {
  const id = Number(new URL(request.url).searchParams.get('partId'));
  if (!Number.isInteger(id) || id <= 0 || id > 2147483647) return Response.json([], {status:400});
  // Rank across the catalog. Favor complementary parts for a shared model or application.
  const result = await db.execute(sql`
    WITH candidates AS (
      SELECT p.id, p.sku, p.title, p.brand, p.model, p.catalog_number AS "catalogNumber",
        p.price, p.price_with_vat AS "priceWithVAT", p.price_without_vat AS "priceWithoutVAT",
        p.currency, p.discount, p.stock, p.delivery, p.image_url AS "imageUrl",
        p.thumb_url AS "thumbUrl", p.spec_json AS "specJson",
        COALESCE(lower(nullif(trim(p.model), '')) = lower(trim(base.model)), false) AS model_match,
        COALESCE(lower(nullif(trim(p.application), '')) = lower(trim(base.application)), false) AS usage_match,
        COALESCE(lower(nullif(trim(p.brand), '')) = lower(trim(base.brand)), false) AS brand_match,
        p.category_id <> base.category_id AS complementary
      FROM parts base JOIN parts p ON p.id <> base.id
      WHERE base.id = ${id} AND base.is_active AND base.deleted_at IS NULL
        AND p.is_active AND p.deleted_at IS NULL AND p.stock > 0
    )
    SELECT * FROM candidates WHERE model_match OR usage_match OR brand_match
    ORDER BY model_match DESC, usage_match DESC, brand_match DESC, complementary DESC, id DESC LIMIT 3
  `);
  return Response.json(result.rows.map(({specJson, model_match, usage_match, ...part}) => ({
    ...part, brand: cleanBrand(part.brand as string | null, String(part.title)), originLabel: origin(typeof specJson === 'string' ? specJson : null),
    reason: model_match ? 'Isti model' : usage_match ? 'Ista primjena' : 'Isti brend',
  })));
}
