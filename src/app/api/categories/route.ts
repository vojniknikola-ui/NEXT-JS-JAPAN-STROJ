import { requireAdminRole } from "@/lib/auth/adminSession";
import { getCatalogCategories } from "@/lib/parts/categories";
import {
  ensureCatalogSchema,
  ensureCategoryRecord,
} from "@/lib/parts/ensureCatalogSchema";

export const runtime = 'nodejs';

export async function GET() {
  try {
    return Response.json(await getCatalogCategories(), {
      headers: {
        'Cache-Control': 's-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    console.error("Error loading categories:", error);
    return Response.json([], {
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  }
}

export async function POST(req: Request) {
  const auth = requireAdminRole(req, ["admin", "editor"]);
  if ("response" in auth) return auth.response;

  await ensureCatalogSchema();
  const payload = (await req.json().catch(() => ({}))) as {
    name?: string;
    slug?: string;
  };

  const name = payload.name?.trim();
  const slug = payload.slug?.trim();

  if (!name && !slug) {
    return Response.json(
      { error: "Naziv kategorije je obavezan." },
      { status: 400 }
    );
  }

  const category = await ensureCategoryRecord({ name, slug });

  if (!category) {
    return Response.json(
      { error: "Kategorija nije mogla biti sačuvana." },
      { status: 500 }
    );
  }

  return Response.json(category, { status: 201 });
}
