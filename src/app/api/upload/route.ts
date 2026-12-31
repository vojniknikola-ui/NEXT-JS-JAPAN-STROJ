import { del } from "@vercel/blob";
import { requireAdminRole } from "@/lib/auth/adminSession";
import { storeImage } from "@/lib/images";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const auth = requireAdminRole(req, ["admin", "editor"]);
  if ("response" in auth) return auth.response;

  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return new Response("file missing", { status: 400 });

  return Response.json(await storeImage(Buffer.from(await file.arrayBuffer())));
}

export async function DELETE(req: Request) {
  const auth = requireAdminRole(req, ["admin", "editor"]);
  if ("response" in auth) return auth.response;

  try {
    const payload = (await req.json().catch(() => ({}))) as { url?: string };
    const imageUrl = payload.url?.trim();
    if (!imageUrl) {
      return Response.json({ error: "URL slike je obavezan." }, { status: 400 });
    }

    await del(imageUrl);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Error deleting blob image:", error);
    return Response.json(
      { error: "Brisanje slike na serveru nije uspjelo." },
      { status: 500 }
    );
  }
}
