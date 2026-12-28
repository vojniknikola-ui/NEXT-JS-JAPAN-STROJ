'use client';

import { useRouter } from 'next/navigation';
import MachinePicker from '@/components/machines/MachinePicker';
import { label, machineKey, canonicalBrand } from '@/lib/machines/directory';
import { useState } from 'react';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { ArrowRightIcon, TrashIcon } from '@/lib/icons';
import RequestButton from './RequestButton';

const key = 'japanStrojMachines';
type Machine = {brand: string; model: string; engine: string};
const empty = {brand:'', model:'', engine:''};
const nameOf = (item: Machine) => [item.brand,item.model,item.engine].filter(Boolean).join(' ');

export default function ShopTools({home = false, query = ''}: {home?: boolean; query?: string}) {
  const router = useRouter();
  const [open,setOpen] = useState(false);
  const [list,setList] = useState<Machine[]>([]);
  const [machine,setMachine] = useState<Machine>(empty);
  const [error,setError] = useState('');

  function show() {
    setOpen(true);
    setError('');
    try {
      const data = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(data)) setList(data.filter(m => m && typeof m.brand === 'string' && typeof m.model === 'string' && typeof m.engine === 'string'));
    } catch { setError('Spremanje na ovom uređaju nije dostupno.'); }
  }
  function save(next: Machine[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setList(next);
      setMachine(empty);
      setError('');
    } catch { setError('Nije moguće spremiti stroj u ovom pregledniku.'); }
  }

  return <section aria-label="Pomoć pri odabiru" className={home
      ? 'mt-7 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-gradient-to-r from-[#24292c] to-panel p-5 sm:p-6'
      : 'mb-5 flex flex-wrap items-center gap-2'}>
    {home && <div>
      <h2 className="text-lg font-bold sm:text-xl">Koji stroj koristite?</h2>
      <p className="mt-1 text-sm text-neutral-300">Odaberite model ili motor s liste ili sačuvajte svoj stroj.</p>
    </div>}
    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
      <MachinePicker title="Odaberi stroj" className="action action-primary col-span-2 px-3 text-[13px] sm:text-sm"
        choose={m => router.push(`/catalog?q=${encodeURIComponent(label(m))}`)} />
      <Button variant="outline" onClick={show} className="px-1.5 text-[13px] sm:px-3 sm:text-sm">Moji strojevi</Button>
      <RequestButton description={query} className="px-1.5 text-[13px] sm:px-3 sm:text-sm" />
    </div>
    {open && <Modal isOpen title="Moji strojevi" onClose={() => setOpen(false)}>
      <p className="mb-4 text-sm text-neutral-300">Strojevi se čuvaju u ovom pregledniku. Pretraga po modelu ili motoru pomaže pri odabiru. Prije kupovine provjerite kataloški broj.</p>
      {list.map((item,i) => <div key={nameOf(item)} className="mb-3 flex items-center gap-2 rounded-xl border border-white/10 bg-shell p-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold [overflow-wrap:anywhere]">{item.brand} {item.model}</p>
          <div className="flex flex-wrap gap-x-3">
            {[item.model,item.engine].filter(Boolean).map((q,index) =>
              <Link key={index} className="flex min-h-11 items-center gap-1 text-sm font-semibold text-orange-300 [overflow-wrap:anywhere]"
                onClick={() => setOpen(false)} href={`/catalog?q=${encodeURIComponent(q)}`}>
                {index ? `Motor ${q}` : 'Dijelovi za model'}<ArrowRightIcon className="size-4 shrink-0" />
              </Link>)}
          </div>
        </div>
        <button aria-label={`Ukloni ${nameOf(item)}`} className="action action-icon action-danger"
          onClick={() => save(list.filter((_,idx) => idx !== i))}><TrashIcon className="size-5" /></button>
      </div>)}
      <form className="space-y-3" onSubmit={e => {
        e.preventDefault();
        const item = {brand: canonicalBrand(machine.brand), model: machine.model.trim(), engine: machine.engine.trim()};
        if (!item.brand || !item.model) return setError('Unesite marku i model.');
        if (list.some(m => machineKey(nameOf({...m,brand:canonicalBrand(m.brand)})) === machineKey(nameOf(item)))) return setError('Ovaj stroj je već sačuvan.');
        save([item,...list]);
      }}>
        <div className="flex flex-wrap gap-2">
          <MachinePicker only="machine" title="Izaberi model" className="action action-outline flex-auto px-2 text-xs"
            choose={m => { setMachine({...machine,brand:m.brand,model:m.model}); setError(''); }} />
          <MachinePicker only="engine" title="Izaberi motor" className="action action-outline flex-auto px-2 text-xs"
            choose={m => { setMachine({...machine,engine:m.model}); setError(''); }} />
        </div>
        {(['brand','model','engine'] as const).map((field,i) => <label key={field} className="block text-sm font-semibold">
          {['Marka','Model','Motor (opcionalno)'][i]}
          <input className="mt-1 block w-full rounded-lg border border-white/15 bg-shell p-3 text-base font-normal"
            value={machine[field]} onChange={e => setMachine({...machine,[field]:e.target.value})}
            maxLength={60} required={i < 2} placeholder={['Kubota','KX027-4','D1105'][i]} />
        </label>)}
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <Button type="submit" className="w-full">Sačuvaj stroj</Button>
      </form>
    </Modal>}
  </section>;
}
