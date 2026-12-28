import { mentionedMachine, canonicalBrand, identifyModel } from '../machines/directory';
import { z } from 'zod';
import type { SparePart } from '@/types';
import { available, orderable, unitCents, FREE_SHIPPING } from '../pricing';

const id = z.number().int().min(1).max(2147483647);
const field = z.string().trim().min(1).max(80).regex(/^[\p{L}\d ./+_-]*$/u);
const count = z.number().int().min(1).max(9999);
const note = z.string().trim().min(1).max(200);
const slots = { part: field, brand: field, model: field, code: field, quantity: count };
export const partNumber = z.string().trim().max(31).regex(/^(?=.*\d)[A-Za-z0-9][A-Za-z0-9 ./-]{2,30}$/);
const pick = z.object({name: field, brand: field.optional(), number: partNumber});
const context = z.object({
  detail: field, ...slots, ids: z.array(id).max(3), selected: id.optional(),
  awaiting: z.enum(['part','model','code','filter','pump','side','size','engine','place','kind','year','look','choice','quantity','confirm','none']),
  // Answers that describe the part for the sales team. They never narrow the catalog search.
  place: note, year: note, look: note,
  // Last catalog number that had no match, and the questions already asked for this part.
  miss: field, asked: z.array(z.enum(['part','model','code','filter','pump','side','size','engine','place','kind','year','look'])).max(12),
  // Parts recommended from the web, and the query they answer so it is not repeated.
  picks: z.array(pick).max(3), researched: z.string().max(400),
}).partial();
export const salesState = context;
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
  ask: z.enum(['filter','pump','side','size','engine','model','code','part','place','year','look','none']).optional(),
  reset: z.boolean().optional(),
});
export type State = z.infer<typeof context>;
export type Plan = z.infer<typeof interpretation> & {note?: string};
export type Fit = 'yes' | 'no' | 'unclear';
export type Pick = z.infer<typeof pick> & {
  // confirmed: pages tie it to the model. disputed: another page ties it to other models. unclear: no page names the model.
  fit?: 'confirmed' | 'disputed' | 'unclear'; alternatives?: string[]; sources?: {title: string; url: string; fits?: Fit}[];
};
export type SalesReply = {
  picks?: Pick[]; research?: boolean;
  state: State; mode: 'guided' | 'deepseek'; message: string; products: SparePart[];
  suggestions: string[]; offer?: boolean; sourcing?: boolean;
};
export const normalize = (s: string) => s.toLowerCase().replace(/đ/g,'d')
  .normalize('NFD').replace(/\p{M}/gu,'');
export const compact = (s: string) => normalize(s).replace(/[^a-z0-9]/g,'');

const brands = /\b(kubot[aueiy]?|cubot[aueiy]?|yanmar|hitachi|takeuchi|komatsu|volvo|hyundai|bobcat|jcb|cat|caterpillar|perkins|isuzu|kobelco|mitsubishi|liebherr|deutz|cummins|doosan|case|kawasaki|kato|ihi|yanmara)\b/;
const fillers = /^(a|i|ili|na|u|za|od|je|su|sa|s|iz|da|li|se|mi|moj\w*|imam|imamo|ima\w*|traz\w*|treba\w*|potreb\w*|hoc\w*|naruc\w*|zelim|htio|bih|mogu|moze\w*|molim|vas|me|zanima|imate|daj\w*|dio|dijel\w*|del\w*|rezervn\w*|stroj\w*|masin\w*|bager\w*|mini|model\w*|oznaka|broj\w*|katalo\w*|sifra|sku|oem|motora|predracun|popust|cijena|cijenu|koliko|kosta\w*|kom\w*|x|ovo|to|ovaj|taj|uzimam|kupi\w*|doda\w*|kosar\w*|prv\w*|drug\w*|trec\w*|jed\w*|dva|dvije|tri|cetiri|pet|pozdrav|zdravo|dobar|dan|hvala|bok|cao|ponud\w*|posalj\w*|pokazi|jos|provjer\w*|dostup\w*|stanju|odgovar\w*|pase|pasu|kako|gdje|koji|koja|koje|koju|ukupno|samo|posebn\w*|nabav\w*|custom|po|bi|odgovor\w*|preporu\w*|predloz\w*|nadj\w*|nadi\w*|pronad\w*|pronaj\w*|internet\w*|kakav|kakva|sta|sto|ovdje|jel|neki|neku)$/;
const numbers: Record<string,number> = {jedan:1,jedna:1,jednu:1,dva:2,dvije:2,tri:3,cetiri:4,pet:5};

