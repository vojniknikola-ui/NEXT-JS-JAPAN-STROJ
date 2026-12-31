import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { storeImage } from '@/lib/images';
import { getCatalogCategories } from '@/lib/parts/categories';
import { configured } from '@/lib/sales/deepseek';
import type { DraftImage } from './fields';
import { fromLine, IntakeError, readDocument, type Attachment } from './read';
import { addImage, createDrafts, getDraft, knownSources, refreshMatches, saveFound, shareDocuments, sortPhotos } from './store';
import { fetchPictures, googleCandidates, googleImages, lookUp, pageCandidates } from './web';

// Must stay below maxDuration of the routes that start it.
const LONGEST = 165_000;
export const LOOKING = 'Tražim podatke i slike po broju';

// A daily cap of its own, so adding parts and customer chats cannot use up each other's calls.
async function reserve() {
  const value = Number(process.env.INTAKE_DAILY_LIMIT ?? 300);
  const cap = Number.isSafeInteger(value) && value >= 0 ? value : 300;
  if (!cap) return false;
  await db.execute(sql`CREATE TABLE IF NOT EXISTS shop_ai_usage (day date PRIMARY KEY, attempts integer NOT NULL)`);
  await db.execute(sql`ALTER TABLE shop_ai_usage ADD COLUMN IF NOT EXISTS intake integer NOT NULL DEFAULT 0`);
  const used = await db.execute(sql`INSERT INTO shop_ai_usage (day,attempts,intake) VALUES ((now() AT TIME ZONE 'UTC')::date,0,1)
    ON CONFLICT (day) DO UPDATE SET intake = shop_ai_usage.intake+1 WHERE shop_ai_usage.intake < ${cap} RETURNING intake`);
  return used.rows.length === 1;
}
const limitReached = 'Dostignut je dnevni limit AI unosa.';

// How the shop writes its parts, so new ones look the same.
async function examples() {
  try {
    const { rows } = await db.execute(sql`SELECT title, brand, model, catalog_number, application FROM parts
      WHERE is_active AND deleted_at IS NULL AND catalog_number <> '' ORDER BY id DESC LIMIT 6`);
    return rows.map(row => JSON.stringify(row).slice(0, 300));
  } catch { return []; }
}

const photosOf = (images: DraftImage[]) => images.filter(image => image.kind !== 'web').slice(0, 6);
async function attachments(images: DraftImage[], signal: AbortSignal): Promise<Attachment[]> {
  return Promise.all(images.map(async image => {
    const response = await fetch(image.url, { cache: 'no-store', signal });
    if (!response.ok) throw new IntakeError('Slika nije dostupna. Pokušajte ponovo.');
    return { type: 'image' as const, data: Buffer.from(await response.arrayBuffer()), mime: 'image/webp' };
  }));
}

async function enrich(id: number, run: number, signal: AbortSignal) {
  const draft = await getDraft(id);
  if (!draft) return;
  const { fields } = draft;
  const done = (hint?: string) => saveFound(id, run, { info: { hint } });
  try {
    if (signal.aborted) return void await done('Pretraga nije stigla na red. Pokrenite je dugmetom.');
    if (!fields.catalogNumber && !(googleImages() && fields.model)) return void await done('Upišite kataloški broj, pa pokrenite pretragu slika i podataka.');
    if (!(await reserve())) return void await done(limitReached);
    const [facts, google] = await Promise.all([fields.catalogNumber ? lookUp(fields, signal) : undefined, googleCandidates(fields, signal)]);
    if (facts && !(await saveFound(id, run, { ...facts, onlyEmpty: true, step: 'Spremam slike' }))) return;
    const onPages = facts ? await pageCandidates(facts.pages, fields.catalogNumber!, signal) : [];
    const pictures = await fetchPictures([...google, ...onPages], await knownSources(id), signal);
    for (const picture of pictures) {
      const stored = await storeImage(picture.body);
      if (!(await addImage(id, { ...stored, kind: 'web', pageUrl: picture.page, sourceUrl: picture.image, title: picture.title?.slice(0, 200) }, false))) break;
    }
    console.info('intake web', { pages: facts?.pages.length ?? 0, google: google.length, pictures: pictures.length });
    await done(!facts?.pages.length && !pictures.length ? 'Za ovaj broj nema potvrđenih podataka ni slika. Provjerite broj ili otvorite Google slike.'
      : pictures.length ? undefined : 'Za ovaj broj nema upotrebljivih slika. Otvorite Google slike i zalijepite sliku ovdje.');
  } catch (error) {
    console.warn('intake web failed', error instanceof Error ? error.message : error);
    await done('Pretraga interneta nije uspjela. Pokušajte ponovo.');
  }
}

export type Job = { id: number; run: number };
// Three at a time. Whatever does not fit in the allowed time is left ready, with a button to continue.
export async function enrichAll(jobs: Job[], signal: AbortSignal = AbortSignal.timeout(LONGEST)) {
  const queue = [...jobs];
  await Promise.all(Array.from({ length: Math.min(3, queue.length) }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) await enrich(job.id, job.run, signal);
  }));
}

export async function readDraft({ id, run }: Job, pdf?: Buffer) {
  const signal = AbortSignal.timeout(LONGEST);
  try {
    const draft = await getDraft(id);
    if (!draft) return;
    if (!configured()) throw new IntakeError('AI nije podešen. Podatke možete upisati ručno.');
    if (!(await reserve())) throw new IntakeError(limitReached);
    const photos = photosOf(draft.images);
    const [files, categories, style] = await Promise.all([attachments(photos, signal), getCatalogCategories(), examples()]);
    if (pdf) files.push({ type: 'pdf', data: pdf, mime: 'application/pdf' });
    const reading = await readDocument(draft.note, files, categories, style, signal);
    const kinds = (kind: string) => photos.filter((_, index) => reading.photos[index] === kind).map(photo => photo.id);
    const documents = reading.items.length > 1 ? photos.map(photo => photo.id) : kinds('document');
    await sortPhotos(id, run, documents, kinds('label'));
    // A second reading of an invoice must not add its items again.
    const items = draft.info.many ? reading.items.slice(0, 1) : reading.items;
    const [first, ...rest] = items.map(item => fromLine(item, draft.note, reading.text, categories, files.length > 0));
    const shared = { many: rest.length > 0 || draft.info.many, partial: reading.partial };
    if (!(await saveFound(id, run, { ...first, info: { ...first.info, ...shared }, step: LOOKING }))) return;
    const added = await createDrafts(rest.map(item => ({ ...item, info: { ...item.info, ...shared }, step: LOOKING })), id);
    if (added.length) await shareDocuments(id, added);
    await Promise.all([id, ...added].map(refreshMatches));
    await enrichAll([{ id, run }, ...added.map(item => ({ id: item, run: 1 }))], signal);
  } catch (error) {
    if (!(error instanceof IntakeError)) console.error('intake failed', error instanceof Error ? error.message : error);
    await saveFound(id, run, { status: 'failed', info: { error: error instanceof IntakeError ? error.message : 'Obrada nije uspjela. Pokušajte ponovo.' } })
      .catch(() => undefined);
  }
}
