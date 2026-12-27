'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useToast } from '@/components/ui/ToastProvider';

const key = 'japanStrojStockWatch';
const changed = 'japan-stroj-watch';
function read(): number[] {
  try {
    const ids = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(ids) ? ids.filter(id => Number.isInteger(id) && id > 0) : [];
  } catch { return []; }
}
function save(ids: number[]) {
  localStorage.setItem(key, JSON.stringify(ids));
  window.dispatchEvent(new Event(changed));
}
export function startWatching(id: number) {
  try {
    const ids = read();
    if (ids.includes(id)) return true;
    if (ids.length >= 50) return false;
    save([...ids,id]);
    return true;
  } catch { return false; }
}
export function WatchButton({id}: {id: number}) {
  const [active, setActive] = useState(false);
  const toast = useToast();
  useEffect(() => {
    const update = () => setActive(read().includes(id));
    update();
    window.addEventListener(changed,update);
    return () => window.removeEventListener(changed,update);
  }, [id]);
  return <button onClick={() => {
    try {
      if (active) save(read().filter(i => i !== id));
      else if (!startWatching(id)) return toast.warning('Praćenje nije dostupno', 'Provjerite postavke preglednika i ograničenje od 50 dijelova.');
      toast.info(active ? 'Praćenje isključeno' : 'Praćenje uključeno', active ? undefined : 'Obavijest se prikazuje na stranici u ovom pregledniku.');
    } catch { toast.error('Preglednik ne dopušta spremanje.'); }
  }} aria-pressed={active} className="action mt-2 w-full text-orange-300 hover:bg-white/5">
    {active ? 'Isključi praćenje na uređaju' : 'Prati dostupnost na ovom uređaju'}
  </button>;
}

type Arrival = {id: number; title: string};
export default function StockWatch() {
  const [arrivals,setArrivals] = useState<Arrival[]>([]);
  useEffect(() => {
    let controller: AbortController | undefined;
    const check = async () => {
      if (document.hidden) return;
      controller?.abort();
      const ids = read();
      if (!ids.length) return setArrivals([]);
      controller = new AbortController();
      try {
        const response = await fetch('/api/stock?ids=' + ids.join(','), {signal:controller.signal, cache:'no-store'});
        if (response.ok) setArrivals(await response.json());
      } catch { /* Retry when the tab is visible again. */ }
    };
    void check();
    const timer = setInterval(check, 120000);
    document.addEventListener('visibilitychange',check);
    window.addEventListener(changed,check);
    return () => {
      controller?.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange',check);
      window.removeEventListener(changed,check);
    };
  }, []);
  return arrivals.length ? <div role="status" className="max-h-40 overflow-auto bg-emerald-950 text-emerald-100">
    {arrivals.map(item => <div className="wrap flex items-center justify-between gap-4" key={item.id}>
      <Link href={`/product/${item.id}`} className="py-3 text-sm font-semibold underline underline-offset-4">Ponovo na stanju · {item.title}</Link>
      <button className="action px-2 text-xs" onClick={() => save(read().filter(id => id !== item.id))}>Skloni</button>
    </div>)}
  </div> : null;
}