const unsure = /ne znam|nemam (?:broj|oznak|model|sifru|katalo)|nema (?:broja|oznak)|nisam sigur|nista od|necitljiv|ne vidi se/;
const isNote = (value: State['awaiting']): value is 'place'|'year'|'look' => value === 'place' || value === 'year' || value === 'look';

// While we are helping to identify a part, read the message as an answer to our question.
export function settle(message: string, state: State, plan: Plan): Plan {
  const text = normalize(message);
  const identified = plan.part || plan.code || plan.model;
  const asking = /\?|\b(koji|koja|koje|koju|kakav|kakva|preporu\w*|predloz\w*|nadj\w*|nadi|pronad\w*|daj)\b/.test(text);
  if (state.awaiting && unsure.test(text) && !identified) return {intent:'unknown'};
  if (state.awaiting === 'kind') return {...plan, reset:undefined, intent: plan.intent === 'other' ? 'search' : plan.intent};
  if (!isNote(state.awaiting) || ['human','shipping','sourcing','unknown'].includes(plan.intent)) return plan;
  if (/\b(trebam|treba mi|trazim|imate li)\b/.test(text) && identified) return plan;
  // A question or an impossible year is not a description of the part.
  if (asking) return {...plan, intent: plan.intent === 'other' ? 'search' : plan.intent, part: state.part ? undefined : plan.part, reset: undefined};
  if (state.awaiting === 'year' && !/\b(19[4-9]\d|20[0-4]\d)\b/.test(text) && !plan.model && (!plan.code || /^\d{1,4}$/.test(plan.code))) return {intent:'unknown'};
  const next: Plan = {intent: plan.intent === 'quote' ? 'quote' : 'search', note: message.trim().slice(0,200), ask: plan.ask};
  const code = plan.code && compact(plan.code);
  if (code && code.length >= 6 && /\d/.test(code) && !/\d\s*(?:mm|cm|x)\b/.test(text)) next.code = plan.code;
  const known = mentionedMachine(message);
  if (known) { next.brand = known.machine.brand; next.model = known.machine.model; }
  if (!state.part && plan.part) next.part = plan.part;
  return next;
}

export function guided(message: string, state: State): Plan {
  const plan = settle(message, state, understand(message, state));
  // Without the AI model, words in a description are not reliable enough to name the part.
  if (plan.note) delete plan.part;
  const described = state.awaiting === 'kind' && plan.part && !plan.code && !plan.model && message.trim().split(/\s+/).length > 3;
  if (described) return {intent:'search', note:message.trim().slice(0,200)};
  return plan;
}

function understand(message: string, state: State): Plan {
  const known = mentionedMachine(message);
  const text = normalize(known ? message.slice(0,known.start)+' '+message.slice(known.end) : message);
  const plan: Plan = {intent: 'search'};
  if (known) { plan.brand=known.machine.brand; plan.model=known.machine.model; }
  if (/\b(prodava\w*|prodajom|agent\w*|covjek\w*|kontakt\w*|poziv|telefon\w*)\b/.test(text)) return {intent:'human'};
  if (unsure.test(text)) return {intent:'unknown'};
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

  const options = state.ids?.length || state.picks?.length;
  const choice = options && text.match(/\b(prv|drug|trec)\w*\b/);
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
    .map(w => w.replace(/([a-z])\1+/g,'$1').replace(/^(filtar|filtr|filer|fliter|filtera|filteri|filtere|filtre)$/,'filter').replace(/^pump[ue]$/,'pumpa')
      .replace(/^vazduha$/,'zraka').replace(/^gorivo$/,'goriva').replace(/^ulje$/,'ulja'));
  if (names.length === 1 && names[0] === 'uljni') names.splice(0,1,'filter','ulja');
  if (names.length && !plan.choice && !plan.code) plan.part = names.slice(0,5).join(' ').slice(0,80);
  return plan;
}

