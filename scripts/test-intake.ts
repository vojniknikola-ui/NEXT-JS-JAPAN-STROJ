// npx tsx --test scripts/test-intake.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAdminSessionCookie } from '../src/lib/auth/adminSession';
import { isInternal, download } from '../src/lib/intake/download';
import { amount, missing } from '../src/lib/intake/fields';
import { line, manual, result } from '../src/lib/intake/lines';
import { fromLine } from '../src/lib/intake/read';
import { confirmed, picturesOn } from '../src/lib/intake/web';
import { normalize } from '../src/lib/sales/dialogue';
import { GET, POST } from '../src/app/api/admin/intake/route';
import { DELETE, PATCH } from '../src/app/api/admin/intake/[id]/route';
import { POST as addImage } from '../src/app/api/admin/intake/[id]/images/route';
import { POST as read } from '../src/app/api/admin/intake/[id]/read/route';
import { POST as publish } from '../src/app/api/admin/intake/[id]/publish/route';

const categories = [{ id: 1, name: 'Filteri' }, { id: 9, name: 'Ostalo' }];
const part = (values: object) => line.parse({ title: 'Filter ulja', ...values });

test('Iznosi u domaćem i stranom zapisu', () => {
  for (const [text, value] of [['1.250,50 KM', 1250.5], ['28', 28], ['12,5', 12.5], ['1,250.00', 1250], ['1.250', 1250], ['kom', null], ['', null]] as const)
    assert.equal(amount(text), value, text);
});

test('Excel redovi čuvaju nule, a nabavna cijena ne postaje prodajna', () => {
  const text = '001\tFilter\tKubota\tD722\tAB-01\t3\t15 EUR\n002;Pumpa';
  const rows = manual(text);
  assert.equal(rows.length, 2);
  const { fields, info } = fromLine(rows[0], text, '', categories, false);
  assert.deepEqual([fields.sku, fields.catalogNumber, fields.stock, fields.priceWithVAT, info.cost], ['001', 'AB-01', 3, undefined, '15 EUR']);
  assert.throws(() => manual('bez naziva'));
  assert.throws(() => manual(Array(31).fill('01;Filter').join('\n')));
});

test('Broj kojeg nema na deklaraciji traži provjeru', () => {
  const label = 'KUBOTA GENUINE PARTS HH164-32430 FILTER OIL';
  const good = fromLine(part({ catalogNumber: 'HH164-32430', brand: 'kubota', category: 'filteri' }), '', label, categories, true);
  assert.equal(good.sources.catalogNumber, 'photo');
  assert.ok(!good.info.check?.includes('catalogNumber'));
  assert.deepEqual([good.fields.sku, good.fields.brand, good.fields.categoryId], ['HH164-32430', 'Kubota', 1]);
  const wrong = fromLine(part({ catalogNumber: 'HH164-32480' }), '', label, categories, true);
  assert.equal(wrong.sources.catalogNumber, 'guess');
  assert.ok(wrong.info.check?.includes('catalogNumber'));
  assert.equal(wrong.fields.categoryId, 9);
});

test('Prodajna cijena vrijedi samo ako ju je admin napisao', () => {
  assert.equal(fromLine(part({ price: '28 KM' }), '', 'cijena 28', categories, true).fields.priceWithVAT, undefined);
  assert.equal(fromLine(part({ price: '28 KM' }), 'cijena 28 KM', '', categories, false).fields.priceWithVAT, 28);
  const net = fromLine(part({ price: '100', priceWithoutVat: true }), '100 KM bez pdv', '', categories, false);
  assert.equal(net.fields.priceWithVAT, 117);
  assert.ok(net.info.check?.includes('priceWithVAT'));
});

test('Odgovor modela se čisti, a nepoznata polja se odbacuju', () => {
  const parsed = result.parse({ items: [{ sku: 'ab 01', stock: 10, isActive: true, specs: null, quantity: 4 }], text: null });
  assert.equal(parsed.items[0].quantity, '4');
  assert.ok(!('stock' in parsed.items[0] || 'isActive' in parsed.items[0]));
  assert.throws(() => result.parse({ items: [{}] }));
});

