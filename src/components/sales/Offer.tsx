'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/lib/hooks/useCart';
import { available, orderable, unitCents, unitPrice } from '@/lib/pricing';
import type { CartItem, SparePart } from '@/types';
import { CartIcon, CheckIcon, MinusIcon, PlusIcon } from '@/lib/icons';
import type { PartData } from '@/components/catalog/ProductCard';
import PartImage from '@/components/catalog/PartImage';
import type { ContactDraft } from './ContactForm';
import Button from '@/components/ui/Button';
import type { State } from '@/lib/sales/dialogue';

function Complements({part,choose}: {part:SparePart; choose:(name:string,id:number)=>void}) {
  const [items,setItems] = useState<PartData[]>([]);
  const {cartItems} = useCart();
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/related?partId=${part.id}`,{signal:controller.signal})
      .then(res => res.ok ? res.json() : [])
      .then(rows => {
        if (!controller.signal.aborted && Array.isArray(rows)) setItems(rows);
      }).catch(() => { /* The basket remains available without suggestions. */ });
    return () => controller.abort();
  },[part.id]);
  const options = items.filter(p => p.model && part.model && p.model.toLowerCase() === part.model.toLowerCase()
    && p.brand?.toLowerCase() === part.brand.toLowerCase() && available(p)
    && p.title !== part.name && !cartItems.some(row => row.part.id === p.id)).slice(0,2);
  return <div className="space-y-2 text-xs text-neutral-300">
    <p>U košarici možete zatražiti predračun ili poslati narudžbu putem WhatsAppa ili Vibera.</p>
    {options.length > 0 && <p className="pt-1 font-semibold text-white">Trebate li još nešto za {part.brand} {part.model}?</p>}
    {options.map(p => <button key={p.id} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg bg-shell px-3 text-left hover:text-white"
      onClick={() => choose(p.title,p.id)}><span>{p.title} · {p.catalogNumber || p.sku}</span>
      <strong className="shrink-0 text-orange-300">{orderable(p) ? `${unitPrice(p).toFixed(2)} BAM` : 'Na upit'} →</strong>
    </button>)}
  </div>;
}

export default function Offer({item,state,close,contact,sent,related}: {
  item:SparePart; state:State; close:()=>void; contact:(lead:ContactDraft)=>void; sent:boolean; related:(name:string,id:number)=>void;
}) {
  const {cartItems,isLoaded,addToCart} = useCart();
  const [part,setPart] = useState(item);
  const [quantity,setQuantity] = useState(state.quantity ?? 1);
  const [busy,setBusy] = useState(false);
  const [added,setAdded] = useState(false);
  const [error,setError] = useState('');
  const current = cartItems.find(row => row.part.id === part.id)?.quantity ?? 0;
  const remaining = Math.max(0,available(part)-current);
  const priced = orderable(part);
  const open = (kind:ContactDraft['kind']) => contact({kind,item:part,state,quantity});
  const needsSourcing = quantity>available(part);
  const rate = Number(part.discount ?? 0);
  const change = (value:number) => { setQuantity(value); setError(''); setAdded(false); };
  async function add() {
    if (busy || !isLoaded || quantity > remaining || !priced) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/checkout', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify([{part:{id:part.id},quantity:quantity+current}]),
      });
      const data: {cartItems:CartItem[];error?:string} = await response.json();
      if (!response.ok) { setError(data.error || 'Provjerite količinu.'); return; }
      const fresh = data.cartItems[0]?.part;
      if (!fresh || fresh.id !== part.id || !orderable(fresh) || available(fresh) < quantity+current) throw new Error();
      setPart(fresh);
      if (unitCents(fresh) !== unitCents(part) || fresh.catalogNumber !== part.catalogNumber || fresh.name !== part.name) {
        setError('Podaci su promijenjeni. Provjerite novi iznos i oznaku pa ponovo potvrdite.');
        return;
      }
      addToCart(fresh,quantity);
      setAdded(true);
    } catch {
      setError('Dio nije dodan. Pokušajte ponovo ili pošaljite upit za ponudu.');
    } finally { setBusy(false); }
  }

  return <article className="space-y-3 rounded-2xl border border-white/15 bg-gradient-to-br from-[#252a30] to-[#15181d] p-3 shadow-lg">
    <Link onClick={close} href={`/product/${part.id}`} className="group flex items-center gap-3 rounded-lg">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-white">
        <PartImage src={part.thumbUrl} fallback={part.imageUrl} alt="" sizes="80px" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-bold text-white group-hover:text-brand">{part.name}</h3>
        <p className="text-xs leading-5 text-neutral-300">{[part.brand,part.model,part.catalogNumber].filter(Boolean).join(' · ')}</p>
        <span className="text-xs font-bold text-orange-300">Detalji dijela →</span>
      </div>
    </Link>
    <div className="flex flex-wrap items-center justify-between gap-1 border-t border-white/10 pt-2">
      <div>
        {priced && rate>0 && <div className="mb-1 flex items-center gap-2 text-xs">
          <del className="text-neutral-300">{Number(part.priceWithVAT).toFixed(2)} BAM</del>
          <span className="rounded-md bg-orange-300 px-1.5 py-0.5 font-bold text-black">−{rate}%</span>
        </div>}
        <strong className="text-xl font-extrabold tabular-nums">{priced ? `${unitPrice(part).toFixed(2)} BAM` : 'Na upit'}</strong>
        {priced && <span className="ml-1 text-xs text-neutral-300">/ kom. s PDV-om</span>}</div>
      <p className={`text-xs font-semibold ${available(part)?'text-emerald-300':'text-amber-300'}`}>
        {available(part) ? `Na stanju ${available(part)} kom.` : 'Nema na stanju'}</p>
    </div>
    {!sent && !added && !needsSourcing && priced && remaining>=quantity && !error &&
      <Button className="w-full" disabled={busy || !isLoaded} onClick={()=>open('order')}>Naruči odmah</Button>}
    {added && current > 0 ? <Link onClick={close} href="/cart" className="action w-full bg-emerald-200 px-2 text-emerald-950">
      <CheckIcon className="size-5" /> Dodano · Pregledaj košaricu
    </Link> : priced && available(part) > 0 && remaining > 0 ? <>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-lg bg-black/35 font-bold tabular-nums">
          <button className="action action-icon" aria-label="Smanji količinu" disabled={busy || quantity<=1}
            onClick={() => change(Math.min(quantity-1,remaining))}><MinusIcon className="size-4" /></button>
          <span className="min-w-5 text-center">{quantity}</span>
          <button className="action action-icon" aria-label="Povećaj količinu" disabled={busy || quantity>=remaining}
            onClick={() => change(quantity+1)}><PlusIcon className="size-4" /></button>
        </div>
        <button className="action action-outline flex-1 px-2 max-[355px]:text-xs" disabled={busy || !isLoaded || quantity>remaining}
          onClick={() => void add()}><CartIcon className="size-5" />{busy ? 'Provjera…' : 'Dodaj u košaricu'}</button>
      </div>
      {quantity > remaining ? <p className="text-xs text-amber-200">Možete dodati još {remaining} kom. Provjerite i košaricu.</p>
        : quantity > 1 && <p className="text-right text-sm font-bold text-orange-300">Ukupno {(unitCents(part)*quantity/100).toFixed(2)} BAM</p>}
    </> : current && available(part) ? <Link href="/cart" onClick={close} className="action action-outline w-full">Pregledaj košaricu</Link> : null}
    {added && current > 0 && <Complements part={part} choose={related} />}
    {error && <p role="alert" className="text-sm text-amber-200">{error}</p>}
    {!sent && !added && <>
      {needsSourcing && <>
        <Button className="w-full" onClick={()=>open('sourcing')}>Zatraži posebnu nabavku</Button>
        {!available(part) && <Button variant="outline" className="w-full px-2" onClick={()=>open('stock')}>Obavijesti me kada stigne</Button>}
      </>}
      {!needsSourcing && (!priced || !remaining || quantity>remaining || error || ['code','none','confirm'].includes(state.awaiting ?? '')) &&
        <Button className="w-full" variant={priced ? 'outline' : 'primary'} onClick={()=>open('quote')}>Zatraži ponudu</Button>}
    </>}
  </article>;
}