export function advance(state: State, plan: Plan, productId?: number): State {
  if (productId) return {selected:productId,quantity:plan.quantity};
  if (['shipping','human','other'].includes(plan.intent) && !plan.reset) return state;
  const prev = plan.reset ? {} : state;
  // "Which filter fits?" after "oil filter" is the same part, not a new and vaguer one.
  const words = (value = ''): string[] => normalize(value).match(/[a-z0-9]+/g) ?? [];
  if (plan.part && prev.part && words(plan.part).every(w => words(prev.part).includes(w))) plan = {...plan, part: undefined};
  const next: State = {...prev, ids: [], awaiting:'none'};
  const refinement = prev.awaiting === 'filter' || prev.awaiting === 'pump';
  if (plan.part) {
    if (!refinement && prev.part && compact(prev.part) !== compact(plan.part)) {
      for (const key of ['quantity','detail','place','look','miss','asked','picks'] as const) delete next[key];
    }
    next.part = refinement && prev.part && !normalize(plan.part).includes(normalize(prev.part))
      ? [prev.part,plan.part].join(' ').slice(0,80) : plan.part;
    next.code = undefined;
  }
  if (plan.brand && prev.brand && compact(plan.brand) !== compact(prev.brand)) next.model = undefined;
  if (plan.model && prev.model && compact(plan.model) !== compact(prev.model)) { delete next.asked; delete next.year; }
  if (plan.brand) next.brand = canonicalBrand(plan.brand);
  if (plan.model) next.model = plan.model;
  if (plan.detail) next.detail = plan.detail;
  if ((plan.model || plan.brand) && plan.intent !== 'fit') delete next.code;
  if (plan.code) next.code = plan.code;
  if (plan.part || plan.brand || plan.model || plan.code) next.selected = undefined;
  if (['part','brand','model','code'].some(key => compact(String(next[key as 'part'] ?? '')) !== compact(String(prev[key as 'part'] ?? '')))) delete next.picks;
  if (plan.quantity) next.quantity = plan.quantity;
  if (plan.note && prev.awaiting === 'kind') next.look = plan.note;
  else if (plan.note && isNote(prev.awaiting)) next[prev.awaiting] = plan.note;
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
  place: 'Gdje se dio nalazi na stroju?',
  kind: 'Je li to nešto od ovoga? Možete napisati i svojim riječima čemu dio služi.',
  year: 'Koje je godište stroja? Dovoljno je i približno.',
  look: 'Opišite dio: oblik, približne mjere i šta se dešava na stroju, npr. curi ili se grije.',
};
const chips = {
  part:['Tražim filter','Imam kataloški broj'], model:['Ne znam model'], code:['Nemam oznaku'],
  filter:['Ulja','Goriva','Zraka','Hidraulike'], pump:['Vodena','Hidraulična','Goriva','Ulja'],
  side:['Lijeva','Desna'], size:['Ne znam dimenzije'], engine:['Ne znam oznaku'],
  place:['Motor','Hlađenje','Gorivo','Hidraulika','Elektrika','Podvozje','Nisam siguran'], kind:[] as string[],
  year:['Ne znam godište'], look:['Ne znam opisati'],
};
const nothing = 'Ništa od ovoga';
const kinds: [RegExp, string[]][] = [
  [/hlad|vod|hladnjak/, ['Pumpa vode','Termostat','Ventilator','Hladnjak','Remen']],
  [/goriv|naft|rezervoar/, ['Filter goriva','Pumpa goriva','Injektor']],
  [/hidraul|cilind|crijev/, ['Hidraulična pumpa','Filter hidraulike','Crijevo','Brtva cilindra']],
  [/elektr|struj|akumul/, ['Alternator','Anlaser','Senzor','Grijač']],
  [/podvoz|gusjen|tock|hod/, ['Gusjenica','Valjak','Lančanik','Zatezač']],
  [/motor/, ['Filter ulja','Karika klipa','Ležaj','Dihtung','Pumpa ulja']],
];

