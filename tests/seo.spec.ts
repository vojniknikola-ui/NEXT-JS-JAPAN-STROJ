import { test, expect } from '@playwright/test';
import { serverHasCatalog } from './catalog-server';

const structured = (html: string) => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1] ?? '{"@graph":[]}')['@graph'] as Record<string, unknown>[];

test('search engines get the part, its price and a canonical address without scripts', async ({ request }) => {
  test.skip(!await serverHasCatalog(request), 'Needs a server with a catalogue.');
  const map = await (await request.get('/sitemap.xml')).text();
  const path = map.match(/\/product\/\d+/)![0];
  const html = await (await request.get(path)).text();
  const product = structured(html).find(item => item['@type'] === 'Product')!;
  expect(html).toContain(`<title>${String(product.name).replace(/&/g, '&amp;')} | JapanStroj</title>`);
  expect(html).toMatch(new RegExp(`rel="canonical" href="[^"]+${path}"`));
  expect(html.match(/<h1/g)).toHaveLength(1);
  const catalog = await (await request.get('/catalog')).text();
  expect(new Set(catalog.match(/href="\/product\/\d+/g)).size).toBe(12);
  expect(catalog).not.toContain('noindex');
});

test('every make and engine page in the sitemap opens and lists parts', async ({ request }) => {
  test.skip(!await serverHasCatalog(request), 'Needs a server with a catalogue.');
  const map = await (await request.get('/sitemap.xml')).text();
  const paths = [...new Set(map.match(/\/dijelovi\/[^<]+/g))];
  expect(paths.length).toBeGreaterThan(0);
  await Promise.all(paths.map(async path => {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(await response.text(), path).toMatch(/href="\/product\/\d+/);
  }));
});

test('missing parts and makes return 404, and searches stay out of the index', async ({ request }) => {
  expect((await request.get('/product/abc')).status()).toBe(404);
  expect((await request.get('/dijelovi/nema-ove-marke')).status()).toBe(404);
  expect(await (await request.get('/catalog?q=klip')).text()).toContain('content="noindex, follow"');
});

test('a shared link shows the text of its own page and a picture that opens', async ({ request }) => {
  const meta = (html: string, name: string) => html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`))?.[1];
  const product = (await (await request.get('/sitemap.xml')).text()).match(/\/product\/\d+/)?.[0];
  for (const path of ['/', '/catalog', '/dijelovi', '/services', '/contact', '/manuals', '/manuals/kubota-v2203', ...(product ? [product] : [])]) {
    const html = await (await request.get(path)).text();
    expect(meta(html, 'og:description'), path).toBe(meta(html, 'description'));
    expect(meta(html, 'description')!.length, path).toBeLessThanOrEqual(170);
    const image = meta(html, 'og:image')!;
    expect(image, path).toMatch(/^https:/);
    if (image.includes('/opengraph-image')) expect((await request.get(new URL(image).pathname)).headers()['content-type'], path).toBe('image/jpeg');
  }
});

test('visitors cannot list hidden parts', async ({ request }) => {
  test.skip(!await serverHasCatalog(request), 'Needs a server with a catalogue.');
  expect((await (await request.get('/api/parts?status=inactive')).json()).items).toEqual([]);
});

test('robots, legal pages, old links and security headers are in place', async ({ request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain('/sitemap.xml');
  for (const path of ['/uslovi', '/privatnost', '/dijelovi']) expect((await request.get(path)).status(), path).toBe(200);
  const old = await request.get('/?page_id=57', { maxRedirects: 0 });
  expect(old.status()).toBe(308);
  expect(old.headers().location).toContain('/contact');
  const headers = (await request.get('/')).headers();
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-powered-by']).toBeUndefined();
  expect((await request.post('/api/seed')).status()).toBe(404);
});

test('engine manuals open, keep the page layout on a phone and offer the parts', async ({ page, request }) => {
  const stocked = await serverHasCatalog(request);
  const map = await (await request.get('/sitemap.xml')).text();
  const paths = [...new Set(map.match(/\/manuals\/[^<]+/g))];
  expect(paths).toHaveLength(6);
  await page.setViewportSize({ width: 360, height: 780 });
  for (const path of paths) {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(360);
    // Every link inside the guide must have a target.
    expect(await page.evaluate(() => [...document.querySelectorAll('main a[href^="#"]')].filter(a => !document.getElementById(a.getAttribute('href')!.slice(1))).length), path).toBe(0);
    if (stocked) expect(await page.locator('#popravke a[href^="/product/"]').count(), path).toBeGreaterThan(3);
  }
  expect((await request.get('/manuals/nema')).status()).toBe(404);
  await page.goto(paths[0]);
  await page.getByRole('button', { name: 'Zatraži ponudu' }).first().click();
  await expect(page.getByRole('dialog').getByRole('textbox').first()).toHaveValue(/Zamjena dihtunga glave, motor Kubota V2203/);
});

test('catalog keeps a search typed before the scripts are ready', async ({ page, request }) => {
  test.skip(!await serverHasCatalog(request), 'Needs a server with a catalogue.');
  let release = () => {};
  const ready = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/_next/static/chunks/**', async route => { await ready; await route.continue(); });
  await page.goto('/catalog', { waitUntil: 'commit' });
  const search = page.getByTestId('catalog-search');
  await search.fill('nepostojeci12345');
  release();
  await expect(page.getByText('Nema rezultata')).toBeVisible();
  await expect(search).toHaveValue('nepostojeci12345');
});
