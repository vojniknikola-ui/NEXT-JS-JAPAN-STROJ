import { test, expect } from '@playwright/test';
import { serverHasCatalog } from './catalog-server';

const part = {
  id: 7, title: 'Mitsubishi  Klip motora', brand: 'Mitsubishi ', sku: 'JS-7', model: 'S4S', catalogNumber: '32A17-00100',
  price: '100.00', priceWithVAT: '117.00', priceWithoutVAT: '100.00', currency: 'BAM', stock: 3,
  delivery: 'available', imageUrl: null, spec1: 'Prečnik: 94 mm', spec2: 'STD',
};

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/api/parts/7') return route.fulfill({ json: part });
    if (pathname === '/api/related') return route.fulfill({ json: [8, 9, 10].map(id => ({ ...part, id, reason: 'Isti model' })) });
    return route.fulfill({ json: [] });
  });
});

test('unknown address shows the branded page with a working search', async ({ page }) => {
  const response = await page.goto('/nema-ove-stranice');
  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle('Stranica nije pronađena | JapanStroj');
  await page.getByRole('searchbox').fill('klip');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/catalog\?q=klip$/);
});

test('product names the tab, reads labelled specs and keeps related parts inside a phone screen', async ({ page, request }) => {
  test.skip(await serverHasCatalog(request), 'Replaces the API with invented parts.');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/product/7');
  await expect(page).toHaveTitle('Mitsubishi Klip motora S4S 32A17-00100 | JapanStroj');
  // Any later change in <head> must not send the title into an endless rewrite.
  const writes = await page.evaluate(async () => {
    let count = 0;
    const observer = new MutationObserver(records => { count += records.filter(record => record.target.nodeName === 'TITLE').length; });
    observer.observe(document.head, { childList: true, subtree: true });
    document.head.append(document.createElement('meta'));
    await new Promise(resolve => setTimeout(resolve, 300));
    return count;
  });
  expect(writes).toBeLessThan(5);
  await expect(page.getByRole('listitem').filter({ hasText: 'Prečnik' })).toContainText('94 mm');
  await expect(page.getByText('Isti model')).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('search stays above the navigation on a phone held sideways', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/');
  const search = await page.getByRole('searchbox').boundingBox();
  const nav = await page.getByRole('navigation', { name: 'Mobilna navigacija' }).boundingBox();
  expect(search!.y + search!.height).toBeLessThanOrEqual(nav!.y);
});

test('services and manuals lead to the shop with the chosen subject', async ({ page }) => {
  await page.goto('/services');
  await expect(page.getByRole('link', { name: 'Zatraži ponudu: Remont motora' })).toHaveAttribute('href', /wa\.me\/38761936935\?text=.*Remont%20motora/);
  await page.goto('/manuals');
  await page.getByRole('button', { name: 'Tehničke sheme' }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
});
