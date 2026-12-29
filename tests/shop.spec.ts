import { test, expect } from '@playwright/test';
import { serverHasCatalog } from './catalog-server';
import { unitPrice } from '../src/lib/pricing';

const part = {
  id: 24, title: 'Filter ulja', sku: 'SKU24', brand: 'Kubota', model: 'D1105', catalogNumber: 'HH-24',
  price: '275.00', priceWithVAT: '275.00', priceWithoutVAT: '235.04', currency: 'BAM', discount: '10',
  stock: 2, delivery: 'available', imageUrl: '/bager.webp', originLabel: 'Originalni dio',
};
const row = {quantity: 2, part: {...part, name:part.title, priceWithVAT:275, discount:10}};

test.beforeEach(async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    const json = path === '/api/parts' ? {items:[part],hasMore:false} :
      path === '/api/parts/24' ? {...part,images:[{url:'/dijelovi.webp'}]} :
      path === '/api/related' ? [{...part,id:25,title:'Filter goriva',reason:'Isti model'}] :
      path === '/api/brands' ? ['Kubota','Yanmar','Perkins'] : [];
    return route.fulfill({json});
  });
});

test('rounds per unit and applies a discount even when only the base price exists', () => {
  expect(unitPrice({price:'10.05',discount:'10'})).toBe(9.05);
  expect(unitPrice(part)).toBe(247.5);
});

test('uses final cart prices for savings, shipping and the stock limit', async ({page}) => {
  await page.route('**/api/cart', r => r.fulfill({json: [row]}));
  await page.goto('/cart');
  await expect(page.getByTestId('cart-total')).toHaveText('495.00 BAM');
  await expect(page.getByText('Ušteda 55.00 BAM')).toBeVisible();
  await expect(page.getByText(/Još 5.00 BAM/)).toBeVisible();
  await expect(page.getByTestId('cart-increase-24')).toBeDisabled();
  await page.getByTestId('cart-decrease-24').click();
  await expect(page.getByTestId('cart-total')).toHaveText('247.50 BAM');
});

test('shows global brands and an explicit origin label on the catalog card', async ({ page, request }) => {
  test.skip(await serverHasCatalog(request), 'Replaces the API with invented parts.');
  await page.goto('/catalog');
  await expect(page.getByText('Originalni dio')).toBeVisible();
  await page.getByTestId('catalog-mobile-filters-open').click();
  await expect(page.getByRole('dialog').getByLabel('Perkins')).toBeVisible();
});

test('selects a result from the suggestions with a keyboard', async ({page}) => {
  await page.goto('/');
  const search = page.getByRole('searchbox');
  await search.fill('filter');
  await expect(page.getByRole('option')).toContainText('247.50 BAM');
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(page).toHaveURL(/product\/24$/);
});

test('saves and reuses an engine on this device', async ({page}) => {
  await page.goto('/');
  const open = page.getByRole('button',{name:'Moji strojevi'});
  await open.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Marka').fill('Kubota');
  await dialog.getByLabel('Model').fill('KX027-4');
  await dialog.getByLabel(/Motor/).fill('D1105');
  await dialog.getByRole('button',{name:'Sačuvaj stroj'}).click();
  await expect(dialog.getByText('Kubota KX027-4')).toBeVisible();
  await page.reload();
  await open.click();
  await dialog.getByRole('link',{name:'Motor D1105'}).click();
  await expect(page.getByTestId('catalog-search')).toHaveValue('D1105');
});

test('keeps a failed quote and supports retry', async ({page}) => {
  let submissions = 0;
  await page.route('**/api/requests', async route => {
    expect(route.request().postDataJSON()).toMatchObject({kind:'quote',details:'Pumpa vode'});
    if (++submissions === 1) return route.fulfill({status:503,json:{error:'Pokušajte ponovo.'}});
    await route.fulfill({status:201,json:{ok:true}});
  });
  await page.goto('/catalog');
  await page.getByRole('button',{name:'Zatraži ponudu'}).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').first().fill('Pumpa vode');
  await dialog.getByRole('textbox').last().fill('kupac@example.com');
  const submit = dialog.getByRole('button',{name:'Pošalji upit'});
  await submit.click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await submit.click();
  await expect(page.getByTestId('app-toast')).toContainText('Upit je zaprimljen');
});

