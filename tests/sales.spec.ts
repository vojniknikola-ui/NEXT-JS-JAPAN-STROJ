import { test, expect, type Page } from '@playwright/test';
import { advance, guided, input, interpretation, question, recommend, reply, searchable, settle, type State } from '../src/lib/sales/dialogue';
import { verify } from '../src/lib/sales/research';
import { readPlan } from '../src/lib/sales/deepseek';
import { extractContact, salesLead } from '../src/lib/sales/contact';
import { Availability, type SparePart } from '../src/types';

const part: SparePart = {
  id:41, name:'Filter ulja', brand:'Kubota', model:'D1105', catalogNumber:'HH-24',
  stock:3, currency:'BAM', priceWithVAT:275, priceWithoutVAT:235.04, discount:10, imageUrl:'',
  application:'', delivery:Availability.Available,
  technicalSpecs:{spec1:'',spec2:'',spec3:'',spec4:'',spec5:'',spec6:'',spec7:''},
};

test('remembers the part, asks one question at a time and calculates a discounted total', () => {
  let state: State = {};
  const step = (message:string) => {
    const plan = guided(message,state);
    const next = advance(state,plan);
    const result = reply(next,plan,question(next,plan) ? [] : [part],'guided');
    state = result.state;
    return result;
  };
  expect(step('Tražim filter').state.awaiting).toBe('filter');
  expect(step('Ulja').state.awaiting).toBe('model');
  expect(step('Kubota D1105').state).toMatchObject({part:'filter ulja',brand:'Kubota',model:'D1105',awaiting:'quantity'});
  expect(step('Trebam dva komada').message).toContain('495.00 BAM');
  expect(step('4 komada').message).toContain('Na stanju je 3');
  expect(step('Zatraži ponudu').offer).toBeTruthy();
});

test('handles an OEM number, ordered results and a new request', () => {
  expect(guided('6A320-59930',{}).code).toBe('6A320-59930');
  expect(guided('HH24',{awaiting:'code'}).code).toBe('HH24');
  const options: State = {ids:[76,25],awaiting:'choice'};
  expect(advance(options,guided('drugi',options)).selected).toBe(25);
  expect(advance(options,guided('2',options)).selected).toBe(25);
  const fresh = advance({...options,quantity:5,code:'XY-12'},{intent:'search',part:'pumpa',reset:true});
  expect(fresh.quantity).toBeUndefined();
  expect(fresh.code).toBeUndefined();
});

test('rejects invalid context and discards model prices, invented products and commands', () => {
  expect(input.safeParse({message:'x'.repeat(501)}).success).toBeFalsy();
  expect(input.safeParse({message:'dio',state:{ids:[-1]}}).success).toBeFalsy();
  expect(interpretation.safeParse({intent:'buy',quantity:0}).success).toBeFalsy();
  const plan = interpretation.parse({intent:'buy',quantity:2,price:1,products:[{id:999}],addToCart:true});
  expect(plan).toEqual({intent:'buy',quantity:2});
  expect(reply({selected:41,quantity:2},plan,[part],'deepseek').message).toContain('495.00 BAM');
  expect(reply({code:'XY-12'},plan,[],'deepseek').products).toEqual([]);
});

test('never promises fit or availability for an ambiguous or unavailable part', () => {
  const stock = reply({code:'HH-24'},{intent:'price'},[{...part,stock:0}],'guided');
  expect(stock.message).toContain('nije na stanju');
  const fit = reply({selected:41},{intent:'fit'},[part],'deepseek');
  expect(fit.message).toContain('Uporedite kataloški broj');
  expect(fit.offer).toBeTruthy();
  expect(reply({selected:41},{intent:'quote'},[part],'guided').message).toContain('Pregledajte upit');
});

