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
