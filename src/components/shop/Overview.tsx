'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/ui/ToastProvider';
import Button from '@/components/ui/Button';

type Lead = {
  id: number; kind: 'stock' | 'quote'; contact: string; details: string;
  created_at: string; resolved_at: string | null; stock: number | null;
};
type OverviewData = {openChats?:number; total: number; empty: number; low: number; normal: number; pending: number; requests: Lead[]; assistant?: {configured:boolean;model:string;dailyLimit:number}};

export default function Overview({canEdit, updating, onOpenChats}: {onOpenChats?:(count:number)=>void; canEdit: boolean; updating: boolean}) {
  const toast = useToast();
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<OverviewData>();
  const [failed,setFailed] = useState(false);
  const [testing,setTesting] = useState(false);
  const [diagnosis,setDiagnosis] = useState<{ok:boolean;message:string}>();
  async function testAgent() {
    setTesting(true);
    setDiagnosis(undefined);
    try {
      const response = await fetch('/api/admin/assistant',{method:'POST',headers:{'X-JapanStroj-Test':'assistant'},signal:AbortSignal.timeout(12000)});
      if (!response.ok) throw new Error();
      setDiagnosis(await response.json());
    } catch {
      setDiagnosis({ok:false,message:'Provjera nije završena. Provjerite vezu i prijavu u administraciju.'});
    } finally { setTesting(false); }
  }
  const [busy,setBusy] = useState(false);
  useEffect(() => {
    if (updating) return;
    const controller = new AbortController();
    fetch('/api/admin/overview', {cache:'no-store',signal:controller.signal}).then(async res => {
      if (!res.ok) throw new Error();
      const payload = await res.json();
      if (!controller.signal.aborted) { setData(payload); setFailed(false); onOpenChats?.(payload.openChats ?? 0); }
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  },[revision,updating,onOpenChats]);
  const refresh = () => setRevision(n => n + 1);
  async function toggle(item: Lead) {
    setBusy(true);
    try {
      const res = await fetch('/api/requests', {method:'PATCH', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:item.id,done:!item.resolved_at})});
      if (!res.ok) throw new Error();
      refresh();
    } catch { toast.error('Promjena statusa nije uspjela.'); }
    finally { setBusy(false); }
  }
  if (failed) return <div className="flex flex-wrap items-center gap-3 text-sm">Pregled zaliha i upita nije dostupan.
    <Button onClick={refresh} variant="outline">Pokušaj ponovo</Button></div>;
  if (!data) return <div role="status" className="animate-pulse rounded-xl bg-panel p-4">Učitavanje pregleda…</div>;
  const stats = [
    {label:'Aktivni dijelovi', value:data.total, color:'text-white'},
    {label:'Zaliha 1–3 kom.', value:data.low, color:'text-orange-300'},
    {label:'Bez zaliha', value:data.empty, color:'text-rose-300'},
    {label:'Otvoreni upiti', value:data.pending, color:'text-brand'},
  ];
  return <section aria-label="Pregled poslovanja" className="rounded-xl border border-white/10 bg-panel p-4 sm:p-6">
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {stats.map(item => <div key={item.label}>
        <p className="text-sm text-neutral-300">{item.label}</p>
        <p className={`text-3xl font-bold tabular-nums ${item.color}`}>{item.value}</p>
      </div>)}
    </div>
    <div aria-hidden className="mt-5 flex h-2.5 overflow-hidden rounded-md bg-black/30">
      {[data.normal,data.low,data.empty].map((n,i) => <div key={i} className={['bg-emerald-400','bg-orange-400','bg-rose-400'][i]}
        style={{width:`${100*n/(data.total || 1)}%`}} />)}
    </div>
    <p className="mt-2 text-xs text-neutral-300">Stanje iznad 3 komada · {data.normal} artikala</p>
    {data.assistant && <section aria-label="Prodajni agent" className="mt-4 rounded-xl border border-white/10 bg-shell p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-52">
          <h3 className="font-semibold text-white">Prodajni agent · DeepSeek</h3>
          <p className="mt-1 break-words font-mono text-xs text-orange-200">{data.assistant.model}</p>
          <p className="mt-1 text-xs leading-5 text-neutral-300">
            {!data.assistant.configured ? 'Vođena pretraga · nedostaje OPENROUTER_API_KEY' :
              !data.assistant.dailyLimit ? 'AI pozivi su isključeni' :
              `Ključ je postavljen · do ${data.assistant.dailyLimit} pokušaja dnevno`}
          </p>
        </div>
        {canEdit && <Button type="button" variant="outline" onClick={testAgent} disabled={testing}>
          {testing ? 'Provjeravam…' : 'Provjeri vezu'}</Button>}
      </div>
      {diagnosis && <p role="status" className={`mt-3 text-sm ${diagnosis.ok ? 'text-emerald-300' : 'text-amber-200'}`}>{diagnosis.message}</p>}
      {canEdit && <details className="mt-3 text-xs leading-5 text-neutral-300">
        <summary className="cursor-pointer text-orange-300">Kako aktivirati asistenta?</summary>
        <p className="mt-2">Na Vercelu dodajte tajnu <code>OPENROUTER_API_KEY</code> za željeno okruženje i pokrenite Redeploy. Ključ unosite samo na Vercelu.</p>
        <p className="mt-1">Provjera koristi do jedan AI poziv s primjerom izmišljenog upita, bez podataka kupaca.</p>
        <a className="mr-4 inline-block py-2 font-semibold underline" href="https://openrouter.ai/settings/keys" target="_blank" rel="noopener noreferrer">OpenRouter ključevi</a>
        <a className="inline-block py-2 font-semibold underline" href="https://vercel.com/vojniknikola-uis-projects/next-js-japan-stroj/settings/environment-variables" target="_blank" rel="noopener noreferrer">Vercel postavke</a>
      </details>}
    </section>}
    <details className="mt-4 border-t border-white/10">
      <summary className="cursor-pointer pt-4 font-semibold text-orange-300">Ponude i obavijesti o zalihama ({data.pending})</summary>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-neutral-400">Prikaz do 100 upita. Prvo kontaktirajte kupca, zatim označite upit kao obrađen.</span>
        <Button variant="outline" onClick={refresh}>Osvježi</Button>
      </div>
      {data.requests.length === 0 && <p className="pt-4">Nema upita.</p>}
      {data.requests.map(item => <article key={item.id} className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-shell p-4">
        <div className="min-w-0 flex-1 basis-56 break-words">
          <p className="text-xs font-bold text-neutral-300">
            {item.kind === 'quote' ? 'Ponuda' : 'Praćenje zalihe'} · {new Date(item.created_at).toLocaleDateString('bs-BA')}
            {item.resolved_at ? ' · Obrađeno' : item.kind === 'stock' && (item.stock ?? 0) > 0
              ? <span className="text-emerald-300"> · Stiglo, javite kupcu</span> : ''}
          </p>
          <p className="my-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{item.details}</p>
          <a className="text-orange-300 underline underline-offset-4" href={(item.contact.includes('@') ? 'mailto:' : 'tel:') + item.contact}>{item.contact}</a>
        </div>
        {canEdit && <Button disabled={busy} onClick={() => void toggle(item)} variant="outline">{item.resolved_at ? 'Ponovo otvori' : 'Označi kao obrađeno'}</Button>}
      </article>)}
    </details>
  </section>;
}
