'use client';

import { useState } from 'react';
import { startWatching } from './StockWatch';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { CONTACT_INFO } from '@/lib/constants';
import { WhatsAppIcon } from '@/lib/icons';
import { useToast } from '@/components/ui/ToastProvider';

export default function RequestButton({description = '', partId, stock = false, className = '', primary = false, onSubmitted}: {
  description?: string; partId?: number; stock?: boolean; className?: string; primary?: boolean; onSubmitted?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState('');
  const [contact, setContact] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const label = stock ? 'Obavijesti me kada stigne' : 'Zatraži ponudu';

  async function submit() {
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/requests', {method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({details, contact, partId, kind: stock ? 'stock' : 'quote'})});
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Pokušajte ponovo.');
      if (stock && partId) startWatching(partId);
      setOpen(false);
      setContact('');
      onSubmitted?.();
      toast.success('Upit je zaprimljen', stock ? 'Javit ćemo se kada dio stigne.' : 'Odgovor ćete dobiti na uneseni kontakt.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Pokušajte ponovo.');
    } finally { setPending(false); }
  }
  return <>
    <Button type="button" variant={primary ? 'primary' : 'outline'} className={className}
      onClick={() => { setDetails(description.slice(0,600)); setError(''); setOpen(true); }}>{label}</Button>
    {open && <Modal isOpen={open} title={label} onClose={() => setOpen(false)}>
      <form className="space-y-4 text-sm" onSubmit={event => {event.preventDefault(); void submit();}}>
        <label className="block font-semibold">Dio, kataloški broj ili model stroja
          <textarea required minLength={2} maxLength={600} rows={3} value={details} readOnly={stock}
            onChange={e => setDetails(e.target.value)} placeholder="Npr. filter ulja za Kubota D1105, 2 kom."
            className="mt-2 block w-full rounded-lg border border-white/20 bg-shell p-3 text-base font-normal" />
        </label>
        <label className="block space-y-2 font-semibold"><span>Telefon ili email</span>
          <Input required maxLength={150} value={contact} onChange={e => setContact(e.target.value)}
            placeholder="Vaš kontakt za odgovor" />
        </label>
        <p className="text-sm leading-relaxed text-neutral-300">
          {stock ? 'Prodajni tim će vas kontaktirati kada dio stigne. Uključit ćemo i praćenje u ovom pregledniku.' : 'Upit prima prodajni tim JapanStroja.'}
        </p>
        {error && <p role="alert" className="text-red-300">{error}</p>}
        <Button type="submit" disabled={pending} className="w-full">{pending ? 'Slanje…' : 'Pošalji upit'}</Button>
        <a className="action action-outline w-full" target="_blank" rel="noopener noreferrer"
          href={`https://wa.me/${CONTACT_INFO.phoneClean}?text=${encodeURIComponent(label + ' — ' + details)}`}><WhatsAppIcon className="size-6" /> Pošalji putem WhatsAppa</a>
      </form>
    </Modal>}
  </>;
}
