'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useToast } from '@/components/ui/ToastProvider';
import { missing, type Draft } from '@/lib/intake/fields';
import Capture, { type Created } from './Capture';
import Editor, { type Category, type EditorHandle } from './Editor';
import { useDrafts } from './useDrafts';

const isWide = () => window.matchMedia('(min-width: 1024px)').matches;

function Item({ draft, current, onOpen }: { draft: Draft; current: boolean; onOpen: () => void }) {
  const { fields, status } = draft;
  const image = draft.images[0];
  const left = missing(draft, fields);
  const [state, color] = status === 'reading' ? [`${draft.step || 'Obrađujem'}…`, 'text-orange-200'] : status === 'failed' ? ['Treba vašu provjeru', 'text-red-300']
    : status === 'added' ? ['Dodano u katalog', 'text-emerald-300'] : status === 'adding' ? ['Dodaje se…', 'text-orange-200']
      : left.length ? [`Nedostaje: ${left.join(', ')}`, 'text-amber-200'] : ['Spremno za dodavanje', 'text-emerald-300'];
  return <li><button type="button" onClick={onOpen} aria-current={current || undefined}
    className={`flex w-full items-center gap-3 rounded-lg border p-2 text-left ${current ? 'border-brand bg-brand/10' : 'border-white/10 bg-panel hover:border-white/30'}`}>
    <span className="relative size-16 shrink-0 overflow-hidden rounded-md bg-white/10">{image && <Image unoptimized fill src={image.thumbUrl ?? image.url} alt="" className="object-cover" />}</span>
    <span className="min-w-0 flex-1">
      <span className="line-clamp-2 text-sm font-bold text-white [overflow-wrap:anywhere]">{fields.title || draft.note.slice(0, 80) || 'Novi dio'}</span>
      {(fields.catalogNumber || fields.brand) && <span className="block truncate text-xs text-neutral-300">{[fields.catalogNumber, fields.brand].filter(Boolean).join(' · ')}</span>}
      <span className={`block text-xs ${color}`}>{state}</span>
    </span>
  </button></li>;
}

type Props = { active: boolean; cats: Category[]; onCount: (count: number) => void; onAdded: () => void; onFind: (sku: string) => void };
export default function Intake({ active, cats, onCount, onAdded, onFind }: Props) {
  const toast = useToast();
  const [openId, setOpenId] = useState<number>();
  const [files, setFiles] = useState<File[]>([]);
  const editor = useRef<EditorHandle>(null);
  const capture = useRef<HTMLDivElement>(null);

  const arrive = useCallback((drafts: Draft[]) => {
    toast.info(drafts.length > 1 ? `Stiglo novih nacrta: ${drafts.length}` : 'Stigao je novi nacrt', active ? drafts[0].fields.title || undefined : 'Otvorite „Novi dio (AI)“.');
    // The point of the second screen: what the phone has just photographed opens on the computer.
    if (active && isWide()) setOpenId(old => old ?? drafts[0].id);
  }, [active, toast]);
  const { list, offline, put, drop, refresh, sending } = useDrafts(active, arrive);
  const drafts = list?.drafts ?? [];
  const current = drafts.find(draft => draft.id === openId);

  const count = (list?.total ?? 0) - drafts.filter(draft => draft.status === 'added').length;
  useEffect(() => onCount(count), [count, onCount]);

  useEffect(() => {
    if (!active) return;
    const paste = (event: ClipboardEvent) => {
      const images = [...event.clipboardData?.files ?? []].filter(file => file.type.startsWith('image/'));
      if (!images.length) return;
      event.preventDefault();
      if (editor.current && !capture.current?.contains(document.activeElement)) editor.current.addPhotos(images);
      else setFiles(old => [...old, ...images].slice(0, 4));
    };
    document.addEventListener('paste', paste);
    return () => document.removeEventListener('paste', paste);
  }, [active]);

  const created = ({ ids }: Created) => {
    void refresh();
    if (isWide()) setOpenId(ids[0]);
    else toast.success(ids.length > 1 ? `Dodano nacrta: ${ids.length}` : 'Poslano agentu', 'Nacrt se otvara i na računaru.');
  };
  const removed = (id: number) => { drop(id); setOpenId(old => old === id ? undefined : old); };

  return <div className="grid items-start gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
    <div className={`min-w-0 space-y-5 ${current ? 'max-lg:hidden' : ''}`}>
      <div ref={capture}><Capture ai={list?.ai ?? true} files={files} setFiles={setFiles} sending={sending} onCreated={created} /></div>
      <section aria-labelledby="drafts-title">
        <h2 id="drafts-title" className="mb-2 font-bold text-white">Nacrti {count > 0 && <span className="text-neutral-400">({count})</span>}</h2>
        {offline && <p role="alert" className="mb-2 rounded-lg border border-red-400/40 bg-red-950/40 px-3 py-2 text-sm text-red-100">{offline}</p>}
        {!list && !offline ? <p className="text-sm text-neutral-300">Učitavam nacrte…</p>
          : drafts.length ? <ul className="space-y-2">{drafts.map(draft => <Item key={draft.id} draft={draft} current={draft.id === openId} onOpen={() => setOpenId(draft.id)} />)}</ul>
            : list && <p className="text-sm text-neutral-300">Nema nacrta. Ono što uslikate telefonom pojavi se ovdje na svakom uređaju na kojem ste prijavljeni.</p>}
        {list && list.total > drafts.length && <p className="mt-2 text-sm text-neutral-300">Prikazano je {drafts.length} od {list.total}. Završite ili odbacite neke da vidite ostale.</p>}
      </section>
    </div>
    {current && list ? <Editor key={current.id} ref={editor} draft={current} cats={cats} ai={list.ai} google={list.google} put={put}
      onClose={() => setOpenId(undefined)} onRemoved={removed} onFind={onFind}
      onAdded={() => { setOpenId(undefined); void refresh(); onAdded(); }} />
      : <p className="rounded-xl border border-dashed border-white/15 p-10 text-center text-neutral-400 max-lg:hidden">Odaberite nacrt s lijeve strane ili uslikajte dio telefonom. Otvoriće se ovdje.</p>}
  </div>;
}
