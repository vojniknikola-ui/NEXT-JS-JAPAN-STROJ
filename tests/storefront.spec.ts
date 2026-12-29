import { test, expect } from '@playwright/test';
import { serverHasCatalog } from './catalog-server';

const item = {
  id: 82, title: 'Filter zraka', brand: 'TestBrand', sku: 'FILTER-82', model: 'D1105',
  catalogNumber: '6A32/1 + Ž', price: '58.50', priceWithVAT: '58.50', priceWithoutVAT: '50.00',
  currency: 'BAM', stock: 3, imageUrl: null, delivery: 'available',
};

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route('**/api/cart', route => route.fulfill({ json: [] }));
  await page.route('**/api/categories', route => route.fulfill({ json: [] }));
  await page.route('**/api/parts**', route => route.fulfill({ json: { items: [item], hasMore: false } }));
});

test('shows article names and brand shortcuts from the catalog even without a photo', async ({ page, request }) => {
  test.skip(await serverHasCatalog(request), 'Replaces the API with invented parts.');
  await page.goto('/');
  const featured = page.getByTestId('home-featured-card');
  await expect(featured).toContainText(item.title);
  await expect(featured).toContainText('Nema slike');
  await expect(page.getByRole('link', { name: item.brand, exact: true })).toHaveAttribute('href', '/dijelovi/testbrand');
});

test('carries the catalog number from home to the results and clears the URL', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox').fill(item.catalogNumber);
  const request = page.waitForRequest(req => {
    const url = new URL(req.url());
    return url.pathname === '/api/parts' && url.searchParams.get('q') === item.catalogNumber;
  });
  await page.getByRole('button', { name: 'Pretraži katalog' }).click();
  await request;
  const search = page.getByTestId('catalog-search');
  await expect(search).toHaveValue(item.catalogNumber);
  await page.getByRole('button', { name: 'Obriši pretragu' }).click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(page).toHaveURL(/\/catalog$/);
});

test('keeps mobile filter selection after Escape and restores focus to the opener', async ({ page, request }) => {
  test.skip(await serverHasCatalog(request), 'Replaces the API with invented parts.');
  await page.goto('/catalog');
  const open = page.getByTestId('catalog-mobile-filters-open');
  await open.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('checkbox', { name: item.brand }).check();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await expect(open).toContainText('(1)');
  await page.getByTestId('catalog-clear-filters').click();
  await expect(open).toHaveText('Filteri');
});

test('links category shortcuts to search and confirms adding an item on mobile', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Filteri', exact: true }).click();
  await expect(page.getByTestId('catalog-search')).toHaveValue('filter');
  const add = page.getByTestId(`add-to-cart-${item.id}`);
  await add.click();
  await expect(add).toHaveText('Dodano');
  await expect(page.getByTestId('nav-cart-mobile')).toContainText('1');
});
