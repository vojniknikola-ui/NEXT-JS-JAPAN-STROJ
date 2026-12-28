import { sql } from 'drizzle-orm';
import { db } from '@/db';

export async function GET() {
  try {
    const result = await db.execute(sql`SELECT DISTINCT trim(brand) AS brand, trim(model) AS model
      FROM parts WHERE is_active AND deleted_at IS NULL
        AND length(trim(brand)) BETWEEN 1 AND 80 AND length(trim(model)) BETWEEN 1 AND 80
      ORDER BY 1,2 LIMIT 1500`);
    return Response.json(result.rows,{headers:{'Cache-Control':'public, max-age=60, s-maxage=120'}});
  } catch {
    return Response.json([],{status:503,headers:{'Cache-Control':'no-store'}});
  }
}
