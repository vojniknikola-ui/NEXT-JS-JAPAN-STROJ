import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { dropImages, type StoredImage } from '@/lib/images';
import { machineKey } from '@/lib/machines/directory';
import { normalizeSku } from '@/lib/parts/naming';
import { MAX_ON_PART, type Draft, type DraftImage, type FieldName, type Fields, type Info, type Match, type Sources } from './fields';

let ready: Promise<unknown> | undefined;
export function ensureDrafts() {
  return ready ??= db.execute(sql`CREATE TABLE IF NOT EXISTS admin_drafts (
    id serial PRIMARY KEY,
    status text NOT NULL DEFAULT 'reading' CHECK(status IN ('reading','ready','failed','adding','added')),
    step text,
    rev integer NOT NULL DEFAULT 1,
    run integer NOT NULL DEFAULT 1,
    run_at timestamptz NOT NULL DEFAULT now(),
    note text NOT NULL DEFAULT '',
    fields jsonb NOT NULL DEFAULT '{}',
    sources jsonb NOT NULL DEFAULT '{}',
    info jsonb NOT NULL DEFAULT '{}',
    part_id integer,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`).then(() => db.execute(sql`CREATE TABLE IF NOT EXISTS admin_draft_images (
    id serial PRIMARY KEY,
    draft_id integer NOT NULL REFERENCES admin_drafts(id) ON DELETE CASCADE,
    kind text NOT NULL CHECK(kind IN ('photo','web','document')),
    url text NOT NULL,
    thumb_url text,
    blur_data text,
    page_url text,
    source_url text,
    title text,
    position integer
  )`)).catch(error => { ready = undefined; throw error; });
}

// A background run that stopped without a result. Longer than the longest allowed run.
const stale = sql`run_at < now() - interval '200 seconds'`;
// Drafts that can still be changed. Adding that broke off half way does not lock a draft for good.
const open = sql`(status NOT IN ('adding','added') OR (status='adding' AND ${stale}))`;
const touch = sql`rev = rev+1, updated_at = now()`;
const columns = sql`d.id, d.rev, d.step, d.note, d.fields, d.sources, d.info, d.part_id AS "partId", d.created_at AS "createdAt",
  CASE WHEN d.status IN ('reading','adding') AND d.run_at < now() - interval '200 seconds' THEN 'failed' ELSE d.status END AS status,
  COALESCE((SELECT jsonb_agg(jsonb_build_object('id',i.id,'kind',i.kind,'url',i.url,'thumbUrl',i.thumb_url,'blurData',i.blur_data,
    'pageUrl',i.page_url,'title',i.title,'position',i.position) ORDER BY i.position NULLS LAST, i.id)
    FROM admin_draft_images i WHERE i.draft_id=d.id),'[]'::jsonb) AS images`;
const rowsOf = <T>(result: { rows: unknown[] }) => result.rows as T[];

export async function listDrafts() {
  await ensureDrafts();
  // A part stays on the list for ten minutes after it is added, so the other device can show the result.
  const result = await db.execute(sql`SELECT ${columns}, count(*) OVER()::int AS total FROM admin_drafts d
    WHERE d.status <> 'added' OR d.updated_at > now() - interval '10 minutes' ORDER BY d.created_at DESC, d.id LIMIT 60`);
  const rows = rowsOf<Draft & { total?: number }>(result);
  const total = rows[0]?.total ?? 0;
  return { total, drafts: rows.map(({ total: _total, ...draft }): Draft => { void _total; return { ...draft, images: draft.images.map(image => ({ ...image, blurData: null })) }; }) };
}

export async function getDraft(id: number) {
  await ensureDrafts();
  return rowsOf<Draft>(await db.execute(sql`SELECT ${columns} FROM admin_drafts d WHERE d.id=${id}`))[0];
}

type NewDraft = { note?: string; fields?: Fields; sources?: Sources; info?: Info; step?: string; status?: 'reading' | 'ready' | 'failed' };
export async function createDrafts(list: NewDraft[], from?: number) {
  await ensureDrafts();
  const ids: number[] = [];
  // Items from one document share its time, so they stay together and in the order they were printed.
  for (const { note = '', fields = {}, sources = {}, info = {}, step = null, status = 'reading' } of list) {
    const [row] = rowsOf<{ id: number }>(await db.execute(sql`INSERT INTO admin_drafts (note,fields,sources,info,step,status,created_at)
      SELECT ${note},${JSON.stringify(fields)}::jsonb,${JSON.stringify(sources)}::jsonb,${JSON.stringify(info)}::jsonb,${step}::text,${status},
        COALESCE((SELECT created_at FROM admin_drafts WHERE id=${from ?? null}::integer), now()) RETURNING id`));
    ids.push(row.id);
  }
  return ids;
}

