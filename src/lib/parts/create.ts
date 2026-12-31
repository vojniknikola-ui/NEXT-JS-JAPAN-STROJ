import { eq } from "drizzle-orm";
import { db } from "@/db";
import { partImages, parts } from "@/db/schema";
import { partCreateSchema } from "@/lib/validation";
import { refreshCatalog } from "@/lib/parts/store";
import { ensureCatalogSchema, ensureCategoryRecord } from "@/lib/parts/ensureCatalogSchema";
import { buildAdditionalImageRows, buildPartMutationValues, canWriteParts } from "@/lib/parts/buildPartMutationValues";

function createDbErrorResponse(error: unknown): Response {
  const errorWithCause = error as Error & { cause?: unknown };
  const rootCause =
    typeof errorWithCause?.cause === "object" && errorWithCause.cause !== null
      ? (errorWithCause.cause as {
          code?: unknown;
          message?: unknown;
          detail?: unknown;
          constraint?: unknown;
        })
      : null;

  const messageParts: string[] = [];
  messageParts.push(error instanceof Error ? error.message : String(error));
  if (typeof rootCause?.message === "string") messageParts.push(rootCause.message);
  if (typeof rootCause?.detail === "string") messageParts.push(rootCause.detail);
  if (typeof rootCause?.constraint === "string") messageParts.push(rootCause.constraint);
  const message = messageParts.join(" ");

  const code =
    typeof rootCause?.code === "string"
      ? rootCause.code
      : typeof error === "object" &&
          error !== null &&
          "code" in error &&
          typeof (error as { code?: unknown }).code === "string"
        ? (error as { code: string }).code
      : "";

  if (code === "23505" || /parts_sku_idx|duplicate key|already exists|unique/i.test(message)) {
    return Response.json(
      {
        error: "SKU već postoji. Unesite jedinstven SKU.",
        fieldErrors: { sku: ["SKU već postoji."] },
        formErrors: [],
      },
      { status: 409 }
    );
  }

  if (
    code === "23503" ||
    /foreign key|category_id_fkey|is not present in table "categories"|violates foreign key constraint/i.test(message)
  ) {
    return Response.json(
      {
        error: "Odabrana kategorija ne postoji.",
        fieldErrors: { categoryId: ["Odabrana kategorija ne postoji."] },
        formErrors: [],
      },
      { status: 400 }
    );
  }

  console.error("Error creating part:", error);
  return Response.json(
    {
      error: "Greška pri spremanju dijela. Pokušajte ponovo.",
      detail: message || undefined,
    },
    { status: 500 }
  );
}

// Used by the admin form and by the drafts the agent prepares.
export async function createPart(json: unknown): Promise<Response> {
  const schemaState = await ensureCatalogSchema();
  if (!canWriteParts(schemaState)) {
    return Response.json(
      {
        error: "Tabela dijelova nije spremna za spremanje.",
        detail: "Produkcijska baza nema potpunu parts šemu. Pokrenite migracije za bazu.",
      },
      { status: 500 }
    );
  }

  const parsed = partCreateSchema.safeParse(json);
  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    const firstFieldError = Object.values(flattened.fieldErrors).flat().find(Boolean);
    const firstFormError = flattened.formErrors[0];
    const errorMessage = firstFieldError || firstFormError || "Neispravni podaci za unos dijela";
    return Response.json(
      {
        error: errorMessage,
        fieldErrors: flattened.fieldErrors,
        formErrors: flattened.formErrors,
      },
      { status: 400 }
    );
  }

  let insertedId: number | undefined;
  try {
    const category = await ensureCategoryRecord({
      fallbackId: parsed.data.categoryId,
      slug: parsed.data.categorySlug,
      name: parsed.data.categoryName,
    });

    if (!category) {
      return Response.json(
        {
          error: "Odabrana kategorija ne postoji.",
          fieldErrors: { categoryId: ["Odabrana kategorija ne postoji."] },
          formErrors: [],
        },
        { status: 400 }
      );
    }

    const normalizedImageUrl = parsed.data.imageUrl ? parsed.data.imageUrl : null;
    const normalizedThumbUrl = parsed.data.thumbUrl ? parsed.data.thumbUrl : null;
    const normalizedBlurData = parsed.data.blurData ? parsed.data.blurData : null;
    const insertValues = buildPartMutationValues(schemaState, {
      ...parsed.data,
      categoryId: category.id,
      imageUrl: normalizedImageUrl,
      thumbUrl: normalizedThumbUrl,
      blurData: normalizedBlurData,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const [insertedPart] = await db
      .insert(parts)
      .values(insertValues as typeof parts.$inferInsert)
      .returning({ id: parts.id });

    insertedId = insertedPart?.id;

    if (insertedId && parsed.data.additionalImages && parsed.data.additionalImages.length > 0) {
      const galleryRows = buildAdditionalImageRows(
        schemaState,
        insertedId,
        parsed.data.additionalImages
      );

      if (galleryRows.length > 0) {
        try {
          await db.insert(partImages).values(galleryRows);
        } catch (galleryError) {
          // Best-effort rollback for the freshly created part when gallery insert fails.
          try {
            await db.delete(parts).where(eq(parts.id, insertedId));
          } catch (rollbackError) {
            console.warn("Part rollback after gallery insert failure did not complete:", rollbackError);
          }
          throw galleryError;
        }
      }
    }
  } catch (error) {
    return createDbErrorResponse(error);
  }

  refreshCatalog();

  return Response.json({ id: insertedId }, { status: 201 });
}
