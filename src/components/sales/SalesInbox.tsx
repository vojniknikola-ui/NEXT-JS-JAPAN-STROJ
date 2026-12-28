'use client';

import { useEffect, useState } from 'react';
import { topics, type Topic, type Transcript } from '@/lib/sales/contact';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/ToastProvider';

type Conversation = {
  id:number; kind:Topic; details:string; contact:string; stock:number|null;
  created_at:string; resolved_at:string|null; transcript:Transcript;
};
type Result = {items:Conversation[]; more:boolean};
const dateTime = new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Sarajevo'});
const selectClass = 'min-h-11 rounded-xl border border-white/15 bg-shell px-3 text-sm font-semibold text-white';

export default function SalesInbox() {
  const [status,setStatus] = useState('all');
  const [kind,setKind] = useState('all');
  const [page,setPage] = useState(1);
  const [revision,setRevision] = useState(0);
  const [data,setData] = useState<Result>();
  const [error,setError] = useState(false);
  const [busy,setBusy] = useState(false);
  const toast = useToast();
  const refresh = () => {setData(undefined);setError(false);setRevision(r=>r+1);};

  useEffect(()=>{
    const controller = new AbortController();
    const params = new URLSearchParams({kind,status,page:String(page)});
    fetch(`/api/admin/conversations?${params}`,{signal:controller.signal,cache:'no-store'})
      .then(async response=>{
        if (!response.ok) throw new Error();
        const value:Result = await response.json();
        if (controller.signal.aborted) return;
        if (page>1 && !value.items.length) setPage(p=>p-1);
        else setData(value);
      }).catch(()=>{if (!controller.signal.aborted) setError(true);});
    return ()=>controller.abort();
  },[kind,status,page,revision]);

  async function toggle(row:Conversation) {
    setBusy(true);
    try {
      const response = await fetch('/api/admin/conversations',{method:'PATCH',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:row.id,done:!row.resolved_at})});
      if (!response.ok) throw new Error();
      refresh();
      toast.success(row.resolved_at?'Razgovor ponovo otvoren':'Razgovor označen kao riješen');
    } catch {toast.error('Status nije promijenjen. Provjerite prijavu i pokušajte ponovo.');}
    finally {setBusy(false);}
  }

  return <section className="space-y-4 text-sm" aria-label="Razgovori s kupcima">
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label="Vrsta upita" className={selectClass} value={kind} onChange={e=>{setKind(e.target.value);setPage(1);refresh();}}>
        <option value="all">Sve vrste</option>
        {Object.entries(topics).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select>
      <select aria-label="Status razgovora" className={selectClass} value={status} onChange={e=>{setStatus(e.target.value);setPage(1);refresh();}}>
        <option value="all">Svi statusi</option><option value="open">Otvoreni</option><option value="done">Riješeni</option>
      </select>
      <Button className="sm:ml-auto" variant="outline" onClick={refresh}>Osvježi</Button>
    </div>
    {error ? <p role="alert" className="text-amber-200">Nije moguće učitati razgovore. Provjerite prijavu i osvježite prikaz.</p>
      : !data ? <p role="status">Učitavam razgovore…</p>
      : !data.items.length && <div className="rounded-2xl border border-dashed border-white/20 p-8 text-center">
        <h3 className="text-lg font-bold">Nema razgovora za ovaj odabir</h3>
        <p className="mt-2 text-neutral-300">Ovdje se prikazuju razgovori koje kupci pošalju zajedno s kontaktom.</p>
      </div>}
    {data?.items.map(row=>{
      const email = row.contact.includes('@');
      const href = email ? `mailto:${row.contact}` : `tel:${row.contact.replace(/[^\d+]/g,'')}`;
      return <article key={row.id} className="rounded-2xl border border-white/10 bg-panel p-4 [overflow-wrap:anywhere] sm:p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-orange-300">{topics[row.kind]} #{row.id}</span>
          <span className={row.resolved_at?'rounded-full bg-white/10 px-2 py-1 text-neutral-300':'rounded-full bg-emerald-400/15 px-2 py-1 text-emerald-200'}>
            {row.resolved_at?'Riješen':'Otvoren'}</span>
          <time className="text-neutral-400 sm:ml-auto" dateTime={row.created_at}>{dateTime.format(new Date(row.created_at))}</time>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold"><a className="underline decoration-white/30 underline-offset-4 hover:text-brand" href={href}>{row.contact}</a></h3>
            <p className="mt-2 whitespace-pre-line leading-relaxed text-neutral-200">{row.details}</p>
            {row.stock!==null && <p className="mt-1 text-xs text-neutral-300">Trenutna zaliha · {row.stock} kom.</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <a className="action action-primary px-3" href={href}>{email?'Napiši email':'Pozovi kupca'}</a>
            <Button variant="outline" disabled={busy} onClick={()=>void toggle(row)}>{row.resolved_at?'Ponovo otvori':'Označi riješenim'}</Button>
          </div>
        </div>
        <details className="mt-4 border-t border-white/10 pt-1">
          <summary className="cursor-pointer py-3 font-semibold text-orange-200">Prikaži razgovor ({row.transcript.length})</summary>
          <ol className="mx-auto max-w-3xl space-y-4 rounded-xl bg-shell p-3 sm:p-5">
            {row.transcript.map((turn,i)=><li key={i} className="space-y-2">
              <div className="ml-auto w-fit max-w-[90%] rounded-xl bg-orange-300/10 px-4 py-3">
                <strong className="block text-xs text-orange-200">Kupac</strong>{turn.customer}
              </div>
              <div className="w-fit max-w-[90%] rounded-xl bg-white/5 px-4 py-3">
                <strong className="block text-xs text-neutral-400">JapanStroj</strong>{turn.assistant}
                {turn.products.map((product,index)=><p key={index} className="mt-2 border-t border-white/10 pt-2 text-xs text-orange-100">{product}</p>)}
              </div>
            </li>)}
          </ol>
        </details>
      </article>;
    })}
    {data && (page>1 || data.more) && <div className="flex items-center justify-center gap-2">
      <Button variant="outline" disabled={page===1} onClick={()=>{setPage(page-1);refresh();}}>Prethodna</Button>
      <span>{page}</span>
      <Button variant="outline" disabled={!data.more} onClick={()=>{setPage(page+1);refresh();}}>Sljedeća</Button>
    </div>}
  </section>;
}
