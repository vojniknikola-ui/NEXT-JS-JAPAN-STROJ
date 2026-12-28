import { mentionedMachine, canonicalBrand, identifyModel } from '../machines/directory';
import { z } from 'zod';
import type { SparePart } from '@/types';
import { available, orderable, unitCents, FREE_SHIPPING } from '../pricing';

const id = z.number().int().min(1).max(2147483647);
const field = z.string().trim().min(1).max(80).regex(/^[\p{L}\d ./+_-]*$/u);
const count = z.number().int().min(1).max(9999);
const slots = { part: field, brand: field, model: field, code: field, quantity: count };
const context = z.object({
  detail: field, ...slots, ids: z.array(id).max(3), selected: id.optional(),
  awaiting: z.enum(['part','model','code','filter','pump','side','size','engine','choice','quantity','confirm','none']),
}).partial();
export const input = z.object({
  message: z.string().trim().min(1).max(500), state: context.default({}), productId: id.optional(),
  machine: z.object({brand:field,model:field}).optional(), choice:z.number().int().min(1).max(3).optional(),
}).strict().refine(data => [data.machine,data.choice,data.productId].filter(Boolean).length<=1
  && (!data.choice || !!data.state.ids?.[data.choice-1]));

export const interpretation = z.object({
  ...z.object(slots).partial().shape,
  detail: field.optional(),
  intent: z.enum(['search','code','fit','quote','human','sourcing','shipping','buy','price','unknown','other']),
  choice: z.number().int().min(1).max(3).optional(),
  ask: z.enum(['filter','pump','side','size','engine','model','code','part','none']).optional(),
  reset: z.boolean().optional(),
});
export type State = z.infer<typeof context>;
export type Plan = z.infer<typeof interpretation>;
export type SalesReply = {
  state: State; mode: 'guided' | 'deepseek'; message: string; products: SparePart[];
  suggestions: string[]; offer?: boolean; sourcing?: boolean;
};
export const normalize = (s: string) => s.toLowerCase().replace(/đ/g,'d')
  .normalize('NFD').replace(/\p{M}/gu,'');
export const compact = (s: string) => normalize(s).replace(/[^a-z0-9]/g,'');

const brands = /\b(kubot[aueiy]?|cubot[aueiy]?|yanmar|hitachi|takeuchi|komatsu|volvo|hyundai|bobcat|jcb|cat|caterpillar|perkins|isuzu|kobelco|mitsubishi|liebherr|deutz|cummins|doosan|case|kawasaki|kato|ihi|yanmara)\b/;
const fillers = /^(a|i|ili|na|u|za|od|je|su|sa|s|iz|da|li|se|mi|moj\w*|imam|imamo|ima\w*|traz\w*|treba\w*|potreb\w*|hoc\w*|naruc\w*|zelim|htio|bih|mogu|moze\w*|molim|vas|me|zanima|imate|daj\w*|dio|dijel\w*|del\w*|rezervn\w*|stroj\w*|masin\w*|bager\w*|mini|model\w*|oznaka|broj\w*|katalo\w*|sifra|sku|oem|motora|predracun|popust|cijena|cijenu|koliko|kosta\w*|kom\w*|x|ovo|to|ovaj|taj|uzimam|kupi\w*|doda\w*|kosar\w*|prv\w*|drug\w*|trec\w*|jed\w*|dva|dvije|tri|cetiri|pet|pozdrav|zdravo|dobar|dan|hvala|bok|cao|ponud\w*|posalj\w*|pokazi|jos|provjer\w*|dostup\w*|stanju|odgovar\w*|pase|pasu|kako|gdje|koji|koja|koje|koju|ukupno|samo|posebn\w*|nabav\w*|custom|po)$/;
const numbers: Record<string,number> = {jedan:1,jedna:1,jednu:1,dva:2,dvije:2,tri:3,cetiri:4,pet:5};

