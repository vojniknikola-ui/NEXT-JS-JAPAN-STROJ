import { recommend, reply, researchKey, salesState } from '@/lib/sales/dialogue';
import { sensitive } from '@/lib/sales/deepseek';
import { findByNumbers } from '@/lib/sales/catalog';
import { research } from '@/lib/sales/research';
import { limiter, read } from '@/lib/sales/limits';

export const maxDuration = 60;
const allowed = limiter(6);
const send = (body: unknown, status = 200) => Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site' || !request.headers.get('content-type')?.startsWith('application/json'))
    return send({error:'Za razgovor otvorite JapanStroj.'},403);
  if (!allowed(request)) return send({error:'Kratka pauza. Pokušajte ponovo za minutu ili nazovite prodaju.'},429);
  const body = await read(request).catch(() => null);
  const valid = salesState.safeParse(body && typeof body === 'object' ? (body as {state?: unknown}).state : null);
  if (!valid.success || !researchKey(valid.data)) return send({error:'Navedite dio i model stroja.'},400);
  const state = {...valid.data, researched: researchKey(valid.data)};
  const described = [state.part,state.detail,state.place,state.look].filter(Boolean).join(' ');
  const picks = sensitive(described) ? [] : await research(state,request.signal).catch(() => []);
  const numbers = picks.flatMap(p => [p.number, ...(p.alternatives ?? []).map(a => a.split(' ').at(-1) ?? '')]);
  const products = await findByNumbers(numbers).catch(() => []);
  const found = recommend(state,picks,products);
  if (found) return send(found);
  const next = reply(state,{intent:'search'},[],'deepseek');
  return send({...next,message:`Ni na internetu zasad nisam našao pouzdanu oznaku. ${next.message}`});
}
