import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import type { Draft } from '@/lib/intake/fields';
import { call, formWith, messageOf } from './api';

export const inputClass = 'w-full min-w-0 rounded-lg border border-white/15 bg-[#111111] px-3 py-2.5 text-base text-neutral-100 outline-none transition placeholder:text-neutral-400 focus:border-brand/60 focus:ring-2 focus:ring-brand/60 disabled:opacity-60 sm:text-sm';
export const allowed = 'image/jpeg,image/png,image/webp,image/heic,image/heif';
export type Created = { ids: number[]; draft?: Draft };

type FilesProps = { label: string; primary?: boolean; camera?: boolean; pdf?: boolean; disabled?: boolean; className?: string; onFiles: (files: File[]) => void };
export function FileButton({ label, primary, camera, pdf, disabled, className = '', onFiles }: FilesProps) {
  return <label className={`action relative cursor-pointer px-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-[#ff933d] ${primary ? 'action-primary' : 'action-outline'} ${disabled ? 'pointer-events-none opacity-60' : ''} ${className}`}>
    {label}
    <input type="file" className="sr-only" disabled={disabled} multiple={!camera} accept={pdf ? `${allowed},application/pdf` : allowed}
      capture={camera ? 'environment' : undefined}
      onChange={event => { const files = [...event.target.files ?? []]; event.target.value = ''; if (files.length) onFiles(files); }} />
  </label>;
}

type Props = {
  ai: boolean; files: File[]; setFiles: (files: File[]) => void;
  sending: (work: () => Promise<Created>) => Promise<Created>; onCreated: (created: Created) => void;
};
export default function Capture({ ai, files, setFiles, sending, onCreated }: Props) {
  const [note, setNote] = useState('');
  const [rows, setRows] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const previews = useMemo(() => files.map(file => file.type === 'application/pdf' ? '' : URL.createObjectURL(file)), [files]);
  useEffect(() => () => previews.forEach(url => url && URL.revokeObjectURL(url)), [previews]);

  const add = (more: File[]) => {
    const all = [...files, ...more];
    const pdf = all.filter(file => file.type === 'application/pdf').length;
    setError(all.length > 4 || pdf > 1 ? 'Najviše četiri slike i jedan PDF odjednom.' : '');
    setFiles(all.filter((file, index) => file.type !== 'application/pdf' || all.findIndex(other => other.type === 'application/pdf') === index).slice(0, 4));
  };
  const send = async (work: () => Promise<Created>, done: () => void) => {
    setBusy(true);
    setError('');
    try { const created = await sending(work); done(); onCreated(created); }
    catch (problem) { setError(messageOf(problem)); }
    finally { setBusy(false); }
  };

  return <section aria-labelledby="capture-title" className="rounded-xl border border-brand/40 bg-panel p-4">
    <h2 id="capture-title" className="text-lg font-bold text-white">Dodaj novi dio</h2>
    <p className="mt-1 text-sm text-neutral-300">Uslikajte deklaraciju i dio, ili napišite šta dodajete. Agent popuni podatke i nađe slike.</p>
    <form className="mt-4 space-y-3" onSubmit={event => {
      event.preventDefault();
      if (!files.length && !note.trim()) return setError('Uslikajte deklaraciju ili opišite dio.');
      void send(async () => call<Created>('', { method: 'POST', body: await formWith(files, { note }) }), () => { setFiles([]); setNote(''); });
    }}>
      <div className="grid grid-cols-2 gap-2">
        <FileButton label="Uslikaj" primary={!files.length} camera disabled={busy || files.length > 3} onFiles={add} />
        <FileButton label="Slike ili PDF" pdf disabled={busy || files.length > 3} onFiles={add} />
      </div>
      {files.length > 0 && <ul className="grid grid-cols-4 gap-2" aria-label="Odabrani fajlovi">
        {files.map((file, index) => <li key={index} className="relative aspect-square overflow-hidden rounded-lg border border-white/15 bg-black/40">
          {previews[index] ? <Image unoptimized fill alt={`Odabrana slika ${index + 1}`} src={previews[index]} className="object-cover" />
            : <span className="grid h-full place-items-center text-sm font-bold">PDF</span>}
          <button type="button" disabled={busy} aria-label={`Ukloni fajl ${index + 1}`} onClick={() => setFiles(files.filter((_, other) => other !== index))}
            className="absolute -right-1 -top-1 grid size-11 place-items-center"><span className="grid size-7 place-items-center rounded-full bg-black/80 text-lg leading-none">×</span></button>
        </li>)}
      </ul>}
      <label className="block text-sm font-medium text-neutral-300">Opis ili napomena <span className="font-normal text-neutral-400">(nije obavezno uz sliku)</span>
        <textarea value={note} onChange={event => setNote(event.target.value)} rows={3} maxLength={12000} disabled={busy} className={`${inputClass} mt-1.5`}
          placeholder="Npr. filter ulja Kubota HH164-32430, 5 komada, cijena 28 KM" />
      </label>
      <button className={`action w-full ${files.length || note.trim() ? 'action-primary' : 'action-outline'}`} disabled={busy}>
        {busy ? 'Šaljem…' : ai ? 'Popuni podatke' : 'Napravi nacrt'}</button>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <p className="text-xs text-neutral-400">{ai ? 'Slike i tekst obrađuje AI servis preko OpenRoutera. Prekrijte lične i bankovne podatke.'
        : 'AI nije podešen, pa polja popunjavate ručno. Slike i nacrti se i dalje dijele između uređaja.'}</p>
    </form>
    <details className="mt-3 border-t border-white/10 pt-3">
      <summary className="cursor-pointer py-1.5 text-sm font-semibold text-neutral-200">Više dijelova iz Excela</summary>
      <form className="mt-2 space-y-3" onSubmit={event => {
        event.preventDefault();
        void send(async () => call<Created>('', { method: 'POST', body: await formWith([], { note: rows, rows: '1' }) }), () => setRows(''));
      }}>
        <label className="block text-sm text-neutral-300">Do 30 redova bez zaglavlja: SKU, naziv, marka, model, kataloški broj, količina, nabavna cijena
          <textarea value={rows} onChange={event => setRows(event.target.value)} rows={4} maxLength={12000} required disabled={busy} className={`${inputClass} mt-1.5 font-mono`} placeholder="A-01;Filter ulja;Kubota;D722" />
        </label>
        <button className="action action-outline w-full" disabled={busy}>{busy ? 'Uvozim…' : 'Uvezi redove'}</button>
      </form>
    </details>
  </section>;
}
