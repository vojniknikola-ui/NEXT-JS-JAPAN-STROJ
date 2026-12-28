import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { ensureCatalogSchema } from '@/lib/parts/ensureCatalogSchema';
import { db } from '@/db';
import { parts } from '@/db/schema';
import { uniqueBrands } from '@/lib/machines/directory';

export async function GET() {
  try {
    await ensureCatalogSchema();
    const brand = sql<string>`trim(${parts.brand})`;
    const rows = await db.selectDistinct({ brand }).from(parts)
      .where(and(eq(parts.isActive, true), isNull(parts.deletedAt), sql`${brand} <> ''`))
      .orderBy(asc(brand));
    return Response.json(uniqueBrands(rows.map(row => row.brand)));
  } catch {
    return Response.json({ error: 'Brendovi nisu dostupni.' }, { status: 503 });
  }
}
