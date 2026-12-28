import Link from 'next/link';
import type { SparePart } from '@/types';
import { available, orderable, unitPrice } from '@/lib/pricing';
import PartImage from '@/components/catalog/PartImage';
import { ArrowRightIcon } from '@/lib/icons';

export default function Comparison({items,choose,close}: {
  items:SparePart[]; choose:(index:number)=>void; close:()=>void;
}) {
  return <ol aria-label="Poređenje dijelova" className="space-y-2">
    {items.map((part,i) => <li key={part.id} className="flex gap-3 rounded-xl border border-white/15 bg-panel p-3">
      <Link href={`/product/${part.id}`} onClick={close} aria-label={`Detalji · ${part.name}`}
        className="relative mt-1 size-16 shrink-0 overflow-hidden rounded-lg bg-white">
        <PartImage src={part.thumbUrl} fallback={part.imageUrl} alt="" sizes="64px"/>
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/product/${part.id}`} onClick={close} className="block font-bold hover:text-brand">{i+1}. {part.name}</Link>
        <p className="text-xs leading-5 text-neutral-300">{[part.brand,part.model,part.catalogNumber].filter(Boolean).join(' · ')}</p>
        <div className="flex flex-wrap items-center justify-between gap-1">
          <div>
            {orderable(part) && Number(part.discount)>0 && <p className="text-xs text-orange-200">
              <del className="text-neutral-400">{Number(part.priceWithVAT).toFixed(2)} BAM</del> −{Number(part.discount)}%
            </p>}
            <p className="text-base font-extrabold tabular-nums">{orderable(part) ? `${unitPrice(part).toFixed(2)} BAM` : 'Cijena na upit'}</p>
            <p className={`text-xs ${available(part) ? 'text-emerald-300' : 'text-amber-200'}`}>{available(part) ? `${available(part)} kom. na stanju` : 'Nema na stanju'}</p>
          </div>
          <button type="button" aria-label={`Odaberi ${part.catalogNumber || part.name}`} onClick={()=>choose(i)}
            className="action action-primary gap-1 px-2 text-xs">Odaberi <ArrowRightIcon className="size-4"/></button>
        </div>
      </div>
    </li>)}
  </ol>;
}
