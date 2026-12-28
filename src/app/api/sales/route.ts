import { mentionedMachine } from '@/lib/machines/directory';
import { advance, compact, guided, input, question, reply, type Plan, type State } from '@/lib/sales/dialogue';
import { interpret, sensitive } from '@/lib/sales/deepseek';
import { findProducts } from '@/lib/sales/catalog';

const clients = new Map<string, {until:number; count:number}>();
function allowed(request: Request) {
  const ip = (request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim().slice(0,64);
  const now = Date.now();
  const recent = clients.get(ip);
  if (recent && recent.until > now) return ++recent.count <= 18;
  if (clients.size >= 4096) {
    for (const [key,entry] of clients) if (entry.until <= now) clients.delete(key);
    if (clients.size >= 4096) return false;
  }
  clients.set(ip,{until:now+60000,count:1});
  return true;
}

function send(body: unknown, status = 200) {
  return Response.json(body, {status,headers:{'Cache-Control':'private, no-store'}});
}
async function read(request: Request) {
  if (Number(request.headers.get('content-length')) > 4096) return;
  const reader = request.body?.getReader();
  if (!reader) return;
  const buffer = new Uint8Array(4096);
  let offset = 0;
  while (true) {
    const {done,value} = await reader.read();
    if (done) break;
    if (offset+value.length > buffer.length) { await reader.cancel(); return; }
    buffer.set(value,offset);
    offset += value.length;
  }
  return JSON.parse(new TextDecoder().decode(buffer.subarray(0,offset)));
}

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site' || !request.headers.get('content-type')?.startsWith('application/json'))
    return send({error:'Za razgovor otvorite JapanStroj.'},403);
  if (!allowed(request)) return send({error:'Kratka pauza. Pokušajte ponovo za minutu ili nazovite prodaju.'},429);
  const valid = input.safeParse(await read(request).catch(() => null));
  if (!valid.success) return send({error:'Unesite poruku do 500 znakova.'},400);
  const {message, state, productId, machine, choice} = valid.data;
  const localCode = !/^sk-/i.test(message) && /^(?=.*\d)(?=.*[a-z])[a-z0-9./-]{3,60}$/i.test(message);
  const numericCode = state.awaiting === 'code' && /^\d{4,25}$/.test(message);
  if (sensitive(message) && !localCode && !numericCode) {
    return send({state,mode:'guided',products:[],suggestions:[],offer:true,
      message:'Radi privatnosti u razgovoru koristite samo oznake dijela i stroja. Kontakt unesite u obrazac za ponudu.'});
  }
  const ai = productId || machine || choice ? undefined : await interpret(message,state,request.signal);
  const plan: Plan = productId || machine || choice
    ? {intent:'search', ...machine, choice} : ai || guided(message,state);
  const known = ai && mentionedMachine(message);
  if (known) {
    plan.brand = known.machine.brand;
    plan.model = known.machine.model;
    if (plan.code && compact(plan.code) === compact(plan.model)) delete plan.code;
  }
  const next: State = advance(state, plan, productId);
  const mode = ai ? 'deepseek' : 'guided';
  const respond = (products: Awaited<ReturnType<typeof findProducts>>) => send(reply(next,plan,products,mode));
  if (['human','shipping','unknown','other'].includes(plan.intent) || question(next,plan)) return respond([]);
  try {
    // A bare alphanumeric code can also look like a model. Prefer an exact catalog number.
    if (!next.selected && !next.code && next.model && !next.part && !machine && !state.brand && compact(next.model) === compact(message)) {
      const exact = await findProducts({code:next.model});
      if (exact.length) { next.code = next.model; delete next.model; delete next.brand; return respond(exact); }
    }
    if (!next.part && !next.code && !next.selected) return respond([]);
    return respond(await findProducts(next));
  } catch {
    return send({error:'Ne mogu provjeriti katalog. Pokušajte ponovo ili pošaljite upit prodaji.'},503);
  }
}
