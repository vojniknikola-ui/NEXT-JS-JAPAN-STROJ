import { asc, isNull } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { CATALOG_CATEGORIES, resolveCanonicalCatalogCategory } from "@/lib/parts/catalogCategories";
import { ensureCatalogSchema } from "@/lib/parts/ensureCatalogSchema";

// Built-in categories first, each once, then the ones added in the admin.
export async function getCatalogCategories() {
  await ensureCatalogSchema();
  const data = await db.select().from(categories).where(isNull(categories.deletedAt)).orderBy(asc(categories.name));

  const canonicalRows = new Map<string, (typeof data)[number]>();
  const extraRows: (typeof data)[number][] = [];
  for (const row of data) {
    const canonical = resolveCanonicalCatalogCategory(row.slug, row.name);
    if (!canonical) extraRows.push(row);
    else if (!canonicalRows.has(canonical.slug)) canonicalRows.set(canonical.slug, { ...row, name: canonical.name, slug: canonical.slug });
  }

  return [
    ...CATALOG_CATEGORIES.map((category) => canonicalRows.get(category.slug)).filter((row) => row !== undefined),
    ...extraRows,
  ];
}
