import { after } from 'next/server';
import { z } from 'zod';
import { enrichAll, LOOKING, readDraft } from '@/lib/intake/agent';
import { admin, fail, gone, send } from '@/lib/intake/http';
import { getDraft, startRun } from '@/lib/intake/store';

export const runtime = 'nodejs';
export const maxDuration = 180;

const body = z.object({ note: z.string().trim().max(4000).optional(), web: z.boolean().default(false) });

// Read the photos and the note again, or only search the web for the number that is in the draft now.
export const POST = admin(async (request, id) => {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail('Provjerite napomenu.');
  const draft = await getDraft(id);
  if (!draft) return gone();
  const { note } = parsed.data;
  // One draft out of an invoice cannot be read again on its own.
  const web = parsed.data.web || Boolean(draft.info.many);
  if (!web && !(note ?? draft.note) && !draft.images.some(image => image.kind !== 'web')) return fail('Dodajte sliku ili opišite dio.');
  const run = await startRun(id, web ? LOOKING : 'Čitam ponovo', note);
  if (!run) return fail('Agent već radi na ovom nacrtu.', 409);
  after(() => web ? enrichAll([{ id, run }]) : readDraft({ id, run }));
  return send({ draft: await getDraft(id) }, 202);
});
