import { requireAdminRole } from '@/lib/auth/adminSession';

export const send = (value: unknown, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'private, no-store' } });
export const fail = (error: string, status = 400) => send({ error }, status);

type Context = { params: Promise<{ id?: string }> };
// Only the admin role may use the agent. Editors keep the regular form.
export const admin = (work: (request: Request, id: number) => Promise<Response>) => async (request: Request, context?: Context) => {
  const auth = requireAdminRole(request, ['admin']);
  if ('response' in auth) return auth.response;
  if (request.headers.get('sec-fetch-site') === 'cross-site') return fail('Otvorite unos iz administracije.', 403);
  const given = (await context?.params)?.id;
  const id = Number(given ?? 0);
  if (given !== undefined && !(Number.isSafeInteger(id) && id > 0 && id <= 2147483647)) return fail('Nacrt ne postoji.', 404);
  try {
    return await work(request, id);
  } catch (error) {
    console.error('intake request failed', error instanceof Error ? error.message : error);
    return fail('Unos trenutno nije dostupan. Pokušajte ponovo.', 503);
  }
};
export const gone = () => fail('Nacrt više ne postoji ili je već dodan u katalog.', 404);