export const machineName = (state: State) => [state.brand,state.model].filter(Boolean).join(' ');
// What to look up on the web. Only part and machine details, never contact data.
export function researchKey(state: State) {
  const code = state.code || state.miss;
  if (!code && !((state.part || state.look) && (state.brand || state.model))) return;
  return [state.part,state.detail,state.brand,state.model,code,state.look].map(v => normalize(v ?? '').trim()).join('|').slice(0,400);
}
const byPhone = 'Prodaja vas zove da potvrdi da dio odgovara, cijenu i rok.';
export function recommend(state: State, picks: Pick[], products: SparePart[]): SalesReply | undefined {
  if (!picks.length && !products.length) return;
  const {code, ...rest} = state;
  const machine = machineName(state);
  const next: State = {...rest, miss: code || state.miss, ids: products.map(p => p.id), awaiting: products.length > 1 ? 'choice' : 'none',
    picks: picks.map(({name,brand,number}) => ({name,brand,number}))};
  const [first] = picks;
  const message = products.length
    ? `Pronašao sam odgovarajuću oznaku na internetu i imamo je u katalogu${machine ? ` za ${machine}` : ''}. ${byPhone}`
    : `${machine ? `Za ${machine} preporučujem` : 'Preporučujem'}: ${first.name} ${[first.brand,first.number].filter(Boolean).join(' ')}. ${
      first.fit === 'confirmed' ? 'Izvor ispod navodi ovu oznaku za vaš model.' :
      first.fit === 'disputed' ? 'Izvori se ne slažu oko modela, pa prodaja to provjerava prije isporuke.' :
      state.model ? 'Izvor ne navodi izričito vaš model, pa prodaja to provjerava prije isporuke.' : 'Oznaka je pronađena na internetu.'} Naručite ovdje. ${byPhone}`;
  return {state: next, mode:'deepseek', message, products, picks: products.length ? [] : picks, suggestions:['Imam kataloški broj','Posebna nabavka']};
}

type Step = keyof typeof prompts;
// Questions that help identify a part before offering special sourcing. Each is asked once.
function nextStep(state: State, plan: Plan): Step | undefined {
  const steps: Step[] = state.part ? ['model','code','year','look'] : ['part','place','kind','look','model','code'];
  const open = steps.filter(step => !state.asked?.includes(step) && !(
    (step === 'part' && (plan.intent === 'unknown' || !(state.code || state.miss))) || (step === 'look' && state.look) || (step === 'kind' && !state.place) ||
    (step === 'model' && state.model) || (step === 'code' && (state.code || state.miss)) || (step === 'year' && state.year)));
  return open.find(step => step === plan.ask) ?? open[0];
}
export const describe = (state: State) => [
  state.place && `Mjesto: ${state.place}`, state.year && `Godište: ${state.year}`, state.look && `Opis: ${state.look}`,
].filter(Boolean).join('; ');
export const searchable = (state: State) => Boolean(state.selected || state.code || (state.part && (state.brand || state.model)));

export function question(state: State, plan: Plan): Step | undefined {
  const ask = missing(state, plan);
  return ask && ask !== 'code' && state.asked?.includes(ask) ? undefined : ask;
}
function missing(state: State, plan: Plan): Step | undefined {
  if (state.selected || state.code || ['human','unknown','other','shipping','sourcing'].includes(plan.intent)) return;
  if (plan.intent === 'code' && !plan.model) return 'code';
  if (!state.part && !state.model) return state.asked?.length ? undefined : 'part';
  if (normalize(state.part ?? '') === 'filter' && !state.asked?.includes('filter')) return 'filter';
  if (normalize(state.part ?? '') === 'pumpa' && !state.asked?.includes('pump')) return 'pump';
  if (!state.detail && (plan.ask === 'size' || plan.ask === 'side')) return plan.ask;
  if (!state.model && plan.ask === 'engine') return 'engine';
  if (state.part && !state.model && (!state.brand || plan.ask === 'model')) return 'model';
}

