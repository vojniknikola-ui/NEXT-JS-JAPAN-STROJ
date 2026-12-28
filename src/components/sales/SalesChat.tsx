'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { CONTACT_INFO } from '@/lib/constants';
import { useCart } from '@/lib/hooks/useCart';
import { ArrowLeftIcon, ArrowRightIcon, CartIcon, ChatIcon, PhoneIcon, PlusIcon, XIcon } from '@/lib/icons';
import { guided, type SalesReply } from '@/lib/sales/dialogue';
import Button from '@/components/ui/Button';
import ContactForm, { type ContactDraft } from './ContactForm';
import { credential, extractContact, type Topic, type Transcript } from '@/lib/sales/contact';
import { available, orderable, unitPrice } from '@/lib/pricing';
import MachinePicker from '@/components/machines/MachinePicker';
import { identifyModel, label, type CatalogModel } from '@/lib/machines/directory';
import type { Start } from './Storefront';
import Comparison from './Comparison';
import Offer from './Offer';
import Recommendation from './Recommendation';

type Selection = {productId?:number; machine?:CatalogModel; choice?:number; fresh?:boolean};
type Turn = {text:string; selection:Selection; result?:SalesReply; error?:string};
const chip = 'min-h-11 rounded-full border border-orange-300/30 bg-orange-400/5 px-3.5 py-2 text-left text-[13px] font-semibold text-orange-200 transition hover:border-brand hover:bg-brand/15';
const bubble = 'w-fit max-w-[95%] rounded-2xl rounded-tl-sm bg-[#22262b] px-4 py-3 text-neutral-100';
const examples = ['Tražim filter','Imam kataloški broj','Trebam ponudu','Posebna nabavka'];

function machines() {
  try {
    const list = JSON.parse(localStorage.getItem('japanStrojMachines') || '[]');
    if (Array.isArray(list)) return list.filter(m => typeof m?.brand === 'string' && typeof m.model === 'string')
      .slice(0,3).flatMap((m): CatalogModel[] => {
        const engine = typeof m.engine === 'string' ? identifyModel(m.engine) : undefined;
        const machine = {brand:m.brand.slice(0,80),model:m.model.slice(0,80)};
        return engine?.kind==='Motor' ? [machine,engine] : [machine];
      }).filter((m,i,all) => all.findIndex(a => label(a)===label(m))===i);
  } catch { /* local storage is optional */ }
  return [];
}

