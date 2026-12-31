import { storeImage } from '@/lib/images';
import { admin, fail, gone, send } from '@/lib/intake/http';
import { storePhotos, TOO_LARGE } from '@/lib/intake/photos';
import { IntakeError } from '@/lib/intake/read';
import { addImage, getDraft } from '@/lib/intake/store';
import { download } from '@/lib/intake/download';
import { fetchPictures, picturesOn } from '@/lib/intake/web';

export const runtime = 'nodejs';

// Links copied from Google Images carry the address of the picture.
const direct = (address: string) => {
  const inner = new URL(address).searchParams.get('imgurl');
  return inner && /^https?:\/\//i.test(inner) ? inner : undefined;
};
const unusable = 'Na tom linku nema slike koju mogu preuzeti. Kopirajte samu sliku i zalijepite je ovdje.';

// Photos taken on either device, or a link to an image or a product page.
export const POST = admin(async (request, id) => {
  if (Number(request.headers.get('content-length')) > TOO_LARGE) return fail('Pošaljite najviše 4 MB odjednom.', 413);
  const draft = await getDraft(id);
  if (!draft || draft.status === 'adding' || draft.status === 'added') return gone();
  if (request.headers.get('content-type')?.includes('application/json')) {
    const { url } = await request.json().catch(() => ({})) as { url?: unknown };
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url) || url.length > 2000) return fail('Zalijepite sliku ili puni link.');
    const signal = AbortSignal.timeout(25_000);
    try {
      let links = [direct(url)].filter(link => link !== undefined);
      if (!links.length) {
        const page = await download(url, signal);
        const inner = direct(page.url);
        links = inner ? [inner] : page.type.includes('html') ? picturesOn(page.body.toString('utf8'), page.url, draft.fields.catalogNumber ?? '') : [url];
      }
      const [picture] = await fetchPictures(links.map(image => ({ image })), [], signal, 1);
      if (!picture) return fail(unusable, 422);
      await addImage(id, { ...await storeImage(picture.body), kind: 'web', pageUrl: url, sourceUrl: picture.image }, true);
    } catch { return fail(unusable, 422); }
  } else {
    const form = await request.formData().catch(() => null);
    const files = (form?.getAll('files') ?? []).filter((file): file is File => file instanceof File && file.size > 0);
    if (!files.length || files.length > 4) return fail('Pošaljite jednu do četiri slike.');
    try {
      for (const image of await storePhotos(files)) if (!(await addImage(id, { ...image, kind: 'photo' }, true))) return fail('Nacrt već ima najveći broj slika.', 409);
    } catch (error) {
      if (error instanceof IntakeError) return fail(error.message);
      throw error;
    }
  }
  return send({ draft: await getDraft(id) }, 201);
});