export function reply(state: State, plan: Plan, products: SparePart[], mode: SalesReply['mode'], web = false): SalesReply {
  const sideQuestion = ['shipping','human','other'].includes(plan.intent);
  const answer = (message: string, awaiting: State['awaiting'] = 'none', suggestions: string[] = [], offer = false): SalesReply => {
    const asked = awaiting && awaiting in prompts ? [...new Set([...state.asked ?? [], awaiting as Step])] : state.asked;
    return {state: sideQuestion ? state : {...state, awaiting, asked, ids:products.map(p => p.id)}, message, suggestions, products, mode, offer};
  };
  if (plan.intent === 'human') return answer('Možete odmah nazvati prodaju ili ostaviti upit. Kontakt upišite u obrazac za ponudu.', 'none', [], true);
  if (plan.intent === 'unknown' && state.selected) return answer('Na starom dijelu potražite utisnutu oznaku ili naljepnicu. Ako je ne možete očitati, u upitu opišite stroj i gdje se dio ugrađuje. Prodaja će pomoći s provjerom.', 'code', [], true);
  if (plan.intent === 'other') return answer('Mogu pomoći s izborom i kupovinom rezervnih dijelova. '+prompts.part,'part',chips.part);
  if (plan.intent === 'shipping') return answer(`Za narudžbe od ${FREE_SHIPPING} BAM dostava je besplatna. Za tačan rok i trošak dostave pošaljite upit prodaji.`,'none',[],true);
  const sourcing = (message:string) => ({
    ...answer(message, 'code', [], true), sourcing:true,
  });
  if (plan.intent === 'sourcing' && !products.length)
    return sourcing('Možemo provjeriti posebnu nabavku. Upišite dio ili kataloški broj, model stroja i količinu. Prodaja će provjeriti cijenu i rok pa vam se javiti.');
  const identify = (): SalesReply => {
    const key = researchKey(state);
    if (web && key && state.researched !== key) return {
      ...answer(state.code ? `Broj ${state.code} nije u našem katalogu. Tražim na internetu koji je to dio i šta ga mijenja…`
        : `Tražim na internetu odgovarajući dio: ${[state.part,machineName(state)].filter(Boolean).join(' · ')}…`),
      research:true, state:{...state, awaiting:'none', ids:[], researched:key},
    };
    if (state.picks?.length && plan.intent !== 'unknown') return {
      ...answer(`Ovo je moja preporuka${machineName(state) ? ` za ${machineName(state)}` : ''}. ${byPhone} Ostavite broj uz dio koji želite.`,'none',['Imam kataloški broj','Posebna nabavka']),
      picks: plan.choice && state.picks[plan.choice-1] ? [state.picks[plan.choice-1]] : state.picks,
    };
    const step = nextStep(state, plan);
    const tried = state.code || state.miss;
    const item = [state.part, state.detail, [state.brand,state.model].filter(Boolean).join(' '), tried && `broj ${tried}`].filter(Boolean).join(' · ');
    const known = [item, describe(state)].filter(Boolean).join('; ');
    const helping = state.asked?.some(s => ['code','place','kind','year','look'].includes(s));
    const result = step
      ? answer([
          state.code ? `Broj ${state.code} nisam našao u katalogu. Pomoći ću vam utvrditi dio.` :
          plan.intent === 'unknown' ? (helping ? 'U redu.' : 'Nema problema, pomoći ću vam utvrditi dio.') :
          helping ? 'Hvala.' :
          !searchable(state) ? '' :
          state.miss ? 'Ni po nazivu i modelu nisam našao podudaranje.' :
          `Nisam odmah našao podudaranje za: ${item}. Pomoći ću vam utvrditi pravi dio.`,
          prompts[step],
        ].filter(Boolean).join(' '), step,
        step === 'kind' ? [...(kinds.find(([match]) => match.test(normalize(state.place ?? '')))?.[1] ?? ['Filter','Pumpa','Ležaj','Dihtung','Remen']), nothing] : chips[step],
        plan.intent === 'quote')
      : sourcing(`${known ? `Zapisao sam: ${known}. ` : ''}Dio nisam mogao potvrditi u katalogu, ali ga možemo potražiti kroz posebnu nabavku. Pregledajte podatke, upišite količinu i ostavite kontakt za cijenu i rok.`);
    // Keep the unmatched number for the sales team and let the next answer search by part and machine.
    if (state.code) result.state = {...result.state, code:undefined, miss:state.code};
    return result;
  };
  if (plan.intent === 'unknown') return identify();
  if (state.picks?.length && !products.length && plan.intent !== 'code') return identify();
  const ask = question(state, plan);
  if (ask) return answer(prompts[ask],ask,chips[ask],plan.intent==='quote');
  if (!state.part && state.model && !state.code && !state.selected && !state.asked?.some(s => s === 'part' || s === 'kind'))
    return answer(`Koji dio trebate za ${[state.brand,state.model].filter(Boolean).join(' ')}?`, 'part', ['Filter ulja','Filter zraka','Pumpa'],plan.intent==='quote');
  if (!products.length) return identify();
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
