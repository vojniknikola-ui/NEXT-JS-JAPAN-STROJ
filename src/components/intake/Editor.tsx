import { useEffect, useId, useImperativeHandle, useState, type ReactNode, type Ref } from 'react';
import Link from 'next/link';
import MachinePicker from '@/components/machines/MachinePicker';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { amount, missing, specKeys, type Draft, type FieldName, type Fields, type Source } from '@/lib/intake/fields';
import { normalizeSku } from '@/lib/parts/naming';
import { call, formWith, json, messageOf, RequestError } from './api';
import { inputClass } from './Capture';
import Pictures from './Pictures';
import { useEdits } from './useEdits';

export type Category = { id: number; name: string };
const origins: Record<Source, string> = { photo: 'sa slike', note: 'iz opisa', web: 's interneta', guess: 'prijedlog AI', user: '' };
const labels: Partial<Record<string, FieldName>> = { priceWithoutVAT: 'priceWithVAT', price: 'priceWithVAT' };

function Row({ name, label, draft, hint, error, wide, children }: { name: FieldName; label: string; draft: Draft; hint?: ReactNode; error?: string; wide?: boolean; children: (id: string, state: string) => ReactNode }) {
  const id = useId();
  const source = draft.sources[name];
  const check = draft.info.check?.includes(name);
  return <div className={`min-w-0 ${wide ? 'sm:col-span-2' : ''}`}>
    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-2">
      <label htmlFor={id} className="text-sm font-medium text-neutral-300">{label}</label>
      {check ? <span className="text-xs font-bold text-amber-300">Provjerite{source && origins[source] && ` · ${origins[source]}`}</span>
        : source && origins[source] && <span className="text-xs text-neutral-400">{origins[source]}</span>}
    </div>
    {children(id, error ? 'border-red-400/70' : check ? 'border-amber-400/70' : '')}
    {error && <p className="mt-1 text-sm text-red-300">{error}</p>}
    {hint && <p className="mt-1 text-xs text-neutral-400">{hint}</p>}
  </div>;
}

// Keeps what is being typed, so "12," is not turned into "12" under the cursor.
function Amount({ value, whole, onValue, ...rest }: { id: string; className: string; value?: number | null; whole?: boolean; disabled: boolean; onValue: (value: number | null) => void }) {
  const [text, setText] = useState<string>();
  const shown = value === null || value === undefined ? '' : whole ? String(value) : value.toFixed(2).replace('.', ',');
  return <input {...rest} type="text" inputMode={whole ? 'numeric' : 'decimal'} autoComplete="off" placeholder={whole ? '0' : '0,00'} maxLength={12} value={text ?? shown}
    onFocus={() => setText(shown)} onBlur={() => setText(undefined)}
    onChange={event => {
      const typed = event.target.value;
      setText(typed);
      const digits = typed.replace(/\D/g, '').slice(0, 6);
      const number = whole ? (digits ? Number(digits) : null) : amount(typed);
      onValue(number !== null && number > 9_999_999 ? 9_999_999 : number);
    }} />;
}

