import { matchingMachines, label } from '@/lib/machines/directory';
import { ArrowRightIcon } from '@/lib/icons';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import type { PartData } from './ProductCard';
import PartImage from './PartImage';
import { unitPrice } from '@/lib/pricing';

export function useSuggestions(query: string, results?: PartData[]) {
  const id = useId();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(-1);
  const [loaded, setLoaded] = useState<{query:string; items:PartData[]}>({query:'',items:[]});
  const q = query.trim();
  const active = open && q.length >= 2;
  const items = (results ?? (loaded.query === q ? loaded.items : [])).slice(0,5);
  const machines = active ? matchingMachines(q).slice(0,3) : [];
  const paths = [...items.map(p=>`/product/${p.id}`),...machines.map(m=>`/catalog?q=${encodeURIComponent(label(m))}`)];
  const visible = active && paths.length > 0;

  useEffect(() => {
    if (!active || results !== undefined) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/parts?status=active&sort=relevance&limit=5&q=' + encodeURIComponent(q), {signal:controller.signal});
        if (!res.ok) return;
        const payload = await res.json();
        if (!controller.signal.aborted) setLoaded({query:q, items:Array.isArray(payload) ? payload : payload.items ?? []});
      } catch { /* The form remains usable when suggestions are unavailable. */ }
    },220);
    return () => { clearTimeout(timer); controller.abort(); };
  },[active,q,results]);

  const show = () => { setIndex(-1); setOpen(true); };
  const close = () => { setOpen(false); setIndex(-1); };
  const field = {
    onFocus: show, onInput: show, onBlur: close,
    'aria-autocomplete': 'list' as const,
    'aria-controls': visible ? id : undefined,
    'aria-activedescendant': visible && paths[index] ? id + index : undefined,
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
      if (!visible) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const next = e.key === 'ArrowDown' ? (index + 1) % paths.length : index <= 0 ? paths.length - 1 : index - 1;
        setIndex(next);
        document.getElementById(id + next)?.scrollIntoView({block:'nearest'});
      } else if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Enter' && paths[index]) {
        e.preventDefault();
        router.push(paths[index]);
        close();
      } else if (e.key === 'Enter') close();
    },
  };
  const suggestions = visible && (
    <div id={id} role="listbox" aria-label="Prijedlozi dijelova" onMouseDown={e => e.preventDefault()}
      className="absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-[min(30dvh,21rem)] sm:max-h-[min(40dvh,21rem)] overflow-auto overscroll-contain rounded-xl border border-white/20 bg-panel text-left text-white shadow-2xl">
      {items.map((item,i) => <Link key={item.id} href={`/product/${item.id}`}
        role="option" tabIndex={-1} aria-selected={index === i} id={id+i}
        className="flex min-h-16 items-center gap-3 border-b border-white/10 p-2 last:border-none hover:bg-white/10 aria-selected:bg-white/10">
        <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-white">
          <PartImage src={item.thumbUrl} fallback={item.imageUrl} alt="" sizes="48px" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{item.title}</span>
          <span className="block truncate text-xs text-neutral-300">{[item.brand,item.catalogNumber || item.sku].filter(Boolean).join(' · ')}</span>
        </span>
        <span className="pr-1 text-right text-xs font-bold text-brand">{unitPrice(item) ? `${unitPrice(item).toFixed(2)} ${item.currency || 'BAM'}` : 'Na upit'}</span>
      </Link>)}
      {machines.map((machine,i) => <Link key={label(machine)} href={paths[items.length+i]} role="option" tabIndex={-1}
        aria-selected={index===items.length+i} id={id+(items.length+i)}
        className="flex min-h-14 items-center gap-2 border-b border-white/10 px-4 py-2 last:border-none hover:bg-white/10 aria-selected:bg-white/10">
        <span className="min-w-0 flex-1"><strong className="block text-sm">{label(machine)}</strong>
          <span className="block text-xs text-neutral-400">{machine.kind} · Pretraži dijelove</span></span>
        <ArrowRightIcon className="size-4 text-brand"/>
      </Link>)}
    </div>
  );
  return {field, suggestions};
}