// Only one run at a time. Returns its number, which every later write of that run must match.
export async function startRun(id: number, step: string, note?: string) {
  const [row] = rowsOf<{ run: number }>(await db.execute(sql`UPDATE admin_drafts SET status='reading', step=${step}, run=run+1, run_at=now(),
      note=COALESCE(${note ?? null}::text,note), info=info - 'error' - 'hint', ${touch}
    WHERE id=${id} AND (status IN ('ready','failed') OR (status IN ('reading','adding') AND ${stale})) RETURNING run`));
  return row?.run;
}

type Found = { fields?: Fields; sources?: Sources; info?: Info; step?: string; status?: 'ready' | 'failed'; onlyEmpty?: boolean };
// Fields the admin has changed are never replaced. With onlyEmpty, neither is anything already filled in.
export async function saveFound(id: number, run: number, { fields = {}, sources = {}, info = {}, step, status = 'ready', onlyEmpty = false }: Found) {
  const [values, from] = [JSON.stringify(fields), JSON.stringify(sources)];
  const own = sql`ARRAY(SELECT key FROM jsonb_each_text(sources) WHERE value='user')`;
  const rows = rowsOf<{ id: number }>(await db.execute(sql`UPDATE admin_drafts SET
      fields = ${onlyEmpty ? sql`${values}::jsonb || fields` : sql`fields || (${values}::jsonb - ${own})`},
      sources = ${onlyEmpty ? sql`${from}::jsonb || sources` : sql`sources || (${from}::jsonb - ${own})`},
      info = info || ${JSON.stringify(info)}::jsonb, step=${step ?? null}::text, status=${step ? 'reading' : status}, ${touch}
    WHERE id=${id} AND run=${run} AND status='reading' RETURNING id`));
  return rows.length === 1;
}

export async function saveEdits(id: number, fields: Fields) {
  const keys = Object.keys(fields) as FieldName[];
  const own = JSON.stringify(Object.fromEntries(keys.map(key => [key, 'user'])));
  // The suggested SKU follows the catalogue number until someone types their own.
  const sku = fields.catalogNumber !== undefined && fields.sku === undefined ? JSON.stringify({ sku: normalizeSku(fields.catalogNumber).slice(0, 64) }) : '{}';
  const rows = await db.execute(sql`UPDATE admin_drafts SET
      fields = fields || ${JSON.stringify(fields)}::jsonb || CASE WHEN sources->>'sku'='user' THEN '{}'::jsonb ELSE ${sku}::jsonb END,
      sources = sources || CASE WHEN ${sku}='{}' OR sources ? 'sku' THEN '{}'::jsonb ELSE '{"sku":"guess"}'::jsonb END || ${own}::jsonb,
      info = jsonb_set(info,'{check}',COALESCE(info->'check','[]'::jsonb) - ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(keys)}::jsonb))), ${touch}
    WHERE id=${id} AND ${open} RETURNING id`);
  if (!rows.rows.length) return false;
  if (fields.catalogNumber !== undefined || fields.sku !== undefined) await refreshMatches(id);
  return true;
}

// Parts already in the shop with this SKU or catalogue number. A deleted part still holds its SKU.
export async function refreshMatches(id: number) {
  const [row] = rowsOf<{ fields: Fields }>(await db.execute(sql`SELECT fields FROM admin_drafts WHERE id=${id}`));
  if (!row) return;
  const number = machineKey(row.fields.catalogNumber ?? '');
  const matches = rowsOf<Match>(await db.execute(sql`SELECT id, sku, title, stock, deleted_at IS NOT NULL AS deleted FROM parts
    WHERE upper(sku)=${normalizeSku(row.fields.sku ?? '') || null}::text
      OR (deleted_at IS NULL AND length(${number})>3 AND regexp_replace(lower(COALESCE(catalog_number,'')),'[^a-z0-9]','','g')=${number})
    ORDER BY deleted_at IS NOT NULL, id DESC LIMIT 3`));
  await db.execute(sql`UPDATE admin_drafts SET info = info || ${JSON.stringify({ matches })}::jsonb, ${touch} WHERE id=${id}`);
}

type NewImage = StoredImage & { kind: DraftImage['kind']; pageUrl?: string; sourceUrl?: string; title?: string };
export async function addImage(id: number, image: NewImage, onPart: boolean) {
  const result = await db.execute(sql`INSERT INTO admin_draft_images (draft_id,kind,url,thumb_url,blur_data,page_url,source_url,title,position)
    SELECT d.id,${image.kind},${image.url},${image.thumbUrl},${image.blurData},${image.pageUrl ?? null},${image.sourceUrl ?? null},${image.title ?? null},
      CASE WHEN ${onPart}::boolean AND n.used < ${MAX_ON_PART} THEN n.next END
    FROM admin_drafts d, (SELECT count(position) AS used, COALESCE(max(position)+1,0) AS next, count(*) AS total FROM admin_draft_images WHERE draft_id=${id}) n
    WHERE d.id=${id} AND d.status NOT IN ('adding','added') AND n.total < 24 RETURNING id`);
  if (!result.rows.length) { await dropImages([image.url, image.thumbUrl]); return false; }
  await db.execute(sql`UPDATE admin_drafts SET ${touch} WHERE id=${id}`);
  return true;
}

