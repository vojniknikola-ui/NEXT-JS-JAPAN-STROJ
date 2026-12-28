import { test, expect, type Page } from '@playwright/test';
import { advance, guided, input, interpretation, question, reply, type State } from '../src/lib/sales/dialogue';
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
  expect(reply({code:'XY-12'},plan,[],'deepseek').offer).toBeTruthy();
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
    expect(r.request().postDataJSON()).toMatchObject({partId:41,kind:'stock',contact:'shop@example.test'});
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
