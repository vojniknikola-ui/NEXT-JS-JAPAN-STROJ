import { expect, test, type Page } from '@playwright/test';

const pixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const session = (role: string) => ({ authenticated: true, role, roleLabel: role, permissions: { canRead: true, canEdit: true, canDelete: role === 'admin' } });
const png = () => ({ name: 'deklaracija.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') });

// One shared list stands in for the server, so two pages behave like a phone and a computer.
function shop() {
  const image = (id: number, kind: string, position: number | null) => ({ id, kind, url: pixel, thumbUrl: pixel, blurData: null, pageUrl: kind === 'web' ? 'https://dijelovi.example/filter' : null, title: null, position });
  const draft = {
    id: 7, rev: 1, status: 'reading', step: 'Čitam dokument', note: '', fields: {} as Record<string, unknown>, sources: {} as Record<string, string>,
    info: {} as Record<string, unknown>, images: [image(1, 'photo', 0)], partId: null as number | null, createdAt: '2026-01-01T00:00:00Z',
  };
  const state = { open: false, published: undefined as unknown };
  const finish = () => Object.assign(draft, {
    rev: draft.rev + 1, status: 'ready', step: null, images: [image(1, 'photo', null), image(2, 'web', null)],
    fields: { title: 'Filter ulja', catalogNumber: 'HH164-32430', sku: 'HH164-32430', brand: 'Kubota', model: 'D1105', categoryId: 1, stock: 5, ...draft.fields },
    sources: { title: 'guess', catalogNumber: 'photo', model: 'web', ...draft.sources }, info: { check: ['model'] },
  });
  const connect = async (page: Page, role = 'admin') => {
    await page.route('**/api/admin/session', r => r.fulfill({ json: session(role) }));
    await page.route('**/api/categories', r => r.fulfill({ json: [{ id: 1, name: 'Filteri', slug: 'filteri' }] }));
    await page.route('**/api/parts?**', r => r.fulfill({ json: { items: [], total: 0 } }));
    await page.route('**/api/admin/intake**', r => r.fulfill(r.request().method() === 'POST' ? (state.open = true, { status: 201, json: { ids: [7], draft } })
      : { json: { tag: String(draft.rev), total: state.open ? 1 : 0, drafts: state.open ? [draft] : [], ai: true, google: false } }));
    await page.route('**/api/admin/intake/7', r => {
      const { fields = {}, chosen } = r.request().postDataJSON() as { fields?: object; chosen?: number[] };
      Object.assign(draft.fields, fields);
      Object.keys(fields).forEach(key => { draft.sources[key] = 'user'; });
      if (chosen) draft.images = draft.images.map(item => ({ ...item, position: chosen.includes(item.id) ? chosen.indexOf(item.id) : null }));
      draft.rev++;
      return r.fulfill({ json: { draft } });
    });
    await page.route('**/api/admin/intake/7/publish', r => {
      state.published = { ...draft.fields, ...r.request().postDataJSON() };
      Object.assign(draft, { status: 'added', partId: 12, rev: draft.rev + 1 });
      return r.fulfill({ status: 201, json: { id: 12 } });
    });
    await page.goto('/admin#novi');
  };
  return { draft, state, finish, connect };
}

test('dio uslikan telefonom otvara se, dorađuje i dodaje na računaru', async ({ browser }) => {
  const server = shop();
  const phone = await (await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true })).newPage();
  const desk = await (await browser.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
  await server.connect(desk);
  await server.connect(phone);
  await expect(desk.getByText('Nema nacrta.')).toBeVisible();
  await expect(phone.locator('input[capture=environment]')).toHaveCount(1);

  await phone.locator('input[capture=environment]').setInputFiles(png());
  await expect(phone.getByAltText('Odabrana slika 1')).toBeVisible();
  await phone.getByRole('button', { name: 'Popuni podatke' }).click();
  await expect(phone.getByRole('button', { name: /Čitam dokument/ })).toBeVisible();
  const editor = desk.getByLabel('Uređivanje nacrta');
  await expect(editor.getByText(/Čitam dokument/)).toBeVisible({ timeout: 10_000 });

  server.finish();
  await expect(editor.getByLabel('Kataloški broj')).toHaveValue('HH164-32430', { timeout: 10_000 });
  await expect(editor.getByText('Provjerite · s interneta')).toBeVisible();
  await expect(editor.getByText('Nedostaje: cijena, slika')).toBeVisible();
  await editor.getByLabel('Cijena sa PDV-om (KM)').fill('1.250,50');
  await editor.getByRole('button', { name: /Koristi sliku .*dijelovi\.example/ }).click();
  await expect(editor.getByText('Spremno', { exact: true })).toBeVisible();

  await phone.getByRole('button', { name: /Filter ulja/ }).click();
  await expect(phone.getByLabel('Cijena sa PDV-om (KM)')).toHaveValue('1250,50', { timeout: 10_000 });
  expect(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(phone.getByRole('button', { name: 'Dodaj u katalog' })).toBeInViewport();

  await editor.getByRole('button', { name: 'Dodaj u katalog' }).click();
  await expect(desk.getByTestId('app-toast').filter({ hasText: 'Dio je dodan u katalog' })).toBeVisible();
  expect(server.state.published).toMatchObject({ title: 'Filter ulja', priceWithVAT: 1250.5, visible: true });
  await expect(phone.getByRole('link', { name: 'Otvori artikal' })).toHaveAttribute('href', '/product/12', { timeout: 10_000 });
});

test('editor nema AI unos, a obična forma ostaje', async ({ page }) => {
  let calls = 0;
  page.on('request', request => { if (request.url().includes('/api/admin/intake')) calls++; });
  await shop().connect(page, 'editor');
  await expect(page.getByRole('tab', { name: /Razgovori/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: /Novi dio/ })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Dodaj novi dio' })).toBeVisible();
  expect(calls).toBe(0);
});
