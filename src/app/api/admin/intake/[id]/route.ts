import { z } from 'zod';
import { draftFields, MAX_ON_PART } from '@/lib/intake/fields';
import { admin, fail, gone, send } from '@/lib/intake/http';
import { chooseImages, ensureDrafts, getDraft, removeDraft, saveEdits } from '@/lib/intake/store';

export const runtime = 'nodejs';

const change = z.object({ fields: draftFields.strict().optional(), chosen: z.array(z.number().int().positive()).max(MAX_ON_PART).optional() });

export const PATCH = admin(async (request, id) => {
  const parsed = change.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail('Provjerite dužinu polja i iznose.');
  await ensureDrafts();
  const { fields, chosen } = parsed.data;
  if (fields && Object.keys(fields).length && !(await saveEdits(id, fields))) return gone();
  if (chosen) await chooseImages(id, chosen);
  const draft = await getDraft(id);
  return draft ? send({ draft }) : gone();
});

export const DELETE = admin(async (_request, id) => await removeDraft(id) ? send({ ok: true }) : gone());
