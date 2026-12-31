import { del, put } from '@vercel/blob';
import sharp from 'sharp';

export type StoredImage = { url: string; thumbUrl: string; blurData: string };

// A display-safe WebP, a catalogue thumbnail and a blur placeholder.
export async function storeImage(input: Buffer, maxSide = 1400): Promise<StoredImage> {
  const [main, thumb, blur] = await Promise.all([
    sharp(input).rotate().resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toBuffer(),
    sharp(input).rotate().resize({ width: 320, height: 320, fit: 'inside', withoutEnlargement: true }).webp({ quality: 68, effort: 5 }).toBuffer(),
    sharp(input).rotate().resize(10, 10, { fit: 'inside' }).webp({ quality: 20 }).blur().toBuffer(),
  ]);
  const name = `parts/${Date.now()}`;
  const [full, small] = await Promise.all([
    put(`${name}-main.webp`, main, { access: 'public', addRandomSuffix: true }),
    put(`${name}-thumb.webp`, thumb, { access: 'public', addRandomSuffix: true }),
  ]);
  return { url: full.url, thumbUrl: small.url, blurData: `data:image/webp;base64,${blur.toString('base64')}` };
}

// Clean-up only. A file that stays behind must not fail the action that no longer needs it.
export async function dropImages(urls: (string | null | undefined)[]) {
  const list = urls.filter((url): url is string => Boolean(url));
  if (list.length) await del(list).catch(error => console.warn('Image clean-up failed:', error instanceof Error ? error.message : error));
}