async function openChat(page:Page,width:number,stock=3) {
  await page.setViewportSize({width,height:780});
  await page.route('**/api/cart',r=>r.fulfill({json:[]}));
  await page.route('**/api/related?**',r=>r.fulfill({json:[]}));
  await page.route('**/api/sales',r=>{
    const {message,state} = input.parse(r.request().postDataJSON());
    const plan = guided(message,state);
    const next = advance(state,plan);
    return r.fulfill({json:reply(next,plan,question(next,plan) ? [] : [{...part,stock}],'guided')});
  });
  await page.goto('/');
  await page.getByRole('button',{name:'Razgovor s prodajom'}).click();
  return page.getByRole('dialog',{name:/JapanStroj/});
}

test('adds two pieces only after a click and shares the basket with the store',async ({page}) => {
  let checked = 0;
  await page.route('**/api/checkout',r=>{
    checked++;
    expect(r.request().postDataJSON()).toEqual([{part:{id:41},quantity:2}]);
    return r.fulfill({json:{cartItems:[{part,quantity:2}],cartTotal:495}});
  });
  const chat = await openChat(page,390);
  await chat.getByRole('button',{name:'Tražim filter'}).click();
  await chat.getByRole('button',{name:'Ulja',exact:true}).click();
  await expect(chat.getByText(/Koja je marka/)).toBeVisible();
  const field = chat.getByLabel('Poruka prodaji');
  await field.fill('Kubota D1105');
  await field.press('Enter');
  await chat.getByRole('button',{name:'2 komada'}).click();
  await expect(chat.getByText('Ukupno 495.00 BAM')).toBeVisible();
  expect(checked).toBe(0);
  await chat.getByRole('button',{name:'Dodaj u košaricu'}).click();
  await chat.getByText('Dodano · Pregledaj košaricu').click();
  await expect(page.getByTestId('cart-total')).toHaveText('495.00 BAM');
  expect(checked).toBe(1);
});

test('requires new confirmation if the shop price changed',async ({page}) => {
  await page.route('**/api/checkout',r=>r.fulfill({json:{
    cartItems:[{part:{...part,priceWithVAT:300},quantity:1}],cartTotal:270,
  }}));
  const chat = await openChat(page,1280);
  await chat.getByText('Filter ulja za Kubota D1105').click();
  const add = chat.getByRole('button',{name:'Dodaj u košaricu'});
  await add.click();
  await expect(chat.getByRole('alert')).toContainText('Podaci su promijenjeni');
  await expect(chat.getByText('270.00 BAM')).toBeVisible();
  await expect(page.getByTestId('cart-count')).toHaveText('0');
  await add.click();
  await expect(chat.getByText('Dodano · Pregledaj košaricu')).toBeVisible();
  await expect(page.getByTestId('cart-count')).toHaveText('1');
});