export function guided(message: string, state: State): Plan {
  const known = mentionedMachine(message);
  const text = normalize(known ? message.slice(0,known.start)+' '+message.slice(known.end) : message);
  const plan: Plan = {intent: 'search'};
  if (known) { plan.brand=known.machine.brand; plan.model=known.machine.model; }
  if (/\b(prodava\w*|prodajom|agent\w*|covjek\w*|kontakt\w*|poziv|telefon\w*)\b/.test(text)) return {intent:'human'};
  if (/ne znam|nemam (?:broj|oznak|model|sifru|katalo)|nisam siguran/.test(text)) return {intent:'unknown'};
  if ((state.awaiting === 'side' || state.awaiting === 'size') && field.safeParse(message).success
    && (/^(lijev|desn|prednj|zadnj)/.test(text) || /^\d+\s*[x/]\s*\d+/.test(text))) {
    return {intent:'search',detail:message};
  }
  if (/nabav|custom|po narudzbi/.test(text)) plan.intent = 'sourcing';
  else if (/dostav|isporuk|postarin|saljete/.test(text)) plan.intent = 'shipping';
  else if (/ponud|predracun|popust/.test(text)) plan.intent = 'quote';
  else if (/pase|pasu|odgovara|kompatibil|ugrad/.test(text)) plan.intent = 'fit';
  else if (/kupi|kosar|naruc|uzimam|dodaj/.test(text)) plan.intent = 'buy';
  else if (/cijen|kosta|koliko/.test(text)) plan.intent = 'price';
  else if (/kataloski|sifra|sku|oem/.test(text)) plan.intent = 'code';

  const choice = state.ids?.length && text.match(/\b(prv|drug|trec)\w*\b/);
  if (choice) plan.choice = ['prv','drug','trec'].indexOf(choice[1])+1;
  const qty = text.match(/\b([1-9]\d{0,3})\s*(?:kom\w*|x)\b/) || text.match(/^\s*([1-9]\d?)\s*$/)
    || (state.awaiting === 'quantity' && text.match(/^([1-9]\d{0,3})$/))
    || text.match(/\b(jedan|jedna|jednu|dva|dvije|tri|cetiri|pet)\b/);
  if (qty) {
    const value = numbers[qty[1]] || Number(qty[1]);
    if (state.awaiting === 'choice' && /^\d$/.test(text) && value <= 3) plan.choice = value;
    else plan.quantity = value;
  }
  const brand = text.match(brands)?.[0];
  if (!known && brand) plan.brand = /^[ck]ubot/.test(brand) ? 'kubota' : brand.replace('yanmara','yanmar');
  const words = text.replace(brands,' ').replace(qty?.[0] ?? '', ' ').match(/[a-z0-9]+(?:[-./][a-z0-9]+)*/g) ?? [];
  const token = words.find(w => w.length >= 3 && /\d/.test(w));
  const bare = !known && !brand && plan.intent!=='code' && state.awaiting!=='code' && token ? identifyModel(token) : undefined;
  if (bare) {
    plan.model = bare.model;
    if (!state.brand) plan.brand = bare.brand;
  } else if (token) {
    if (plan.intent === 'code' || (state.awaiting === 'code' && !brand) ||
      (/^\d+$/.test(token) && !brand && state.awaiting !== 'model') ||
      (token.includes('-') && state.awaiting !== 'model' && !brand)) plan.code = token.toUpperCase();
    else plan.model = token.toUpperCase();
  } else if (!known && state.awaiting === 'code' && /^[A-Za-z0-9./_-]{2,40}$/.test(message)) plan.code = message;
  if (['shipping','unknown','human'].includes(plan.intent)) return plan;
  if (state.awaiting === 'code' && plan.code) return plan;
  const names = words.filter(w => !fillers.test(w) && w !== token && !/^\d+$/.test(w))
    .map(w => w.replace(/^(filtar|filtera|filteri|filtere|filtre)$/,'filter').replace(/^pump[ue]$/,'pumpa')
      .replace(/^vazduha$/,'zraka').replace(/^gorivo$/,'goriva').replace(/^ulje$/,'ulja'));
  if (names.length === 1 && names[0] === 'uljni') names.splice(0,1,'filter','ulja');
  if (names.length && !plan.choice && !plan.code) plan.part = names.slice(0,5).join(' ').slice(0,80);
  return plan;
}