export const knownSources = async (id: number) =>
  rowsOf<{ source_url: string }>(await db.execute(sql`SELECT source_url FROM admin_draft_images WHERE draft_id=${id} AND source_url IS NOT NULL`)).map(row => row.source_url);

// Photos of a label or an invoice are kept for checking and start outside the part.
export async function sortPhotos(id: number, run: number, documents: number[], labels: number[]) {
  const list = (ids: number[]) => sql`ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb)::integer)`;
  await db.execute(sql`UPDATE admin_draft_images SET position=NULL, kind=CASE WHEN id=ANY(${list(documents)}) THEN 'document' ELSE kind END
    WHERE draft_id=${id} AND (id=ANY(${list(documents)}) OR id=ANY(${list(labels)}))
      AND EXISTS (SELECT 1 FROM admin_drafts WHERE id=${id} AND run=${run} AND info->>'picked' IS NULL)`);
}

export async function shareDocuments(from: number, ids: number[]) {
  await db.execute(sql`INSERT INTO admin_draft_images (draft_id,kind,url,thumb_url,blur_data)
    SELECT t.id::integer,'document',i.url,i.thumb_url,i.blur_data FROM jsonb_array_elements_text(${JSON.stringify(ids)}::jsonb) AS t(id)
    CROSS JOIN admin_draft_images i WHERE i.draft_id=${from} AND i.kind='document'`);
}

// The listed images go on the part in this order, the first one as the main image.
export async function chooseImages(id: number, chosen: number[]) {
  const order = JSON.stringify(chosen.slice(0, MAX_ON_PART));
  await db.execute(sql`UPDATE admin_draft_images i SET position =
      (SELECT (t.place-1)::integer FROM jsonb_array_elements_text(${order}::jsonb) WITH ORDINALITY AS t(image,place) WHERE t.image::integer=i.id)
    WHERE i.draft_id=${id} AND i.kind<>'document' AND EXISTS (SELECT 1 FROM admin_drafts WHERE id=${id} AND ${open})`);
  await db.execute(sql`UPDATE admin_drafts SET info = info || '{"picked":true}'::jsonb, ${touch} WHERE id=${id}`);
}

// Delete files no draft and no part uses any more. Drafts from one invoice share its photo.
async function dropUnused(urls: { url: string; thumb_url: string | null }[]) {
  if (!urls.length) return;
  const free = rowsOf<{ url: string; thumb: string | null }>(await db.execute(sql`SELECT DISTINCT t.item->>'url' AS url, t.item->>'thumb_url' AS thumb
    FROM jsonb_array_elements(${JSON.stringify(urls)}::jsonb) AS t(item)
    WHERE NOT EXISTS (SELECT 1 FROM admin_draft_images WHERE url=t.item->>'url')
      AND NOT EXISTS (SELECT 1 FROM parts WHERE image_url=t.item->>'url')
      AND NOT EXISTS (SELECT 1 FROM part_images WHERE url=t.item->>'url')`));
  await dropImages(free.flatMap(image => [image.url, image.thumb]));
}

export async function removeDraft(id: number) {
  await ensureDrafts();
  const images = rowsOf<{ url: string; thumb_url: string | null }>(await db.execute(sql`DELETE FROM admin_draft_images WHERE draft_id=${id}
    AND EXISTS (SELECT 1 FROM admin_drafts WHERE id=${id} AND ${open}) RETURNING url, thumb_url`));
  const removed = await db.execute(sql`DELETE FROM admin_drafts WHERE id=${id} AND ${open} RETURNING id`);
  await dropUnused(images);
  return removed.rows.length === 1;
}

// Two devices can press the button together. Only one of them gets the draft.
export async function claimForAdding(id: number) {
  await ensureDrafts();
  const claimed = await db.execute(sql`UPDATE admin_drafts SET status='adding', step=NULL, run_at=now(), ${touch}
    WHERE id=${id} AND (status IN ('reading','ready','failed') OR (status='adding' AND ${stale})) RETURNING id`);
  return claimed.rows.length ? getDraft(id) : undefined;
}
export async function releaseDraft(id: number) {
  await db.execute(sql`UPDATE admin_drafts SET status='ready', ${touch} WHERE id=${id} AND status='adding'`);
}
export async function markAdded(id: number, partId: number) {
  await db.execute(sql`UPDATE admin_drafts SET status='added', part_id=${partId}, ${touch} WHERE id=${id}`);
}
export async function clearAdded(id: number) {
  await dropUnused(rowsOf(await db.execute(sql`DELETE FROM admin_draft_images WHERE draft_id=${id} RETURNING url, thumb_url`)));
}