test('S interneta ostaje samo ono što piše na stranici s tim brojem', () => {
  const pages = [{ url: 'https://a.example/1', title: 'HH164-32430', content: '', text: normalize('HH164-32430 oil filter fits D1105 and V1505. Height 80 mm. Replaces WIX 51348') }];
  const { fields, sources } = confirmed({ fits: ['D1105', 'D902'], alternatives: ['WIX 51348', 'HH164-32430'], specs: [{ name: 'Visina', value: '80 mm' }, { name: 'Prečnik', value: '68 mm' }] },
    pages, 'HH164-32430', { spec1: 'Navoj: M20' });
  assert.equal(fields.application, 'D1105');
  assert.equal(sources.application, 'web');
  assert.equal(fields.spec1, undefined);
  assert.equal(fields.spec2, 'Zamjenski brojevi: WIX 51348');
  assert.equal(fields.spec3, 'Visina: 80 mm');
  assert.ok(!Object.values(fields).some(value => String(value).includes('68')));
});

test('Sa stranice se uzimaju slike artikla, a ne logo', () => {
  const html = `<meta property="og:image" content="/img/filter-main.jpg"><img src="/logo.png" alt="HH164-32430">
    <script type="application/ld+json">{"@graph":[{"@type":"Product","image":["https://cdn.example/p1.jpg"]},{"@type":"Organization","image":"https://cdn.example/org.jpg"}]}</script>
    <img data-src="/x/2.webp" alt="Kubota HH164-32430 oil filter"><img src="/x/other.webp" alt="Other part">`;
  assert.deepEqual(picturesOn(html, 'https://shop.example/a/b', 'HH164-32430').sort(),
    ['https://cdn.example/p1.jpg', 'https://shop.example/img/filter-main.jpg', 'https://shop.example/x/2.webp']);
});

test('Server ne otvara adrese vlastite mreže', async () => {
  for (const address of ['127.0.0.1', '10.1.2.3', '169.254.169.254', '192.168.1.1', '::1', '::ffff:127.0.0.1', '::ffff:a9fe:a9fe', 'fd00::1', 'nije adresa']) assert.ok(isInternal(address), address);
  for (const address of ['8.8.8.8', '2606:4700::1111']) assert.ok(!isInternal(address), address);
  for (const url of ['http://127.0.0.1/', 'http://2130706433/', 'http://[::1]/', 'http://localhost/', 'https://example.com:8443/', 'file:///etc/passwd', 'http://a:b@example.com/'])
    await assert.rejects(download(url, AbortSignal.timeout(3000)), url);
});

test('Popis onoga što nedostaje', () => {
  assert.deepEqual(missing({ images: [] }, {}), ['cijena', 'zaliha', 'slika']);
});

test('Sve rute su samo za admina i samo s iste stranice', async () => {
  const original = process.env.ADMIN_SESSION_SECRET;
  process.env.ADMIN_SESSION_SECRET = crypto.randomUUID();
  try {
    for (const [method, handler] of [['GET', GET], ['POST', POST], ['PATCH', PATCH], ['DELETE', DELETE], ['POST', addImage], ['POST', read], ['POST', publish]] as const)
      for (const role of [null, 'editor', 'read_only', 'admin'] as const) {
        const headers = { cookie: role ? createAdminSessionCookie(role) : '', 'sec-fetch-site': role === 'admin' ? 'cross-site' : 'same-origin' };
        const response = await handler(new Request('http://localhost/api/admin/intake/1', { headers, method }), { params: Promise.resolve({ id: '1' }) });
        assert.equal(response.status, role ? 403 : 401);
        assert.match(response.headers.get('cache-control') ?? 'no-store', /no-store/);
      }
  } finally {
    if (original === undefined) delete process.env.ADMIN_SESSION_SECRET;
    else process.env.ADMIN_SESSION_SECRET = original;
  }
});