export function advance(state: State, plan: Plan, productId?: number): State {
  if (productId) return {selected:productId,quantity:plan.quantity};
  if (['shipping','human','other'].includes(plan.intent) && !plan.reset) return state;
  const prev = plan.reset ? {} : state;
  const next: State = {...prev, ids: [], awaiting:'none'};
  const refinement = prev.awaiting === 'filter' || prev.awaiting === 'pump';
  if (plan.part) {
    if (!refinement && prev.part && compact(prev.part) !== compact(plan.part)) {
      delete next.quantity;
      delete next.detail;
    }
    next.part = refinement && prev.part && !normalize(plan.part).includes(normalize(prev.part))
      ? [prev.part,plan.part].join(' ').slice(0,80) : plan.part;
    next.code = undefined;
  }
  if (plan.brand && prev.brand && compact(plan.brand) !== compact(prev.brand)) next.model = undefined;
  if (plan.brand) next.brand = canonicalBrand(plan.brand);
  if (plan.model) next.model = plan.model;
  if (plan.detail) next.detail = plan.detail;
  if ((plan.model || plan.brand) && plan.intent !== 'fit') delete next.code;
  if (plan.code) next.code = plan.code;
  if (plan.part || plan.brand || plan.model || plan.code) next.selected = undefined;
  if (plan.quantity) next.quantity = plan.quantity;
  if (plan.choice) next.selected = prev.ids?.[plan.choice-1];
  else if (!plan.part && !plan.code && !plan.brand && !plan.model && prev.ids?.length === 1) next.selected = prev.ids[0];
  return next;
}

const prompts = {
  part: 'Koji dio tražite? Možete poslati i kataloški broj sa starog dijela.',
  model: 'Koja je marka i tačna oznaka modela stroja ili motora? Možete prepisati oznaku s pločice.',
  code: 'Koja je oznaka na starom dijelu ili ambalaži? Prepišite i slova i brojeve.',
  filter: 'Koji filter trebate za svoj stroj?',
  pump: 'O kojoj vrsti pumpe se radi?',
  side: 'Za koju stranu stroja trebate dio?',
  size: 'Znate li dimenzije ili kataloški broj starog dijela?',
  engine: 'Koja je oznaka motora na pločici?',
};
const chips = {
  part:['Tražim filter','Imam kataloški broj'], model:['Ne znam model'], code:['Nemam oznaku'],
  filter:['Ulja','Goriva','Zraka','Hidraulike'], pump:['Vodena','Hidraulična','Goriva','Ulja'],
  side:['Lijeva','Desna'], size:['Ne znam dimenzije'], engine:['Ne znam oznaku'],
};

export function question(state: State, plan: Plan): keyof typeof prompts | undefined {
  if (state.selected || state.code || ['human','unknown','other','shipping','sourcing'].includes(plan.intent)) return;
  if (plan.intent === 'code' && !plan.model) return 'code';
  if (!state.part && !state.model) return 'part';
  if (normalize(state.part ?? '') === 'filter') return 'filter';
  if (normalize(state.part ?? '') === 'pumpa') return 'pump';
  if (!state.detail && (plan.ask === 'size' || plan.ask === 'side')) return plan.ask;
  if (!state.model && plan.ask === 'engine') return 'engine';
  if (state.part && !state.model && (!state.brand || plan.ask === 'model')) return 'model';
}