export type EditorHandle = { addPhotos: (files: File[]) => void };
type Props = {
  draft: Draft; cats: Category[]; ai: boolean; google: boolean; ref?: Ref<EditorHandle>;
  put: (draft: Draft) => void; onClose: () => void; onRemoved: (id: number) => void; onAdded: (id: number) => void; onFind: (sku: string) => void;
};
export default function Editor({ draft, cats, ai, google, ref, put, onClose, onRemoved, onAdded, onFind }: Props) {
  const toast = useToast();
  const gone = () => { toast.info('Nacrt više nije otvoren', 'Dodan je u katalog ili odbačen na drugom uređaju.'); onRemoved(draft.id); };
  const { edits, error: saveError, change, flush, saving } = useEdits(draft.id, put, gone);
  const [visible, setVisible] = useState(true);
  const [note, setNote] = useState<string>();
  const [working, setWorking] = useState('');
  const [problem, setProblem] = useState<{ message: string; fields: Partial<Record<string, string>> }>();
  const [discarding, setDiscarding] = useState(false);

  const fields: Fields = { ...draft.fields, ...edits.fields };
  const chosen = edits.chosen ?? draft.images.filter(image => image.position !== null && image.kind !== 'document').map(image => image.id);
  const reading = draft.status === 'reading';
  const added = draft.status === 'added';
  const locked = added || draft.status === 'adding';
  const { info } = draft;
  const left = missing(draft, fields).filter(name => name !== 'slika' || !chosen.length);
  const set = (next: Fields) => {
    setProblem(old => old && { ...old, fields: Object.fromEntries(Object.entries(old.fields).filter(([key]) => !(key in next))) });
    change({ fields: next });
  };
  const text = (name: FieldName, max: number, extra: { lines?: number; onBlur?: () => void } = {}) => function Text(id: string, state: string) {
    const common = { id, maxLength: max, disabled: locked, value: String(fields[name] ?? ''), className: `${inputClass} ${state}`, onBlur: extra.onBlur, autoComplete: 'off',
      onChange: (event: { target: { value: string } }) => set({ [name]: event.target.value }) };
    return extra.lines ? <textarea {...common} rows={extra.lines} /> : <input {...common} type="text" />;
  };
  const run = async (label: string, work: () => Promise<void>) => {
    setWorking(label);
    setProblem(undefined);
    try {
      if (!(await flush())) throw new Error('Izmjene još nisu spremljene. Provjerite vezu i pokušajte ponovo.');
      await work();
    } catch (error) {
      if (error instanceof RequestError && error.status === 404) return gone();
      setProblem({ message: messageOf(error), fields: error instanceof RequestError
        ? Object.fromEntries(Object.entries(error.fieldErrors).map(([key, list]) => [labels[key] ?? key, list?.[0]])) : {} });
    } finally { setWorking(''); }
  };
  const again = (web: boolean) => run('read', async () => {
    put((await call<{ draft: Draft }>(`/${draft.id}/read`, json('POST', { web, ...(note !== undefined && { note }) }))).draft);
    setNote(undefined);
  });
  const publish = () => run('publish', async () => {
    const { id } = await call<{ id: number }>(`/${draft.id}/publish`, json('POST', { visible }));
    toast.success('Dio je dodan u katalog', fields.title);
    onAdded(id);
  });
  const discard = () => run('discard', async () => { await call(`/${draft.id}`, { method: 'DELETE' }); setDiscarding(false); onRemoved(draft.id); });

  const addPhotos = (files: File[]) => void run('photos', async () => {
    put((await call<{ draft: Draft }>(`/${draft.id}/images`, { method: 'POST', body: await formWith(files.slice(0, 4)) })).draft);
    toast.success('Slika je dodana');
  });
  useImperativeHandle(ref, () => ({ addPhotos }));
  // On a phone the editor replaces the list, so start at its top.
  useEffect(() => { if (!window.matchMedia('(min-width: 1024px)').matches) document.getElementById('intake-editor')?.scrollIntoView({ block: 'start' }); }, []);

  const specs = specKeys.slice(0, Math.min(specKeys.length, specKeys.findLastIndex(key => fields[key]) + 2));
  const net = fields.priceWithVAT ? (fields.priceWithVAT / 1.17).toFixed(2).replace('.', ',') : '';
  const box = 'rounded-lg border px-3 py-2.5 text-sm';
  return <section id="intake-editor" aria-label="Uređivanje nacrta" className="min-w-0 scroll-mt-4 rounded-xl border border-white/10 bg-panel p-4 sm:p-6">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <button type="button" onClick={onClose} className="-ml-2 mb-1 min-h-11 px-2 text-sm font-semibold text-brand lg:hidden">‹ Svi nacrti</button>
        <h2 className="text-xl font-bold text-white [overflow-wrap:anywhere]">{fields.title || (reading ? 'Novi dio' : 'Dio bez naziva')}</h2>
      </div>
      <p role="status" className={`shrink-0 pt-1 text-xs ${saveError ? 'text-red-300' : 'text-neutral-400'}`}>{saveError ? 'Nije spremljeno' : saving ? 'Spremam…' : 'Spremljeno'}</p>
    </div>

    <div className="mt-3 space-y-2">
      {reading && <p role="status" className={`${box} flex items-center gap-3 border-brand/50 bg-brand/10 text-orange-100`}>
        <span aria-hidden className="size-4 shrink-0 animate-spin rounded-full border-2 border-brand border-t-transparent" />{draft.step || 'Obrađujem'}… Možete zaključati telefon ili već uređivati.</p>}
      {added && <p className={`${box} border-emerald-500/40 bg-emerald-950/40 text-emerald-100`}>Dodano u katalog. {draft.partId && <Link className="font-bold underline" href={`/product/${draft.partId}`}>Otvori artikal</Link>}</p>}
      {draft.status === 'adding' && <p className={`${box} border-white/20`}>Upravo se dodaje u katalog…</p>}
      {draft.status === 'failed' && <p role="alert" className={`${box} border-red-400/40 bg-red-950/40 text-red-100`}>{info.error || 'Obrada je prekinuta. Pokrenite je ponovo ili popunite polja ručno.'}</p>}
      {saveError && <p role="alert" className={`${box} border-red-400/40 bg-red-950/40 text-red-100`}>{saveError} Ne zatvarajte stranicu dok se izmjene ne spreme.</p>}
      {info.warning && <p className={`${box} border-amber-400/40 bg-amber-950/40 text-amber-100`}>{info.warning}</p>}
      {info.partial && <p className={`${box} border-amber-400/40 bg-amber-950/40 text-amber-100`}>Dokument nije pročitan do kraja. Provjerite da li nedostaje neka stavka.</p>}
      {!reading && !locked && info.hint && <p className={`${box} border-sky-400/30 bg-sky-950/30 text-sky-100`}>{info.hint}</p>}
      {!added && info.matches?.map(match => <p key={match.id} className={`${box} border-amber-400/40 bg-amber-950/40 text-amber-100 [overflow-wrap:anywhere]`}>
        {match.deleted ? <>SKU {match.sku} je koristio obrisani artikal „{match.title}“. Upišite drugi SKU.</>
          : <>Već u katalogu: {match.title} (SKU {match.sku}, zaliha {match.stock}). <button type="button" className="min-h-9 font-bold underline" onClick={() => onFind(match.sku)}>Pronađi ga</button></>}
      </p>)}
    </div>

    <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <Pictures draft={draft} fields={fields} chosen={chosen} locked={locked} google={google} choose={ids => change({ chosen: ids }, 250)} put={put} />
      <div className="min-w-0 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Row wide name="title" label="Naziv" draft={draft} error={problem?.fields.title}>{text('title', 200)}</Row>
          <Row name="catalogNumber" label="Kataloški broj" draft={draft}>{text('catalogNumber', 100)}</Row>
          <Row name="sku" label="SKU" draft={draft} error={problem?.fields.sku}>{text('sku', 64, { onBlur: () => { const sku = normalizeSku(fields.sku ?? ''); if (sku !== (fields.sku ?? '')) set({ sku }); } })}</Row>
          <Row name="brand" label="Marka" draft={draft}>{text('brand', 100)}</Row>
          <Row name="model" label="Model" draft={draft}>{text('model', 100)}</Row>
          {!locked && <div className="sm:col-span-2"><MachinePicker title="Popuni marku i model" choose={machine => set({ brand: machine.brand, model: machine.model })} /></div>}
          <Row name="priceWithVAT" label="Cijena sa PDV-om (KM)" draft={draft} error={problem?.fields.priceWithVAT} hint={[net && `Bez PDV-a ${net} KM`, info.cost && `Nabavna na dokumentu: ${info.cost}`].filter(Boolean).join(' · ')}>
            {(id, state) => <Amount id={id} disabled={locked} className={`${inputClass} ${state}`} value={fields.priceWithVAT} onValue={priceWithVAT => set({ priceWithVAT })} />}</Row>
          <Row name="stock" label="Zaliha" draft={draft} error={problem?.fields.stock}>
            {(id, state) => <Amount whole id={id} disabled={locked} className={`${inputClass} ${state}`} value={fields.stock} onValue={stock => set({ stock })} />}</Row>
          <Row name="categoryId" label="Kategorija" draft={draft} error={problem?.fields.categoryId}>
            {(id, state) => <select id={id} disabled={locked} className={`${inputClass} ${state}`} value={fields.categoryId ?? ''} onChange={event => set({ categoryId: Number(event.target.value) })}>
              <option value="" disabled>Odaberite</option>{cats.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}</select>}</Row>
          <Row name="delivery" label="Dostupnost" draft={draft}>
            {(id, state) => <select id={id} disabled={locked} className={`${inputClass} ${state}`} value={fields.delivery ?? 'available'} onChange={event => set({ delivery: event.target.value as Fields['delivery'] })}>
              <option value="available">Dostupno odmah</option><option value="15_days">Za 15 dana</option><option value="on_request">Po dogovoru</option></select>}</Row>
          <Row name="partOrigin" label="Vrsta dijela" draft={draft}>
            {(id, state) => <select id={id} disabled={locked} className={`${inputClass} ${state}`} value={fields.partOrigin ?? ''} onChange={event => set({ partOrigin: event.target.value as Fields['partOrigin'] })}>
              <option value="">Bez oznake</option><option value="original">Originalni dio</option><option value="replacement">Zamjenski dio</option></select>}</Row>
          <Row wide name="application" label="Primjena" draft={draft}>{text('application', 500, { lines: 2 })}</Row>
          <Row wide name="description" label="Opis" draft={draft}>{text('description', 2000, { lines: 4 })}</Row>
          {specs.map((key, index) => <Row key={key} name={key} label={`Specifikacija ${index + 1}`} draft={draft}>{text(key, 255)}</Row>)}
        </div>

        {(info.label || Boolean(info.pages?.length)) && <details className="rounded-lg border border-white/10 px-3 py-2 text-sm">
          <summary className="cursor-pointer py-1 font-semibold">Odakle su podaci</summary>
          {info.label && <p className="mt-2 max-h-60 overflow-y-auto whitespace-pre-wrap text-neutral-300 [overflow-wrap:anywhere]">{info.label}</p>}
          {info.pages?.map(page => <a key={page.url} href={page.url} target="_blank" rel="noreferrer noopener" className="block truncate py-2 text-orange-200 underline">{page.title || page.url}</a>)}
        </details>}

        {!locked && <div className="space-y-2 rounded-lg border border-white/10 p-3">
          <label className="block text-sm font-medium text-neutral-300">Uputa agentu
            <textarea rows={2} maxLength={4000} disabled={reading || !ai} value={note ?? (info.many ? '' : draft.note)} onChange={event => setNote(event.target.value)} className={`${inputClass} mt-1.5`} placeholder="Npr. broj je na donjoj naljepnici, cijena 45 KM" />
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            {!info.many && <button type="button" className="action action-outline px-3" disabled={reading || !ai || Boolean(working)} onClick={() => void again(false)}>Popuni ponovo</button>}
            <button type="button" className="action action-outline px-3" disabled={reading || !ai || Boolean(working) || !(fields.catalogNumber || fields.model)} onClick={() => void again(true)}>Traži slike i podatke</button>
          </div>
          <p className="text-xs text-neutral-400">Polja koja ste vi izmijenili agent ne mijenja.</p>
        </div>}
      </div>
    </div>

    {!locked && <div className="sticky bottom-0 z-30 -mx-4 -mb-4 mt-6 space-y-2 rounded-b-xl border-t border-white/10 bg-panel px-4 pb-[calc(env(safe-area-inset-bottom)+.75rem)] pt-3 sm:-mx-6 sm:-mb-6 sm:px-6">
      {problem && <p role="alert" className="text-sm text-red-300">{problem.message}</p>}
      <div className="flex items-center justify-between gap-3 text-sm">
        <label className="flex min-h-9 items-center gap-2"><input type="checkbox" className="size-5 accent-[#ff7618]" checked={visible} onChange={event => setVisible(event.target.checked)} />Odmah vidljivo kupcima</label>
        <p className={left.length ? 'text-right text-amber-200' : 'text-emerald-300'}>{left.length ? `Nedostaje: ${left.join(', ')}` : 'Spremno'}</p>
      </div>
      <div className="flex gap-2">
        <button type="button" className="action action-danger px-3" disabled={Boolean(working)} onClick={() => setDiscarding(true)}>Odbaci</button>
        <button type="button" className="action action-primary flex-1" disabled={Boolean(working) || !fields.title?.trim() || !fields.sku?.trim()} onClick={() => void publish()}>{working === 'publish' ? 'Dodajem…' : 'Dodaj u katalog'}</button>
      </div>
    </div>}
    <ConfirmDialog isOpen={discarding} variant="danger" title="Odbaciti nacrt?" description="Nacrt i njegove slike brišu se na svim uređajima. Ovo se ne može poništiti."
      confirmLabel="Odbaci" isLoading={working === 'discard'} onCancel={() => setDiscarding(false)} onConfirm={() => void discard()} />
  </section>;
}
