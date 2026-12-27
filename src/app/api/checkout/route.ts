import { CartError, checkCart } from '@/lib/checkout';

export async function POST(request: Request) {
  try {
    const result = await checkCart(await request.json());
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof CartError) return Response.json({ error: error.message }, { status: 409 });
    return Response.json({ error: 'Provjera zaliha nije uspjela. Pokušajte ponovo.' }, { status: 503 });
  }
}