test('uses a separate form for restock contacts and clears the chat on request',async ({page}) => {
  let requests = 0;
  page.on('request',r=>{
    if (r.url().endsWith('/api/sales')) expect(r.postData()).not.toContain('example.test');
  });
  await page.route('**/api/requests',r=>{
    requests++;
    expect(r.request().postDataJSON()).toMatchObject({partId:41,kind:'stock',contact:'shop@example.test',
      transcript:[{customer:'Filter ulja za Kubota D1105',assistant:expect.stringContaining('nije na stanju')}]});
    return r.fulfill({json:{ok:true}});
  });
  const chat = await openChat(page,320,0);
  await chat.getByText('Filter ulja za Kubota D1105').click();
  await chat.getByRole('button',{name:'Obavijesti me kada stigne'}).click();
  await page.getByLabel('Telefon ili email').fill('shop@example.test');
  expect(requests).toBe(0);
  await page.getByRole('button',{name:'Pošalji upit',exact:true}).click();
  await expect(chat.getByText(/Upit je zaprimljen/)).toBeVisible();
  expect(requests).toBe(1);
  await chat.getByRole('button',{name:'Novi razgovor'}).click();
  await expect(chat.getByText('Nema na stanju')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(chat).toHaveCount(0);
});


test('identifies contact details and keeps numeric part codes searchable',()=>{
  expect(extractContact('Kontakt +387 61 123-456')).toBe('+387 61 123-456');
  expect(extractContact('Zovi 061/123-456')).toBe('061/123-456');
  expect(extractContact('Odgovor na test@example.test.')).toBe('test@example.test');
  expect(extractContact('6A320-59930')).toBeUndefined();
  expect(extractContact('0123456789',true)).toBeUndefined();
  expect(reply({selected:part.id,quantity:5},{intent:'buy'},[part],'deepseek').sourcing).toBeTruthy();
  expect(guided('Možete li nabaviti pumpu?',{}).intent).toBe('sourcing');
});

function talk(messages:string[], products:SparePart[] = []) {
  let state:State = {};
  return messages.map(message => {
    state = input.parse(JSON.parse(JSON.stringify({message,state}))).state;
    const plan = guided(message,state);
    const next = advance(state,plan);
    const result = reply(next,plan,question(next,plan) || !searchable(next) ? [] : products,'guided');
    state = result.state;
    return result;
  });
}

test('asks identifying questions before it offers special sourcing',()=>{
  const steps = talk(['Trebam dva filtera ulja za Kubotu D1105','Nemam oznaku','2015','okrugao, promjer 80 mm, visina 100 mm']);
  expect(steps.map(s=>s.state.awaiting)).toEqual(['code','year','look','code']);
  expect(steps.map(s=>!!s.sourcing)).toEqual([false,false,false,true]);
  expect(steps[3].state).toMatchObject({part:'filter ulja',model:'D1105',quantity:2,year:'2015',look:'okrugao, promjer 80 mm, visina 100 mm'});
  expect(steps[3].message).toContain('posebnu nabavku');
});

test('keeps an unmatched number and searches again by part and machine',()=>{
  const steps = talk(['KM-87200','pumpa vode','Kubota D1105','oko 2012','Ne znam opisati']);
  expect(steps.map(s=>s.state.awaiting)).toEqual(['part','model','year','look','code']);
  expect(steps[2].state.code).toBeUndefined();
  expect(steps[4].sourcing).toBeTruthy();
  expect(steps[4].message).toContain('KM-87200');
  expect(talk(['KM-87200']).at(-1)?.message).toContain('nisam našao');
});

test('guides a customer who cannot name the part and stops once it is found',()=>{
  const steps = talk(['Ne znam koji je dio','Hlađenje','Ništa od ovoga','curi pored remena, metalno kućište','Kubota KX027-4','Nemam oznaku']);
  expect(steps.map(s=>s.state.awaiting)).toEqual(['place','kind','look','model','code','code']);
  expect(steps[1].suggestions).toContain('Pumpa vode');
  expect(steps.map(s=>!!s.sourcing)).toEqual([false,false,false,false,false,true]);
  const found = talk(['Ne znam koji je dio','Motor','Filter ulja','Kubota D1105'],[part]).at(-1)!;
  expect(found.products).toHaveLength(1);
  expect(found.sourcing).toBeFalsy();
});

test('skips the questions on request and reads model output as an answer',()=>{
  expect(talk(['Filter ulja za Kubota D1105','Posebna nabavka']).at(-1)?.sourcing).toBeTruthy();
  const state:State = {part:'filter ulja',model:'D1105',awaiting:'place'};
  expect(settle('Pored pumpe',state,{intent:'other',part:'pumpa'})).toMatchObject({intent:'search',note:'Pored pumpe'});
  expect(settle('Pored pumpe',state,{intent:'other',part:'pumpa'}).part).toBeUndefined();
  const fresh = advance({...state,asked:['code','year'],look:'okrugao',miss:'XY-12'},{intent:'search',part:'pumpa vode'});
  expect([fresh.asked,fresh.look,fresh.miss]).toEqual([undefined,undefined,undefined]);
});

const pages = [
  {url:'https://parts.example/hh160',title:'Kubota HH160-32093',content:'Engine oil filter for D1105 and V1505. Replaces 16271-32090. WIX 51358'},
  {url:'https://parts.example/pump',title:'Water pump 1E051-73030',content:'Pump'},
];
const found = {suggestions:[
  {name:'filter ulja',brand:'Kubota',number:'HH160-32093',alternatives:[{brand:'WIX',number:'51358'},{brand:'Nema',number:'99999'}]},
  {name:'filter ulja',brand:'Kubota',number:'HH999-11111'},
  {name:'pumpa vode',number:'1E051-73030'},
]};

test('recommends only numbers that the found pages contain',()=>{
  const state:State = {part:'filter ulja',brand:'Kubota',model:'D1105'};
  const picks = verify(found,pages,state);
  expect(picks).toHaveLength(1);
  expect(picks[0]).toMatchObject({number:'HH160-32093',fit:'confirmed',alternatives:['WIX 51358'],sources:[{url:'https://parts.example/hh160'}]});
  expect(verify(found,[],state)).toEqual([]);
  expect(verify(found,pages,{...state,model:'D902'}).map(p=>p.number)).toEqual(['1E051-73030']);
  expect(verify({suggestions:[{name:'x',number:'HH160-32093'}]},[{...pages[0],url:'javascript:alert(1)'}],state)).toEqual([]);
});

test('separates pages that tie a number to the model from pages that tie it to others',()=>{
  const state:State = {part:'filter ulja',brand:'Kubota',model:'D1105'};
  const chart = {url:'https://chart.example/oil',title:'Oil filter cross reference chart',content:[
    '| Kubota HH150-32430 | Z482, D722, D902, D1005, D1105 | WIX 51365 |',
    '| Kubota HH164-32430 | V1505, V2003, V2203, V2403 | Baldwin B7152 |',
    '| Kubota HH1J0-32430 | V3300 | Fram PH1 |'].join('\n')};
  const shop = {url:'https://shop.example/kubota-d1105/oil-filter',title:'Kubota D1105 oil filter',content:'Numbers: HH160-32093, HH164-32430.'};
  const list = {suggestions:['HH164-32430','HH1J0-32430','HH150-32430','HH160-32093'].map(number => ({name:'filter ulja',brand:'Kubota',number,
    alternatives:[{brand:'Baldwin',number:'B7152'}]}))};
  const picks = verify(list,[chart,shop],state);
  expect(picks.map(p=>[p.number,p.fit])).toEqual([['HH150-32430','confirmed'],['HH160-32093','confirmed'],['HH164-32430','disputed']]);
  expect(picks[2].sources).toMatchObject([{url:shop.url,fits:'yes'},{url:chart.url,fits:'no'}]);
  expect(picks.map(p=>p.alternatives)).toEqual([[],[],['Baldwin B7152']]);
  expect(recommend(state,[picks[2]],[])?.message).toContain('Izvori se ne slažu');
  const product = {url:'https://shop.example/hh160-32093',title:'Kubota HH160-32093',content:'Fits:\nD722\nD905\nD1105'};
  expect(verify({suggestions:[list.suggestions[3]]},[product],state)[0].fit).toBe('confirmed');
  const flat = {url:'https://flat.example/a',title:'Filters',content:`HH164-32430 fits V2203 ${'x '.repeat(400)} D1105 uses HH150-32430`};
  expect(verify(list,[flat],state).map(p=>p.number)).toEqual(['HH150-32430']);
});

test('shows one recommendation first and warns when the sources disagree',async({page})=>{
  const chat = await openChat(page,360);
  const state:State = {part:'filter ulja',brand:'Kubota',model:'D1105'};
  const link = (url:string,fits:'yes'|'no') => ({url,title:'x',fits});
  await page.route('**/api/sales',r=>r.fulfill({json:reply(state,{intent:'search'},[],'guided',true)}));
  await page.route('**/api/sales/research',r=>r.fulfill({json:recommend(state,[
    {name:'filter ulja',brand:'Kubota',number:'HH160-32093',fit:'confirmed',sources:[link('https://a.example/','yes')]},
    {name:'filter ulja',brand:'Kubota',number:'HH164-32430',fit:'disputed',sources:[link('https://a.example/','yes'),link('https://b.example/','no')]},
  ],[])}));
  await chat.getByText('Filter ulja za Kubota D1105').click();
  const list = chat.getByRole('list',{name:'Preporučeni dijelovi'});
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await chat.getByRole('button',{name:'Prikaži druge mogućnosti (1)'}).click();
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await expect(list).toContainText('Izvori se ne slažu');
  await expect(list).toContainText('Navodi druge modele: b.example');
  await chat.getByRole('button',{name:'Naruči HH164-32430'}).click();
  await expect(page.getByRole('dialog',{name:'Naručite preporučeni dio'}).getByLabel(/Napomena/)).toHaveValue('Provjeriti odgovara li modelu');
});

test('searches the web first and keeps the recommendation through follow-up questions',()=>{
  let state:State = {};
  const step = (message:string) => {
    state = input.parse(JSON.parse(JSON.stringify({message,state}))).state;
    const plan = guided(message,state);
    let result = reply(advance(state,plan),plan,[],'guided',true);
    if (result.research) result = recommend(result.state,verify(found,pages,result.state),[])!;
    state = result.state;
    return result;
  };
  expect(step('Filter ulja za Kubota D1105').message).toContain('HH160-32093');
  for (const message of ['Daj koji bi dio trebao za filter da narucimx','Koji fiilter ulja odgovora za moju kubotu','uzimam prvi','koliko košta'])
    expect(step(message).picks?.map(p=>p.number)).toEqual(['HH160-32093']);
  expect(state.part).toBe('filter ulja');
  expect(step('Posebna nabavka').sourcing).toBeTruthy();
});

test('ignores questions and impossible years in the description and tolerates typing mistakes',()=>{
  const steps = talk(['Filter ulja za Kubota D1105','Nemam oznaku','202','Koji fiilter ulja odgovora za moju kubotu']);
  expect(steps[3].state.year).toBeUndefined();
  expect(steps[3].state.look).toBeUndefined();
  expect(steps[3].state.part).toBe('filter ulja');
  expect(readPlan({intent:'search',part:'filter ulja',detail:'okrugao, 80 mm',model:'XX-1',quantity:'2',ask:'bogus',code:null},'dva filtera ulja',{}))
    .toEqual({intent:'search',part:'filter ulja',quantity:2});
});

test('shows a web recommendation and orders it with a phone number',async({page})=>{
  const chat = await openChat(page,390);
  const sent:unknown[]=[];
  const state:State = {part:'filter ulja',brand:'Kubota',model:'D1105',quantity:2};
  await page.route('**/api/sales',r=>r.fulfill({json:reply(state,{intent:'search'},[],'guided',true)}));
  await page.route('**/api/sales/research',async r=>{
    await new Promise(done=>setTimeout(done,600));
    const asked = r.request().postDataJSON().state as State;
    return r.fulfill({json:recommend(asked,verify(found,pages,asked),[])});
  });
  await page.route('**/api/requests',r=>{sent.push(r.request().postDataJSON());return r.fulfill({json:{ok:true}});});
  await chat.getByLabel('Poruka prodaji').fill('Koji filter ulja odgovara za Kubotu D1105?');
  await chat.getByLabel('Poruka prodaji').press('Enter');
  await expect(chat.getByText(/Tražim na internetu/)).toBeVisible();
  await expect(chat.getByRole('list',{name:'Preporučeni dijelovi'})).toContainText('Kubota HH160-32093');
  await expect(chat.getByRole('link',{name:'parts.example'})).toHaveAttribute('rel',/noopener/);
  await chat.getByRole('button',{name:'Naruči HH160-32093'}).click();
  const form = page.getByRole('dialog',{name:'Naručite preporučeni dio'});
  await expect(form.getByLabel('Dio ili kataloški broj')).toHaveValue('filter ulja Kubota HH160-32093');
  await form.getByLabel('Telefon za potvrdu').fill('kupac@example.test');
  await form.getByRole('button',{name:'Pošalji narudžbu'}).click();
  await expect(form.getByRole('alert')).toContainText('broj telefona');
  await form.getByLabel('Telefon za potvrdu').fill('061 123 456');
  await form.getByRole('button',{name:'Pošalji narudžbu'}).click();
  await expect(chat.getByText(/Upit je zaprimljen/)).toBeVisible();
  const lead = salesLead.parse(sent[0]);
  expect(lead).toMatchObject({kind:'sourcing',quantity:2,part:'filter ulja Kubota HH160-32093',machine:'Kubota D1105',contact:'061 123 456'});
  expect(lead.transcript[0].products[0]).toContain('HH160-32093');
});

test('offers a call when the web search fails',async({page})=>{
  const chat = await openChat(page,360);
  await page.route('**/api/sales',r=>r.fulfill({json:reply({part:'filter ulja',brand:'Kubota',model:'D1105'},{intent:'search'},[],'guided',true)}));
  await page.route('**/api/sales/research',r=>r.fulfill({status:503,json:{error:'x'}}));
  await chat.getByText('Filter ulja za Kubota D1105').click();
  await expect(chat.getByText(/trenutno nije uspjela/)).toBeVisible();
  await expect(chat.getByRole('button',{name:'Zatraži posebnu nabavku'})).toBeVisible();
});

test('orders directly after review and records only the confirmed transcript',async({page})=>{
  const orders:unknown[] = [];
  await page.route('**/api/requests',r=>{
    orders.push(r.request().postDataJSON());
    return r.fulfill({json:{ok:true}});
  });
  const chat = await openChat(page,390);
  await chat.getByText('Filter ulja za Kubota D1105').click();
  await chat.getByRole('button',{name:'2 komada'}).click();
  await chat.getByRole('button',{name:'Naruči odmah'}).click();
  const form = page.getByRole('dialog',{name:'Pregled narudžbe'});
  await expect(form.getByText('Ukupno 495.00 BAM')).toBeVisible();
  await form.getByLabel('Telefon ili email').fill('061 123 456');
  expect(orders).toHaveLength(0);
  await form.getByRole('button',{name:'Pošalji narudžbu'}).click();
  await expect(chat.getByText(/Narudžba je zaprimljena/)).toBeVisible();
  expect(orders).toHaveLength(1);
  const order = salesLead.parse(orders[0]);
  expect(order).toMatchObject({kind:'order',contact:'061 123 456',partId:41,quantity:2,unitCents:24750,code:'HH-24'});
  expect(order.transcript).toHaveLength(2);
  expect(order.transcript[0].products[0]).toContain('247.50 BAM');
});

test('prepares a sourcing request with part, model, quantity and optional deadline',async({page})=>{
  const chat = await openChat(page,320);
  const sent:unknown[]=[];
  await page.route('**/api/sales',r=>r.fulfill({json:reply({miss:'KM-872',brand:'Kubota',model:'D1105',quantity:3,year:'2014',asked:['part','place','kind','look','model','code']},{intent:'search'},[],'guided')}));
  await page.route('**/api/requests',r=>{sent.push(r.request().postDataJSON());return r.fulfill({json:{ok:true}});});
  await chat.getByLabel('Poruka prodaji').fill('3 kom. KM-872 za Kubota D1105');
  await chat.getByLabel('Poruka prodaji').press('Enter');
  await chat.getByRole('button',{name:'Zatraži posebnu nabavku'}).click();
  const form = page.getByRole('dialog',{name:'Posebna nabavka'});
  await expect(form.getByLabel('Dio ili kataloški broj')).toHaveValue('KM-872');
  await expect(form.getByLabel('Marka, model stroja ili motor')).toHaveValue('Kubota D1105');
  await expect(form.getByLabel('Količina')).toHaveValue('3');
  await expect(form.getByLabel(/Napomena/)).toHaveValue('Godište: 2014');
  await form.getByLabel(/Napomena/).fill('Do petka');
  await form.getByLabel('Telefon ili email').fill('sales@example.test');
  await form.getByRole('button',{name:'Pošalji upit'}).click();
  await expect(chat.getByText(/Upit je zaprimljen/)).toBeVisible();
  expect(salesLead.parse(sent[0])).toMatchObject({kind:'sourcing',quantity:3,part:'KM-872',machine:'Kubota D1105',notes:'Do petka'});
});

test('intercepts contact in chat before AI, supports cancelling and asks for explicit submission',async({page})=>{
  const chat=await openChat(page,360);
  const sent:unknown[]=[];
  let calls=0;
  page.on('request',r=>{if (r.url().endsWith('/api/sales')) calls++;});
  await page.route('**/api/requests',r=>{sent.push(r.request().postDataJSON());return r.fulfill({json:{ok:true}});});
  const field = chat.getByLabel('Poruka prodaji');
  await field.fill('Trebam ponudu za motor, sales@example.test');
  await field.press('Enter');
  const form=page.getByRole('dialog',{name:'Ponuda'});
  await expect(form.getByLabel('Telefon ili email')).toHaveValue('sales@example.test');
  await form.getByRole('button',{name:'Zatvori',exact:true}).click();
  expect(sent).toHaveLength(0);
  await field.press('Enter');
  await form.getByRole('button',{name:'Pošalji upit'}).click();
  await expect(chat.getByText(/Upit je zaprimljen/)).toBeVisible();
  expect(calls).toBe(0);
  const lead = salesLead.parse(sent[0]);
  expect(lead.transcript[0].customer).toContain('ponudu za motor');
  expect(lead.transcript[0].customer).not.toContain('@');
});

test('admin sees conversations in a separate tab and can resolve a customer request',async({page})=>{
  await page.setViewportSize({width:390,height:800});
  let done=false;
  await page.route('**/api/admin/session',r=>r.fulfill({json:{authenticated:true,role:'admin',roleLabel:'Admin',permissions:{canRead:true,canEdit:true,canDelete:true}}}));
  await page.route('**/api/invoices**',r=>r.fulfill({json:{items:[],total:0,page:1,pageSize:20,hasMore:false}}));
  await page.route('**/api/admin/overview',r=>r.fulfill({json:{total:1,normal:1,low:0,empty:0,pending:0,openChats:1,requests:[]}}));
  await page.route('**/api/admin/conversations**',r=>{
    if (r.request().method()==='PATCH') {
      expect(r.request().postDataJSON()).toEqual({id:7,done:true});
      done=true;
      return r.fulfill({json:{ok:true}});
    }
    return r.fulfill({json:{items:[{id:7,kind:'sourcing',contact:'061 123 456',details:'KM-872',stock:null,
      created_at:'2026-12-28T08:00:00Z',resolved_at:done?'2026-12-28T09:00:00Z':null,
      transcript:[{customer:'Imate li ovaj dio?',assistant:'Provjerimo nabavku.',products:[]}]}],more:false}});
  });
  await page.goto('/admin');
  await page.getByRole('tab',{name:/Razgovori/}).click();
  await page.getByText(/Prikaži razgovor/).click();
  await expect(page.getByText(/Imate li ovaj dio/)).toBeVisible();
  await expect(page.getByRole('link',{name:'Pozovi kupca'})).toHaveAttribute('href','tel:061123456');
  await page.getByRole('button',{name:'Označi riješenim'}).click();
  await expect(page.getByRole('button',{name:'Ponovo otvori'})).toBeVisible();
  expect(done).toBeTruthy();
});
