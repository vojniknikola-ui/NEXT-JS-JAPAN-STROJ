'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Modal from '@/components/ui/Modal';
import { ArrowRightIcon, CogIcon, SearchIcon, XIcon } from '@/lib/icons';
import { directory, label, matchingMachines, withCatalog, type Machine } from '@/lib/machines/directory';

export function MachineIcon({className='size-5'}:{className?:string}) {
  return <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
    <path d="M3 14V6h7l3 5h4v3M3 10h8M17 14l-2-9 3-1 4 10M20 14h3v4h-4l-1-2Z"/><rect x="1.5" y="14" width="14" height="6" rx="3"/><path d="M5 17h7"/>
  </svg>;
}

type Props = {
  title:string; className?:string; only?:'engine'|'machine'; initial?:string;
  choose:(machine:Machine)=>void;
};

export default function MachinePicker({title,className,choose,only,initial}:Props) {
  const [open,setOpen] = useState(false);
  return <>
    <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}
      className={className ?? 'action action-outline px-3'}>
      {only === 'engine' ? <CogIcon className="size-5" /> : <MachineIcon />}{title}
    </button>
    {open && <Modal isOpen title={only === 'engine' ? 'Odabir motora' : only ? 'Odabir stroja' : 'Strojevi i motori'} onClose={() => setOpen(false)}>
      <List only={only} initial={initial} choose={machine => {setOpen(false); choose(machine);}} />
    </Modal>}
  </>;
}

function List({choose,only,initial}: Pick<Props,'only'|'choose'|'initial'>) {
  const [query,setQuery] = useState(initial ?? '');
  const [kind,setKind] = useState(only ?? 'any');
  const [brand,setBrand] = useState('');
  const [listed,setListed] = useState(false);
  const [items,setItems] = useState(directory);
  const [count,setCount] = useState(24);
  const results = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/machines',{signal:controller.signal}).then(res => res.ok ? res.json() : [])
      .then(rows => {
        if (Array.isArray(rows) && rows.length && !controller.signal.aborted) setItems(withCatalog(rows));
      }).catch(() => { /* Local directory stays searchable offline. */ });
    if (window.matchMedia('(pointer:fine)').matches) field.current?.focus();
    return () => controller.abort();
  },[]);
  const filtered = useMemo(() => items.filter(m => (!listed || m.listed) &&
    (kind === 'any' || (kind === 'engine') === (m.kind === 'Motor'))),[items,kind,listed]);
  const brands = [...new Set(filtered.map(m=>m.brand))].sort((a,b)=>a.localeCompare(b));
  const matches = matchingMachines(query,brand ? filtered.filter(m=>m.brand===brand) : filtered);
  const resetPage = () => {
    setCount(24);
    if (results.current) results.current.scrollTop=0;
  };
  const clear = () => { setQuery(''); setBrand(''); setListed(false); resetPage(); field.current?.focus(); };

  return <div className="text-sm">
    {!only && <div className="mb-3 flex rounded-xl bg-shell p-1">
      {([['any','Sve'],['machine','Strojevi'],['engine','Motori']] as const).map(([key,text]) =>
        <button type="button" key={key} aria-pressed={kind===key} onClick={()=>{setKind(key);clear();}}
          className="min-h-10 flex-1 rounded-lg font-semibold text-neutral-300 aria-pressed:bg-brand aria-pressed:text-black">{text}</button>)}
    </div>}
    <div className="flex items-center gap-2 rounded-lg border border-white/20 bg-shell pl-3 focus-within:border-brand">
      <SearchIcon className="size-5 shrink-0 text-brand" />
      <input aria-label="Pretraga po marki ili oznaci" autoComplete="off" ref={field} value={query} maxLength={80}
        onChange={e=>{setQuery(e.target.value);resetPage();}}
        onKeyDown={e=>{
          if (e.key==='Enter') {e.preventDefault(); if (matches.length===1) choose(matches[0]); else results.current?.querySelector('button')?.focus();}
          if (e.key==='ArrowDown') {e.preventDefault();results.current?.querySelector('button')?.focus();}
        }}
        placeholder={kind==='engine'?'Npr. D1105 ili 4TNV98':'Npr. Kubota ili KX027-4'}
        className="h-12 w-0 flex-1 bg-transparent text-base placeholder:text-sm focus-visible:outline-none" />
      {query && <button type="button" className="action action-icon" aria-label="Obriši oznaku"
        onClick={()=>{setQuery('');resetPage();field.current?.focus();}}><XIcon className="size-5" /></button>}
    </div>
    <div className="my-2 flex flex-wrap items-center gap-2">
      <select aria-label="Proizvođač" className="h-11 min-w-0 flex-1 rounded-lg border border-white/15 bg-shell px-2 text-sm"
        value={brand} onChange={e=>{setBrand(e.target.value);resetPage();}}>
        <option value="">Sve marke</option>
        {brands.map(b=><option key={b}>{b}</option>)}
      </select>
      {items.some(m=>m.listed) && <label className="flex min-h-11 items-center gap-2 text-xs font-semibold">
        <input type="checkbox" className="size-4 accent-brand" checked={listed} onChange={e=>{setListed(e.target.checked);setBrand('');resetPage();}}/>Iz kataloga
      </label>}
    </div>
    <div className="mb-2 flex items-center justify-between text-xs text-neutral-300">
      <span role="status">Broj oznaka · {matches.length}</span>
      {(query || brand || listed) && <button type="button" className="py-1 font-semibold text-orange-300" onClick={clear}>Očisti filtere</button>}
    </div>
    <div ref={results} className="max-h-[clamp(9rem,calc(90dvh-23rem),22rem)] overflow-y-auto overscroll-contain rounded-xl border border-white/10 bg-shell"
      onKeyDown={e=>{
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        const buttons = Array.from(e.currentTarget.querySelectorAll('button'));
        const index = buttons.indexOf(e.target as HTMLButtonElement);
        if (index<0) return;
        e.preventDefault();
        if (index===0 && e.key==='ArrowUp') field.current?.focus();
        else buttons[index+(e.key==='ArrowUp' ? -1 : 1)]?.focus();
      }}>
      {matches.slice(0,count).map(m=><button type="button" key={label(m)} onClick={()=>choose(m)}
        aria-label={label(m)}
        className="flex min-h-16 w-full items-center gap-3 border-b border-white/10 p-3 text-left last:border-none hover:bg-white/5 focus-visible:-outline-offset-2">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-orange-400/10 text-brand">
          {m.kind==='Motor' ? <CogIcon className="size-5"/> : <MachineIcon/>}
        </span>
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <strong className="block">{label(m)}</strong>
          <span className="text-xs text-neutral-400">{m.kind}{m.listed && <span className="text-emerald-300"> · U katalogu</span>}</span>
        </span>
        <ArrowRightIcon className="size-4 shrink-0 text-neutral-400"/>
      </button>)}
      {matches.length>count && <button type="button" className="action w-full text-orange-300" onClick={()=>setCount(n=>n+24)}>Prikaži još</button>}
      {!matches.length && <p className="p-4 text-neutral-300">Nema te oznake na listi. Pokušajte s kraćim dijelom oznake ili drugom markom.</p>}
    </div>
    <p className="mt-3 text-xs leading-relaxed text-neutral-400">Lista služi za pretragu. Prije kupovine uporedite kataloški broj sa starim dijelom.</p>
  </div>;
}
