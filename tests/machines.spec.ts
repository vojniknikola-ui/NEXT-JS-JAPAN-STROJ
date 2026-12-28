import { expect, test, type Page } from '@playwright/test';
import { directory, exactMachine, identifyModel, label, machineKey, matchingMachines, withCatalog } from '../src/lib/machines/directory';
import { advance, guided, input, reply, type State } from '../src/lib/sales/dialogue';

const machine = {brand:'Kubota',model:'KX027-4'};
const rows = [{brand:'KUBOTA',model:'KX 027 4'},machine,{brand:'CAT',model:'320D'},{brand:'Kubota',model:'D1105'}];
const open = (page:Page,name:string) => page.getByRole('button',{name,exact:true}).click();

test('every model round-trips, with no duplicates or invented engine assignments',()=>{
  expect(directory.length).toBeGreaterThan(500);
  expect(new Set(directory.map(m=>machineKey(label(m)))).size).toBe(directory.length);
  for (const m of directory) expect(exactMachine(label(m))).toEqual(m);
  expect(identifyModel('320')).toBeUndefined();
  expect(identifyModel('KX 027-4')).toMatchObject(machine);
  expect(identifyModel('D1105')?.kind).toBe('Motor');
  expect(exactMachine('Cat 320D2')?.model).toBe('320D2');
  expect(exactMachine('CAT 320D22')).toBeUndefined();
});

test('catalog labels are de-duplicated and unknown machines are still available',()=>{
  const merged = withCatalog([...rows,{brand:'Marka X',model:'Novo-1'}]);
  expect(merged.filter(m=>m.listed)).toHaveLength(4);
  expect(matchingMachines('cubota kx0274',merged)[0]).toMatchObject({...machine,listed:true});
  expect(matchingMachines('Novo1',merged)[0]).toMatchObject({brand:'Marka X',listed:true});
  expect(matchingMachines('d1105',merged)[0].kind).toBe('Motor');
});

test('guided chat recognizes common spelling and keeps a choice through a shipping question',()=>{
  expect(guided('Tražim filter ulja za cubotu kx 027 4',{})).toMatchObject({...machine,part:'filter ulja'});
  expect(guided('Filter za KX027-4',{})).toMatchObject(machine);
  expect(guided('Trebam dva filtera zraka za CAT 320D2',{})).toMatchObject({brand:'Caterpillar',model:'320D2',quantity:2});
  expect(guided('KX027-4',{awaiting:'code'}).code).toBe('KX027-4');
  const state:State={...machine,part:'filter ulja',ids:[23,18],awaiting:'choice'};
  const plan = guided('Koliko košta dostava?',state);
  const answer = reply(advance(state,plan),plan,[],'guided');
  expect(advance(answer.state,guided('Drugi',answer.state)).selected).toBe(18);
  expect(input.safeParse({message:'Odabir',state,choice:3}).success).toBe(false);
  expect(input.safeParse({message:'Odabir',state,choice:1,machine}).success).toBe(false);
});

test.beforeEach(async ({page})=>{
  await page.setViewportSize({width:360,height:760});
  await page.route('**/api/machines',r=>r.fulfill({json:rows}));
  await page.route('**/api/cart',r=>r.fulfill({json:[]}));
});

test('selecting a listed machine opens the catalog with its complete label',async ({page})=>{
  await page.goto('/');
  await open(page,'Odaberi stroj');
  await page.getByLabel('Iz kataloga').check();
  await expect(page.getByRole('status').filter({hasText:'Broj oznaka'})).toHaveText('Broj oznaka · 3');
  const field=page.getByLabel('Pretraga po marki ili oznaci');
  await field.fill('KX0274');
  await field.press('Enter');
  await expect(page.getByTestId('catalog-search')).toHaveValue('Kubota KX027-4');
});

