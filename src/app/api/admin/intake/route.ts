import { createHash } from 'node:crypto';
import { after } from 'next/server';
import { enrichAll, LOOKING, readDraft } from '@/lib/intake/agent';
import { admin, fail, send } from '@/lib/intake/http';
import { manual, type Line } from '@/lib/intake/lines';
import { storePhotos, TOO_LARGE } from '@/lib/intake/photos';
import { fromLine, IntakeError } from '@/lib/intake/read';
import { addImage, createDrafts, getDraft, listDrafts, refreshMatches } from '@/lib/intake/store';
import { googleImages } from '@/lib/intake/web';
import { getCatalogCategories } from '@/lib/parts/categories';
import { configured } from '@/lib/sales/deepseek';

export const runtime = 'nodejs';
export const maxDuration = 180;

// Both devices ask every few seconds, so an unchanged list is answered with its tag only.
export const GET = admin(async request => {
  const list = { ...await listDrafts(), ai: configured(), google: googleImages() };
  const tag = createHash('sha1').update(JSON.stringify(list)).digest('base64url');
  return send(new URL(request.url).searchParams.get('known') === tag ? { tag } : { tag, ...list });
});

export const POST = admin(async request => {
  if (Number(request.headers.get('content-length')) > TOO_LARGE) return fail('Pošaljite najviše 4 MB odjednom.', 413);
  const form = await request.formData().catch(() => null);
  const note = String(form?.get('note') ?? '').trim();
  const files = (form?.getAll('files') ?? []).filter((file): file is File => file instanceof File && file.size > 0);
  if (note.length > 12000) return fail('Tekst je predug. Podijelite ga na više unosa.');

  if (form?.has('rows')) {
    let rows: Line[];
    try { rows = manual(note); } catch { return fail('Provjerite kolone. Svaki red mora imati SKU i naziv, najviše 30 redova.'); }
    const categories = await getCatalogCategories();
    const search = configured();
    const ids = await createDrafts(rows.map(row => ({
      ...fromLine(row, note, '', categories, false), ...(search ? { step: LOOKING } : { status: 'ready' as const }),
    })));
    await Promise.all(ids.map(refreshMatches));
    if (search) after(() => enrichAll(ids.map(id => ({ id, run: 1 }))));
    return send({ ids }, 201);
  }

  if (!note && !files.length) return fail('Uslikajte deklaraciju ili opišite dio.');
  const pdf = files.filter(file => file.type === 'application/pdf');
  const photos = files.filter(file => file.type !== 'application/pdf');
  if (pdf.length > 1 || photos.length > 4) return fail('Pošaljite najviše četiri slike ili jedan PDF.');
  const document = pdf[0] && Buffer.from(await pdf[0].arrayBuffer());
  if (document && document.subarray(0, 5).toString() !== '%PDF-') return fail('PDF nije ispravan.');
  try {
    const stored = await storePhotos(photos);
    const [id] = await createDrafts([{ note, step: files.length ? 'Čitam dokument' : 'Čitam opis' }]);
    for (const image of stored) await addImage(id, { ...image, kind: 'photo' }, true);
    // The phone can be locked now. The rest runs on the server.
    after(() => readDraft({ id, run: 1 }, document));
    return send({ ids: [id], draft: await getDraft(id) }, 201);
  } catch (error) {
    if (error instanceof IntakeError) return fail(error.message);
    throw error;
  }
});