export function reply(state: State, plan: Plan, products: SparePart[], mode: SalesReply['mode']): SalesReply {
  const sideQuestion = ['shipping','human','other'].includes(plan.intent);
  const answer = (message: string, awaiting: State['awaiting'] = 'none', suggestions: string[] = [], offer = false): SalesReply =>
    ({state: sideQuestion ? state : {...state, awaiting, ids:products.map(p => p.id)}, message, suggestions, products, mode, offer});
  if (plan.intent === 'human') return answer('Možete odmah nazvati prodaju ili ostaviti upit. Kontakt upišite u obrazac za ponudu.', 'none', [], true);
  if (plan.intent === 'unknown') return answer('Na starom dijelu potražite utisnutu oznaku ili naljepnicu. Ako je ne možete očitati, u upitu opišite stroj i gdje se dio ugrađuje. Prodaja će pomoći s provjerom.', 'code', [], true);
  if (plan.intent === 'other') return answer('Mogu pomoći s izborom i kupovinom rezervnih dijelova. '+prompts.part,'part',chips.part);
  if (plan.intent === 'shipping') return answer(`Za narudžbe od ${FREE_SHIPPING} BAM dostava je besplatna. Za tačan rok i trošak dostave pošaljite upit prodaji.`,'none',[],true);
  const sourcing = (message:string) => ({
    ...answer(message, 'code', [], true), sourcing:true,
  });
  if (plan.intent === 'sourcing' && !products.length)
    return sourcing('Možemo provjeriti posebnu nabavku. Upišite dio ili kataloški broj, model stroja i količinu. Prodaja će provjeriti cijenu i rok pa vam se javiti.');
  const ask = question(state, plan);
  if (ask) return answer(prompts[ask],ask,chips[ask],plan.intent==='quote');
  if (!state.part && state.model && !state.code && !state.selected)
    return answer(`Koji dio trebate za ${[state.brand,state.model].filter(Boolean).join(' ')}?`, 'part', ['Filter ulja','Filter zraka','Pumpa'],plan.intent==='quote');
  if (!products.length) return sourcing('Nisam pronašao tačno podudaranje. Možemo provjeriti posebnu nabavku. U obrascu provjerite oznaku dijela, stroj i količinu pa ostavite kontakt za cijenu i rok.');
  if (plan.intent === 'fit') return answer('Sama oznaka modela nije dovoljna za potvrdu ugradnje. Uporedite kataloški broj sa starim dijelom ili zatražite provjeru prodaje.', 'code',['Nemam oznaku'],true);
  if (products.length > 1) return answer('Pogledajte ove mogućnosti i uporedite oznake. Koji dio želite da izdvojim?', 'choice', [],plan.intent==='quote');
  const [part] = products;
  const caution = state.code ? 'Provjerite i model stroja.' : 'Uporedite oznaku sa starim dijelom.';
  if (!available(part)) return {...answer('Ovaj dio trenutno nije na stanju. Želite li da provjerimo posebnu nabavku? Potvrdite model i količinu ili zatražite obavijest kad dio stigne.', 'none',[],true),sourcing:true};
  if (!orderable(part) || plan.intent === 'quote') return answer('Pripremio sam podatke za prodaju. Pregledajte upit, unesite kontakt i pošaljite ga za ponudu.', 'none',[],true);
  if ((state.quantity ?? 1) > available(part)) return {...answer(`Na stanju je ${available(part)} kom. Za veću količinu zatražite posebnu nabavku ili smanjite broj komada.`,'quantity',[],true),sourcing:true};
  if (plan.intent==='buy' && !state.quantity && available(part)>1)
    return answer(`Na stanju je ${available(part)} kom. Koliko želite naručiti?`,'quantity',['1 komad','2 komada']);
  if (!state.quantity && plan.intent !== 'buy') return answer(`${caution} Koliko komada trebate?`,'quantity',
    available(part)>1 ? ['1 komad','2 komada','Trebam ponudu'] : ['1 komad','Trebam ponudu']);
  const n = state.quantity ?? 1;
  return answer(`Za ${n} kom. iznos je ${(unitCents(part)*n/100).toFixed(2)} BAM s PDV-om, bez dostave. Ako oznaka odgovara, naručite odmah ili dodajte dio u košaricu.`,'confirm',[],true);
}