test('manual entry, model and engine are editable independently',async ({page})=>{
  await page.goto('/');
  await open(page,'Moji strojevi');
  await open(page,'Izaberi model');
  await open(page,'Kubota KX027-4');
  await open(page,'Izaberi motor');
  await page.getByLabel('Pretraga po marki ili oznaci').fill('4TNV98');
  await open(page,'Yanmar 4TNV98');
  const dialog=page.getByRole('dialog',{name:'Moji strojevi'});
  await expect(dialog.getByLabel('Marka',{exact:true})).toHaveValue('Kubota');
  await expect(dialog.getByLabel('Model',{exact:true})).toHaveValue('KX027-4');
  await expect(dialog.getByLabel('Motor (opcionalno)')).toHaveValue('4TNV98');
  await dialog.getByLabel('Model',{exact:true}).fill('Poseban-8');
  await open(page,'Sačuvaj stroj');
  await expect(dialog.getByText('Kubota Poseban-8')).toBeVisible();
});

test('picker works with no database response and no horizontal scroll on a small phone',async ({page})=>{
  await page.setViewportSize({width:320,height:650});
  await page.route('**/api/machines',r=>r.fulfill({status:503,json:[]}));
  await page.goto('/');
  await open(page,'Odaberi stroj');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button',{name:'Kubota KX027-4'})).toBeVisible();
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight+1)).toBeTruthy();
  await open(page,'Motori');
  await page.getByLabel('Pretraga po marki ili oznaci').fill('d1105');
  await expect(dialog.getByRole('button',{name:'Kubota D1105'})).toBeVisible();
});

test('chat carries the chosen model and supports comparison, selection and going back',async ({page})=>{
  const products = [11,12].map(id=>({id,name:'Filter ulja',catalogNumber:'AA-'+id,...machine,stock:2,priceWithVAT:id,imageUrl:''}));
  await page.route('**/api/sales',r=>{
    const body = r.request().postDataJSON();
    const json = body.machine ? {state:machine,products:[],message:'Koji dio trebate?',suggestions:['Filter ulja']} :
      body.choice ? {state:{...machine,ids:[12]},products:[products[1]],message:'Koliko komada?',suggestions:[]} :
      {state:{...machine,ids:[11,12]},products,message:'Koji dio želite?',suggestions:[]};
    if (body.machine) expect(body.machine).toEqual(machine);
    if (body.choice) expect(body.choice).toBe(2);
    if (!body.machine) expect(body.state.model).toBe(machine.model);
    return r.fulfill({json:{...json,mode:'guided'}});
  });
  await page.goto('/');
  await open(page,'Razgovor s prodajom');
  await open(page,'Odaberi stroj ili motor');
  await open(page,'Kubota KX027-4');
  await open(page,'Filter ulja');
  await open(page,'Odaberi AA-12');
  await expect(page.getByRole('dialog').getByText('12.00 BAM')).toBeVisible();
  await open(page,'Prethodni korak');
  await expect(page.getByRole('list',{name:'Poređenje dijelova'})).toBeVisible();
});

test('admin fills editable fields and tests the integration with no customer payload',async ({page})=>{
  await page.route('**/api/admin/session',r=>r.fulfill({json:{authenticated:true,role:'admin',roleLabel:'Admin',permissions:{canRead:true,canEdit:true,canDelete:true}}}));
  await page.route('**/api/invoices**',r=>r.fulfill({json:{items:[],total:0,page:1,pageSize:20,hasMore:false}}));
  await page.route('**/api/admin/overview',r=>r.fulfill({json:{total:2,normal:2,low:0,empty:0,pending:0,requests:[],assistant:{configured:true,dailyLimit:300,model:'deepseek'}}}));
  await page.route('**/api/admin/assistant',r=>{
    expect(r.request().method()).toBe('POST');
    expect(r.request().postData()).toBeNull();
    expect(r.request().headers()['x-japanstroj-test']).toBe('assistant');
    return r.fulfill({json:{ok:true,message:'Veza je potvrđena.'}});
  });
  await page.goto('/admin');
  await open(page,'Popuni marku i model');
  await open(page,'Kubota KX027-4');
  await expect(page.locator('#part-brand')).toHaveValue('Kubota');
  await expect(page.locator('#part-model')).toHaveValue('KX027-4');
  await open(page,'Provjeri vezu');
  await expect(page.getByText('Veza je potvrđena.')).toBeVisible();
});
