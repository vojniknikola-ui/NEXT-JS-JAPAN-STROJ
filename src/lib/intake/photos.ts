import { storeImage } from '@/lib/images';
import { IntakeError } from './read';
import { usable } from './web';

export const TOO_LARGE = 4_400_000; // Vercel accepts request bodies up to 4.5 MB.

export async function storePhotos(files: File[]) {
  const photos = await Promise.all(files.map(async file => ({ url: file.name, type: file.type, body: Buffer.from(await file.arrayBuffer()) })));
  for (const photo of photos) if (!(await usable(photo, 80))) throw new IntakeError('Slika mora biti JPEG, PNG ili WebP.');
  // Labels need more detail than the shop shows, so small print stays readable.
  return Promise.all(photos.map(photo => storeImage(photo.body, 2200)));
}