test('offers a stock request and announces new stock on return', async ({ page, request }) => {
  test.skip(await serverHasCatalog(request), 'Replaces the API with invented parts.');
  await page.route('**/api/parts/24', r => r.fulfill({json:{...part,stock:0}}));
  await page.goto('/product/24');
  await expect(page.getByTestId('product-add-to-cart')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Obavijesti me kada stigne'})).toBeVisible();
  await page.getByRole('button',{name:'Prati dostupnost na ovom uređaju'}).click();
  await page.route('**/api/stock**', r => r.fulfill({json:[{id:24,title:part.title}]}));
  await page.goto('/');
  await expect(page.getByRole('link',{name:/Ponovo na stanju/})).toHaveAttribute('href','/product/24');
  await page.getByRole('button',{name:'Skloni'}).click();
  await expect(page.getByText(/Ponovo na stanju/)).toHaveCount(0);
});

test('keeps the mobile order control visible, links related parts and supports zoom', async ({ page, request }) => {
  test.skip(await serverHasCatalog(request), 'Replaces the API with invented parts.');
  await page.goto('/product/24');
  const add = page.getByTestId('product-add-to-cart');
  await expect(add).toBeInViewport();
  await page.getByRole('button',{name:'Povećaj sliku'}).click();
  const viewer = page.getByRole('dialog');
  await viewer.getByRole('button',{name:'Povećaj'}).click();
  await expect(viewer.getByRole('button',{name:'Smanji'})).toBeVisible();
  await viewer.getByRole('button',{name:'Sljedeća slika'}).click();
  await expect(viewer.getByText('2 / 2')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('heading',{name:'Povezani dijelovi'}).scrollIntoViewIfNeeded();
  await expect(add).toBeInViewport();
  await expect(page.getByRole('link',{name:'Detalji za Filter goriva'})).toHaveAttribute('href','/product/25');
});

test('keeps input when invoice storage fails and permits a retry', async ({page}) => {
  await page.route('**/api/cart', r => r.fulfill({json: [row]}));
  await page.route('**/api/generate-invoice', async r => {
    expect(r.request().postDataJSON().cartTotal).toBe(495);
    await r.fulfill({status:503,json:{error:'Spremanje nije potvrđeno.'}});
  });
  await page.goto('/cart');
  await page.getByTestId('open-proforma-modal').click();
  for (const [field,value] of Object.entries({
    'company-name':'Test d.o.o.', 'id-number':'123456', 'pdv-number':'123456',
    'contact-name':'Ime Prezime', 'company-address':'Adresa 1', 'contact-email':'kupac@example.com',
  })) await page.locator('#invoice-'+field).fill(value);
  await page.getByTestId('generate-proforma-button').click();
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveText('Spremanje nije potvrđeno.');
  await expect(page.locator('#invoice-company-name')).toHaveValue('Test d.o.o.');
  await expect(page.getByTestId('generate-proforma-button')).toHaveText('Pokušaj ponovo');
});

test('lets the shop process a restock contact after arrival', async ({page}) => {
  let done = false;
  await page.route('**/api/admin/session', r => r.fulfill({json:{authenticated:true,role:'admin',roleLabel:'Admin',
    permissions:{canRead:true,canEdit:true,canDelete:true}}}));
  await page.route('**/api/invoices**',r => r.fulfill({json:{items:[],page:1,pageSize:20,total:0,hasMore:false}}));
  await page.route('**/api/admin/overview', r => r.fulfill({json:{total:1,empty:0,normal:0,low:1,pending:done?0:1,
    requests:[{id:4,kind:'stock',details:'Filter ulja',contact:'kupac@example.com',stock:2,
      created_at:'2026-01-01',resolved_at:done?'2026-01-02':null}]}}));
  await page.route('**/api/requests', async r => {
    expect(r.request().method()).toBe('PATCH');
    expect(r.request().postDataJSON()).toEqual({id:4,done:true});
    done=true;
    await r.fulfill({json:{ok:true}});
  });
  await page.goto('/admin');
  await page.getByText(/Ponude i obavijesti o zalihama/).click();
  await expect(page.getByText(/Stiglo, javite kupcu/)).toBeVisible();
  await page.getByRole('button',{name:'Označi kao obrađeno'}).click();
  await expect(page.getByRole('button',{name:'Ponovo otvori'})).toBeVisible();
});