export default function SalesChat({open,close,entry}: {open:boolean;close:()=>void;entry?:Start}) {
  const path = usePathname();
  const id = Number(path.match(/^\/product\/(\d+)\/?$/)?.[1]);
  const {cartItemCount} = useCart();
  const [turns,setTurns] = useState<Turn[]>([]);
  const [draft,setDraft] = useState('');
  const [saved,setSaved] = useState<CatalogModel[]>([]);
  const [used,setUsed] = useState<Start>();
  const [sent,setSent] = useState<Topic>();
  const [lead,setLead] = useState<ContactDraft>();
  const [warning,setWarning] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const conversation = useRef<HTMLDivElement>(null);
  const newest = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const task = useRef<AbortController | null>(null);
  const last = turns.at(-1);
  const pending = last && !last.error && (!last.result || !!last.result.research);
  const previous = turns.findLast(t => !!t.result)?.result;

  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    const overflow = document.body.style.overflow;
    element.showModal();
    const refresh = window.requestAnimationFrame(()=>setSaved(machines()));
    const viewport = window.visualViewport;
    const adjustHeight = () => {
      if (!viewport || !window.matchMedia('(pointer:coarse)').matches) return;
      element.style.maxHeight = viewport.height+'px';
      element.style.top = viewport.offsetTop+'px';
      element.style.bottom = 'auto';
    }
    adjustHeight();
    viewport?.addEventListener('resize',adjustHeight);
    viewport?.addEventListener('scroll',adjustHeight);
    document.body.style.overflow = 'hidden';
    if (window.matchMedia('(pointer:fine)').matches) input.current?.focus();
    return () => {
      window.cancelAnimationFrame(refresh);
      viewport?.removeEventListener('resize',adjustHeight);
      viewport?.removeEventListener('scroll',adjustHeight);
      element.close();
      document.body.style.overflow = overflow;
    };
  },[open]);
  useEffect(() => {
    const log = conversation.current;
    if (log && open) log.scrollTop = entry && entry!==used ? log.scrollHeight : newest.current ? newest.current.offsetTop-8 : 0;
  },[turns,open,entry,used]);
  useEffect(() => () => task.current?.abort(),[]);

  function reset() {
    task.current?.abort();
    task.current = null;
    setDraft('');
    setTurns([]);
    setSent(undefined);
    setWarning('');
    input.current?.focus();
  }
  function back() {
    task.current?.abort();
    task.current = null;
    setTurns(previous => previous.slice(0,-1));
    setSent(undefined);
    setWarning('');
  }
  async function send(value:string, selection:Selection = {}, retry=false) {
    const text = value.trim();
    if (!text || task.current) return;
    if (credential.test(text)) {
      setWarning('Uklonite ključeve i lozinke iz poruke prije slanja.');
      return;
    }
    setWarning('');
    const contact = extractContact(text,previous?.state.awaiting==='code' && !previous.sourcing);
    if (contact) {
      const item = previous?.products.length===1 ? previous.products[0] : undefined;
      const message = text.replace(contact,'').trim();
      const state = previous?.state ?? {};
      const local = guided(message,state);
      const quantity = local.quantity ?? state.quantity;
      const source = previous?.sourcing || local.intent==='sourcing' || (item && (quantity ?? 1)>available(item));
      const buy = item && orderable(item) && /naru[čc]|kupujem|uzimam/i.test(text);
      setLead({contact,kind:source?'sourcing':buy?'order':'quote',item,state,quantity,message});
      return;
    }
    const controller = new AbortController();
    task.current = controller;
    const start = (retry ? turns.slice(0,-1) : turns).slice(-23);
    const turn:Turn = {text,selection};
    setUsed(entry);
    if (window.matchMedia('(pointer:coarse)').matches) input.current?.blur();
    setTurns([...start,{...turn}]);
    setDraft('');
    setSent(undefined);
    setWarning('');
    let timeout = setTimeout(() => controller.abort(),15000);
    try {
      const res = await fetch('/api/sales',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({message:text,productId:selection.productId,choice:selection.choice,
          machine:selection.machine,state:selection.fresh?undefined:previous?.state}),signal:controller.signal});
      const data = await res.json();
      if (!res.ok || !data.message) turn.error = data.error || 'Pokušajte ponovo.';
      else turn.result = data as SalesReply;
      if (turn.result?.research) {
        // Show the first reply right away, then replace it with the recommendation.
        clearTimeout(timeout);
        timeout = setTimeout(() => controller.abort(),60000);
        setTurns([...start,{...turn}]);
        turn.result = await recommendation(turn.result,controller.signal);
      }
      // Later replies carry only the numbers. Take links from the earlier recommendation.
      const known = start.flatMap(t => t.result?.picks ?? []);
      if (turn.result?.picks) turn.result.picks = turn.result.picks.map(p => p.sources ? p : known.find(k => k.number===p.number) ?? p);
    } catch {
      turn.error = 'Veza je prekinuta. Poruku možete poslati ponovo.';
    } finally {
      clearTimeout(timeout);
      if (task.current === controller) {
        task.current = null;
        setTurns([...start,{...turn}]);
      }
    }
  }
  async function recommendation(first:SalesReply,signal:AbortSignal):Promise<SalesReply> {
    try {
      const res = await fetch('/api/sales/research',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({state:first.state}),signal});
      const data = await res.json();
      if (res.ok && data.message) return data;
    } catch { if (task.current?.signal !== signal) throw new Error('cancelled'); }
    return {...first,research:false,sourcing:true,offer:true,
      message:'Pretraga interneta trenutno nije uspjela. Pošaljite upit, a prodaja će pronaći dio i nazvati vas.'};
  }
  function submitDone(kind:Topic) {
    setLead(undefined);
    setDraft('');
    setSent(kind);
  }
  function transcript(draft:ContactDraft):Transcript {
    const records = turns.map(t => ({
      customer:t.text.slice(0,500),
      assistant:t.result?.message || t.error || 'Provjera u toku',
      products:t.result?.products.map(part => [
        part.name,part.catalogNumber,part.brand,part.model,
        orderable(part) ? `${unitPrice(part).toFixed(2)} BAM` : 'Cijena na upit',
        `${available(part)} kom. na stanju`,
      ].filter(Boolean).join(' · ').slice(0,320)).concat(t.result.picks?.map(p =>
        `Preporuka s interneta: ${[p.name,p.brand,p.number].filter(Boolean).join(' ')} · ${p.fit==='confirmed' ? 'izvor navodi model' : p.fit==='disputed' ? 'izvori se ne slažu, provjeriti model' : 'model nije potvrđen, provjeriti'}`.slice(0,320)) ?? []).slice(0,3) ?? [],
    }));
    if (draft.contact) records.push({customer:draft.message || 'Ostavljen kontakt za odgovor.',
      assistant:'Otvoren obrazac za prodaju.',products:[]});
    return records.slice(-24);
  }
  const prompts = turns.length ? last?.result?.suggestions ?? [] : examples;
  const current = last?.result?.state;
  const showSaved = !turns.length || ['model','engine'].includes(current?.awaiting || '') || (current?.awaiting==='code' && !current.model);
  const start = entry && entry !== used ? entry : undefined;
  const selectMachine = ({brand,model}:CatalogModel) => void send(label({brand,model}),{machine:{brand,model}});
  const contextual = start?.product || start?.query;
  const revisit = !last?.result?.products.length && !!last?.result?.state.ids?.length && turns.length>1;
  const visibleSuggestions = (last?.result?.products.length ?? 0)>1 ? [] : prompts;
  return <dialog ref={dialog} onCancel={close} aria-labelledby="sales-title"
    className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-[#101215] text-white shadow-2xl backdrop:bg-black/55 sm:top-auto sm:right-5 sm:bottom-5 sm:left-auto sm:h-[min(720px,calc(100dvh-2.5rem))] sm:w-[438px] sm:rounded-3xl sm:border sm:border-white/15">
    <div className="flex h-full flex-col text-sm leading-relaxed">
      <header className="flex items-center gap-3 max-[355px]:gap-1.5 max-[355px]:px-2 border-b border-white/10 bg-panel px-4 pt-[max(.875rem,env(safe-area-inset-top))] pb-3">
        <span className={`grid size-11 shrink-0 place-items-center rounded-2xl bg-brand text-black ${turns.length>1?'max-[420px]:hidden':''}`}><ChatIcon className="size-6"/></span>
        <div className="min-w-0 flex-1">
          <h2 id="sales-title" className="text-base leading-6 font-extrabold tracking-tight max-[355px]:text-sm">Japan<span className="text-brand">Stroj</span> · Prodaja</h2>
          <p className="text-xs text-neutral-300">{previous?.mode === 'deepseek' ? 'AI savjetnik · DeepSeek' : previous ? 'Vođena pretraga' : 'Savjetnik za dijelove'}</p>
        </div>
        {turns.length>1 && <button type="button" className="action action-icon max-[355px]:w-9 text-neutral-300 hover:bg-white/10" aria-label="Prethodni korak" title="Prethodni korak" onClick={back}>
          <ArrowLeftIcon className="size-5" /></button>}
        {!!turns.length && <button className="action action-icon text-neutral-300 hover:bg-white/10" onClick={reset}
          title="Novi razgovor" aria-label="Novi razgovor"><PlusIcon className="size-5" /></button>}
        <button className="action action-icon hover:bg-white/10" aria-label="Zatvori razgovor" onClick={close}><XIcon className="size-6"/></button>
      </header>
      <div ref={conversation} className="relative min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 [overflow-wrap:anywhere]">
        <div className="mt-2">
          <h3 className="font-display text-[32px] leading-none font-bold">Koji dio tražite<span className="text-brand">?</span></h3>
          <p className="mt-2 text-neutral-300">Napišite naziv dijela i model stroja ili samo kataloški broj. Provjerit ću cijenu i zalihu.</p>
        </div>
        {!turns.length && !contextual && <button className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-panel p-3 text-left hover:border-brand"
          onClick={() => void send('Filter ulja za Kubota D1105')}>
          <span className="flex-1"><span className="mb-1 block text-xs font-medium text-neutral-400">Primjer pretrage</span>
            <strong>Filter ulja za Kubota D1105</strong></span><ArrowRightIcon className="size-5 text-brand"/>
        </button>}
        {turns.map((turn,i) => <div key={i} ref={i === turns.length-1 ? newest : undefined} className="space-y-3">
          <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-tr-sm bg-[#ff913f] px-4 py-2.5 font-medium text-black">{turn.text}</p>
          {turn.result ? <>
            <p role={turn === last ? 'status' : undefined} className={bubble}>
              {turn.result.research && <span className="mr-2 inline-block size-2 animate-pulse rounded-full bg-brand"/>}{turn.result.message}</p>
            {turn === last && !!turn.result.picks?.length && <Recommendation picks={turn.result.picks} sent={!!sent}
              order={pick=>setLead({kind:'sourcing',state:turn.result!.state,pick})} />}
            {turn === last && turn.result.products.length>1 && <Comparison items={turn.result.products} close={close}
              choose={index=>void send(`Odabir ${index+1} · ${turn.result!.products[index].catalogNumber}`,{choice:index+1})} />}
            {turn === last && turn.result.products.length===1 && turn.result.products.map(part =>
              <Offer key={part.id} item={part} state={turn.result!.state} close={close} contact={setLead} sent={!!sent}
                related={(name,id) => void send(`Provjeri dio · ${name}`,{productId:id})} />)}
            {turn !== last && turn.result.products.map(part => <Link key={part.id} onClick={close} href={`/product/${part.id}`}
              className="block text-xs font-semibold text-orange-300 underline underline-offset-4">{part.name} · {part.catalogNumber}</Link>)}
          </> : turn.error ? <div role="alert" className={bubble}>
            <p>{turn.error}</p>{turn === last && <button className="mt-2 min-h-10 font-bold text-orange-300"
              onClick={() => void send(turn.text,turn.selection,true)}>Pokušaj ponovo</button>}
          </div> : <p role="status" className={bubble}><span className="mr-2 inline-block size-2 animate-pulse rounded-full bg-brand"/>Provjeravam…</p>}
        </div>)}
        {!pending && contextual && <button className="flex w-full items-center gap-3 rounded-xl border border-brand/40 bg-brand/5 p-3 text-left"
          onClick={()=>start.product ? void send(`Provjeri dio · ${start.product.name}`,{productId:start.product.id}) : void send(start.query!.slice(0,500),{fresh:true})}>
          <span className="min-w-0 flex-1"><span className="mb-1 block text-xs font-semibold text-orange-200">{start.product?'Provjeri cijenu i zalihu':'Pošalji pojam iz kataloga'}</span>
            <strong>{start.product ? [start.product.name,start.product.catalogNumber].filter(Boolean).join(' · ') : start.query}</strong>
          </span><ArrowRightIcon className="size-5 shrink-0 text-brand"/>
        </button>}
        {!pending && showSaved && <MachinePicker title="Odaberi stroj ili motor"
          className="action action-outline w-full border-white/20 bg-panel text-white" choose={selectMachine} />}
        {!pending && <div className="flex flex-wrap gap-2">
          {revisit && <button className={chip} onClick={back}>Vrati me na dijelove</button>}
          {!!id && !start?.product && previous?.state.selected !== id && <button className={chip} onClick={() => void send('Provjeri ovaj dio',{productId:id})}>Provjeri ovaj dio</button>}
          {showSaved && saved.map((m,i) => <button key={i} className={chip} onClick={() => selectMachine(m)}>{label(m)}</button>)}
          {visibleSuggestions.map(text => <button key={text} className={chip} onClick={() => void send(text)}>{text}</button>)}
        </div>}
        {last && !pending && !last.result?.products.length && !last.result?.picks?.length && !sent && <Button type="button"
          variant={last.result?.offer ? 'primary' : 'outline'} className="w-full"
          onClick={()=>setLead({kind:last.result?.sourcing?'sourcing':'quote',state:previous?.state ?? {}})}>
          {last.result?.sourcing ? 'Zatraži posebnu nabavku' : 'Zatraži ponudu'}
        </Button>}
      </div>
      <footer className="border-t border-white/10 bg-panel px-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
        {sent && <p role="status" className="pt-3 text-center font-semibold text-emerald-300">
          {sent==='order'?'Narudžba je zaprimljena. Prodaja će vas kontaktirati za potvrdu.':'Upit je zaprimljen. Prodaja će vam se javiti.'}
        </p>}
        {warning && <p role="alert" className="pt-2 text-amber-200">{warning}</p>}
        <div className="flex flex-wrap items-center justify-between gap-1 px-1 text-xs font-semibold">
          <a href={`tel:${CONTACT_INFO.phoneInternational}`} className="flex min-h-11 items-center gap-1.5 hover:text-brand"><PhoneIcon className="size-4 text-brand"/>Pozovi prodaju</a>
          {cartItemCount > 0 && <Link href="/cart" onClick={close} className="flex min-h-11 items-center gap-1.5 text-orange-300">
            <CartIcon className="size-4"/>Košarica ({cartItemCount})</Link>}
        </div>
        <form className="flex items-center gap-1 rounded-2xl border border-white/20 bg-shell p-1.5 focus-within:border-brand" onSubmit={e => { e.preventDefault(); void send(draft); }}>
          <input ref={input} aria-label="Poruka prodaji" maxLength={500} autoComplete="off" value={draft} onChange={e => setDraft(e.target.value)}
            className="h-11 w-0 flex-1 bg-transparent pl-2 text-base text-white outline-none placeholder:text-neutral-400 focus-visible:outline-none"
            enterKeyHint="send" placeholder={last?.result?.state.awaiting==='quantity' ? 'Npr. 2 komada' : 'Napišite poruku…'} />
          <button aria-label="Pošalji poruku" className="action action-icon action-primary rounded-xl" disabled={pending || !draft.trim()}><ArrowRightIcon className="size-6" /></button>
        </form>
        <p className="mt-2 px-1 text-[11px] leading-4 text-neutral-400">Poruke može obraditi AI putem OpenRoutera. Kontakt i razgovor šaljete prodaji potvrdom obrasca.</p>
      </footer>
    </div>
    {lead && <ContactForm draft={lead} transcript={transcript(lead)} close={()=>setLead(undefined)} submitted={submitDone} />}
  </dialog>;
}
