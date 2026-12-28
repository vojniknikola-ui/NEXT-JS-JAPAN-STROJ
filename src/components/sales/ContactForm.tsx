'use client';

import { useState } from 'react';
import type { SparePart } from '@/types';
import { contactField, topics, type Topic, type Transcript } from '@/lib/sales/contact';
import { describe, type Pick, type State } from '@/lib/sales/dialogue';
import { unitCents } from '@/lib/pricing';
import { startWatching } from '@/components/shop/StockWatch';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';

export type ContactDraft = {
  kind:Topic; state:State; item?:SparePart; quantity?:number;
  contact?:string; message?:string; pick?:Pick;
};

export default function ContactForm({draft,transcript,close,submitted}:{
  draft:ContactDraft; transcript:Transcript; close:()=>void; submitted:(kind:Topic)=>void;
}) {
  const {kind,item,state,pick} = draft;
  const quantity = draft.quantity ?? state.quantity ?? 1;
  const part = pick ? [pick.name,pick.brand,pick.number].filter(Boolean).join(' ') : item ? [item.name,item.catalogNumber].filter(Boolean).join(' · ') :
    [state.part,state.detail,state.code || state.miss].filter(Boolean).join(' ');
  const description = item ? '' : [pick && pick.fit!=='confirmed' && 'Provjeriti odgovara li modelu',describe(state)].filter(Boolean).join('; ');
  const machine = [state.brand || item?.brand,state.model || item?.model].filter(Boolean).join(' ');
  const summary = [part,machine,(draft.quantity || state.quantity) && `${quantity} kom.`,description,draft.message].filter(Boolean).join('\n');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);

  async function send(data:FormData) {
    if (busy) return;
    const contact = contactField.safeParse(data.get('contact'));
    if (!contact.success || (pick && contact.data.includes('@'))) { setError(pick ? 'Unesite broj telefona na koji vas prodaja može nazvati.' : 'Unesite ispravan telefon ili email.'); return; }
    const notes = String(data.get('notes') || '').trim();
    const extra = kind==='order' && item ? {
      quantity, unitCents:unitCents(item), code:item.catalogNumber, name:item.name,
    } : kind==='sourcing' ? {
      part:data.get('part'),machine:data.get('machine'),quantity:Number(data.get('quantity')),notes:notes || undefined,
    } : {details:data.get('details')};
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/requests',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({kind,partId:item?.id,contact:contact.data,transcript,...extra})});
      const result = await response.json();
      if (!response.ok || !result.ok) { setError(result.error || 'Provjerite podatke i pokušajte ponovo.'); return; }
      if (kind==='stock' && item) startWatching(item.id);
      submitted(kind);
    } catch { setError('Slanje nije potvrđeno. Provjerite vezu ili nazovite prodaju.'); }
    finally { setBusy(false); }
  }
  return <Modal isOpen title={kind==='order' ? 'Pregled narudžbe' : pick ? 'Naručite preporučeni dio' : topics[kind]} onClose={()=>{if (!busy) close();}}>
    <form className="space-y-4 text-sm" onSubmit={e=>{e.preventDefault();void send(new FormData(e.currentTarget));}}>
      {kind==='order' && item ? <>
        <div className="space-y-2 rounded-xl border border-orange-300/20 bg-shell p-4 [overflow-wrap:anywhere]">
          <strong className="block text-base">{item.name}</strong>
          <p className="text-neutral-300">{[item.catalogNumber,machine].filter(Boolean).join(' · ')}</p>
          <p>{quantity} kom. × {(unitCents(item)/100).toFixed(2)} BAM</p>
          <div className="border-t border-white/15 pt-2 text-lg font-bold text-orange-300">
            Ukupno {(unitCents(item)*quantity/100).toFixed(2)} BAM
          </div>
          <p className="text-xs text-neutral-300">PDV je uključen. Dostava se dogovara posebno.</p>
        </div>
        <p>Prodaja će vas kontaktirati za potvrdu narudžbe i dogovor o dostavi. Slanjem se ne vrši naplata.</p>
      </> : kind==='sourcing' ? <>
        <p className="text-neutral-300">{pick ? 'Prodaja vas zove da potvrdi da dio odgovara, cijenu i rok. Slanjem se ne vrši naplata.' : 'Provjerit ćemo dobavljivost, cijenu i rok isporuke. Unesite ono što znate o dijelu.'}</p>
        <label className="block space-y-1.5 font-semibold"><span>Dio ili kataloški broj</span>
          <Input name="part" required maxLength={300} defaultValue={part || (draft.message || state.look || state.place)?.slice(0,300)} placeholder="Npr. pumpa vode ili OEM broj" /></label>
        <label className="block space-y-1.5 font-semibold"><span>Marka, model stroja ili motor</span>
          <Input name="machine" required maxLength={180} defaultValue={machine} placeholder="Npr. Kubota D1105" /></label>
        <div className="flex items-end gap-3">
          <label className="block w-24 shrink-0 space-y-1.5 font-semibold"><span>Količina</span>
            <Input name="quantity" required type="number" min={1} max={9999} defaultValue={quantity}/></label>
          <label className="block min-w-0 flex-1 space-y-1.5 font-semibold"><span>Napomena (opcionalno)</span>
            <Input name="notes" maxLength={350} defaultValue={description.slice(0,350)} placeholder="Serijski broj, rok…" /></label>
        </div>
      </> : <label className="block font-semibold">Dio, kataloški broj ili model stroja
        <textarea name="details" minLength={2} required maxLength={600} rows={3} defaultValue={(summary || (draft.contact ? 'Molim da me prodaja kontaktira.' : '')).slice(0,600)}
          readOnly={kind==='stock'} placeholder="Npr. filter ulja za Kubota D1105, 2 kom."
          className="mt-2 block w-full rounded-xl border border-white/20 bg-shell p-3 text-base font-normal"/>
      </label>}
      <label className="block space-y-1.5 font-semibold"><span>{pick ? 'Telefon za potvrdu' : 'Telefon ili email'}</span>
        <Input required name="contact" defaultValue={draft.contact} maxLength={150} type={pick ? 'tel' : 'text'} placeholder={pick ? 'Npr. 061 123 456' : 'Vaš kontakt za odgovor'}/></label>
      <p className="rounded-lg bg-white/5 p-3 text-xs leading-5 text-neutral-300">Slanjem dijelite kontakt i ovaj razgovor (do 24 posljednja koraka) s prodajnim timom JapanStroja. Kontakt iz obrasca se ne šalje AI modelu.</p>
      {error && <p role="alert" className="text-red-300">{error}</p>}
      <Button type="submit" disabled={busy} className="w-full">{busy ? 'Slanje…' : kind==='order' || pick ? 'Pošalji narudžbu' : 'Pošalji upit'}</Button>
    </form>
  </Modal>;
}
