import { useState } from 'react';
import Image from 'next/image';
import ImageLightbox from '@/components/ui/ImageLightbox';
import { MAX_ON_PART, type Draft, type DraftImage, type Fields } from '@/lib/intake/fields';
import { call, formWith, json, messageOf } from './api';
import { FileButton, inputClass } from './Capture';

const siteOf = (url: string | null) => { try { return url ? new URL(url).hostname.replace(/^www\./, '') : ''; } catch { return ''; } };
export const googleLink = (fields: Fields) => `https://www.google.com/search?${new URLSearchParams({
  udm: '2', q: [fields.brand, fields.catalogNumber || fields.model, fields.title].filter(Boolean).join(' '),
})}`;

type Props = { draft: Draft; fields: Fields; chosen: number[]; locked: boolean; google: boolean; choose: (ids: number[]) => void; put: (draft: Draft) => void };
export default function Pictures({ draft, fields, chosen, locked, google, choose, put }: Props) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [link, setLink] = useState('');
  const [open, setOpen] = useState<number>();
  const place = (image: DraftImage) => chosen.indexOf(image.id);
  // Chosen ones first in their order, then what was photographed, then the web.
  const rank = (image: DraftImage) => place(image) >= 0 ? place(image) : image.kind === 'web' ? 200 : 100;
  const images = [...draft.images].sort((a, b) => rank(a) - rank(b) || a.id - b.id);
  const main = images[0];

  const send = async (label: string, body: () => Promise<RequestInit>) => {
    setBusy(label);
    setError('');
    try { put((await call<{ draft: Draft }>(`/${draft.id}/images`, await body())).draft); return true; }
    catch (problem) { setError(messageOf(problem)); return false; }
    finally { setBusy(''); }
  };
  const upload = (files: File[]) => send('Spremam slike…', async () => ({ method: 'POST', body: await formWith(files.slice(0, 4)) }));
  const fetchLink = async (url: string) => { if (await send('Preuzimam sliku…', async () => json('POST', { url }))) setLink(''); };

  return <section aria-label="Slike" className="space-y-3"
    onDragOver={event => event.preventDefault()}
    onDrop={event => {
      event.preventDefault();
      if (locked || busy) return;
      const files = [...event.dataTransfer.files].filter(file => file.type.startsWith('image/'));
      const url = event.dataTransfer.getData('text/uri-list').split('\n')[0]?.trim();
      if (files.length) void upload(files); else if (url) void fetchLink(url);
    }}>
    {main && <button type="button" onClick={() => setOpen(0)} aria-label="Uvećaj prvu sliku" className="relative block h-60 w-full overflow-hidden rounded-xl border border-white/10 bg-black/50 lg:h-96">
      <Image unoptimized fill src={main.url} alt="" className="object-contain" />
    </button>}
    <div className="flex items-baseline justify-between gap-3">
      <h3 className="font-bold text-white">Slike na artiklu</h3>
      <p className="text-sm text-neutral-300" aria-live="polite">{chosen.length} od {MAX_ON_PART}</p>
    </div>
    {images.length > 0 ? <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3">
      {images.map((image, index) => {
        const at = place(image);
        const label = image.kind === 'document' ? 'Dokument' : image.kind === 'photo' ? 'Uslikano' : siteOf(image.pageUrl) || 'Internet';
        return <li key={image.id} className="min-w-0">
          <div className={`relative aspect-square overflow-hidden rounded-lg border-2 bg-white/5 ${at >= 0 ? 'border-brand' : 'border-white/10'}`}>
            <button type="button" className="absolute inset-0" disabled={locked || image.kind === 'document' || (at < 0 && chosen.length >= MAX_ON_PART)} aria-pressed={at >= 0}
              aria-label={`Koristi sliku ${index + 1} (${label})`} onClick={() => choose(at >= 0 ? chosen.filter(id => id !== image.id) : [...chosen, image.id])}>
              <Image unoptimized fill src={image.thumbUrl ?? image.url} alt="" className={`object-cover ${at < 0 ? 'opacity-70' : ''}`} />
              {at >= 0 && <span className="absolute left-1 top-1 rounded-md bg-brand px-1.5 py-0.5 text-xs font-bold text-black">{at ? at + 1 : 'Glavna'}</span>}
            </button>
            <button type="button" aria-label={`Uvećaj sliku ${index + 1}`} onClick={() => setOpen(index)}
              className="absolute -bottom-1 -right-1 grid size-11 place-items-center"><span className="grid size-7 place-items-center rounded-md bg-black/80 text-sm">⤢</span></button>
          </div>
          {image.kind === 'web' && image.pageUrl ? <a href={image.pageUrl} target="_blank" rel="noreferrer noopener" title={image.title ?? undefined} className="block truncate py-1 text-xs text-neutral-300 underline">{label}</a>
            : <p className="truncate py-1 text-xs text-neutral-300">{label}</p>}
          {at > 0 && !locked && <button type="button" className="min-h-9 w-full rounded-md border border-white/15 text-xs font-semibold hover:border-brand" onClick={() => choose([image.id, ...chosen.filter(id => id !== image.id)])}>Postavi kao glavnu</button>}
        </li>;
      })}
    </ul> : <p className="rounded-lg border border-dashed border-white/20 p-4 text-sm text-neutral-300">Još nema slika.</p>}
    {!locked && <>
      <div className="grid grid-cols-2 gap-2">
        <FileButton label="Uslikaj dio" camera disabled={Boolean(busy)} onFiles={upload} />
        <FileButton label="Dodaj slike" disabled={Boolean(busy)} onFiles={upload} />
      </div>
      <a href={googleLink(fields)} target="_blank" rel="noreferrer noopener" className="action action-outline w-full px-3">Otvori Google slike ↗</a>
      <form className="flex gap-2" onSubmit={event => { event.preventDefault(); if (link.trim()) void fetchLink(link.trim()); }}>
        <input type="url" inputMode="url" value={link} onChange={event => setLink(event.target.value)} aria-label="Link slike ili stranice" placeholder="Zalijepi link slike" className={inputClass} disabled={Boolean(busy)} />
        <button className="action action-outline shrink-0 px-3" disabled={Boolean(busy) || !link.trim()}>Preuzmi</button>
      </form>
      <p role="status" className="text-sm text-amber-200 empty:hidden">{busy}</p>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <p className="text-xs text-neutral-400">Dodirnite sliku da je stavite na artikal. Na računaru možete i zalijepiti kopiranu sliku (Ctrl+V).
        {draft.images.some(image => image.kind === 'web') && ' Slike s interneta mogu imati autorska prava, zato nisu označene unaprijed.'}
        {!google && ' Automatska Google pretraga traži SERPER_API_KEY. Bez njega se slike uzimaju sa stranica na kojima je broj pronađen.'}</p>
    </>}
    {open !== undefined && images[open] && <ImageLightbox images={images.map(({ url }) => ({ url }))} initialIndex={open} onClose={() => setOpen(undefined)} />}
  </section>;
}
