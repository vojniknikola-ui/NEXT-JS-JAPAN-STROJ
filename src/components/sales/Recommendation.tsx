import { useState } from 'react';
import type { Fit, Pick } from '@/lib/sales/dialogue';
import Button from '@/components/ui/Button';

const labels: Record<Fit,string> = {yes:'Navodi vaš model', no:'Navodi druge modele', unclear:'Ne navodi vaš model'};
function Sources({pick}: {pick:Pick}) {
  const groups = (['yes','no','unclear'] as const).map(fit => ({fit,links:pick.sources?.filter(s => (s.fits ?? 'unclear')===fit) ?? []})).filter(g => g.links.length);
  return <div className="space-y-1 text-xs leading-5 text-neutral-300">
    {groups.map(({fit,links}) => <p key={fit}>
      <span className={fit==='no' ? 'text-amber-200' : ''}>{labels[fit]}: </span>
      {links.map((source,n) => <span key={source.url}>{n>0 && ', '}<a href={source.url} target="_blank" rel="noopener noreferrer nofollow"
        className="font-semibold text-orange-300 underline underline-offset-4">{new URL(source.url).hostname.replace(/^www\./,'')}</a></span>)}
    </p>)}
  </div>;
}

export default function Recommendation({picks,order,sent}: {picks:Pick[]; order:(pick:Pick)=>void; sent:boolean}) {
  const [all,setAll] = useState(false);
  const shown = all ? picks : picks.slice(0,1);
  return <div className="space-y-3">
    <ul aria-label="Preporučeni dijelovi" className="space-y-3">
      {shown.map((pick,i) => <li key={pick.number} className="space-y-2.5 rounded-2xl border border-white/15 bg-gradient-to-br from-[#252a30] to-[#15181d] p-3.5 shadow-lg">
        <p className="text-xs font-semibold text-orange-200">{i===0 ? 'Moja preporuka' : 'Druga mogućnost'}</p>
        <div>
          <h3 className="text-base font-bold text-white first-letter:uppercase">{pick.name}</h3>
          <p className="text-lg font-extrabold tracking-wide text-orange-300 tabular-nums">{[pick.brand,pick.number].filter(Boolean).join(' ')}</p>
        </div>
        {pick.fit==='disputed' && <p className="rounded-lg bg-amber-300/10 px-3 py-2 text-xs leading-5 text-amber-200">Izvori se ne slažu odgovara li vašem modelu. Prodaja provjerava prije isporuke.</p>}
        {!!pick.alternatives?.length && <p className="text-xs leading-5 text-neutral-300">Zamjenske oznake: {pick.alternatives.join(', ')}</p>}
        {!!pick.sources?.length && <Sources pick={pick} />}
        {!sent && <Button className="w-full" variant={i===0 ? 'primary' : 'outline'} aria-label={`Naruči ${pick.number}`} onClick={()=>order(pick)}>Naruči ovaj dio</Button>}
      </li>)}
    </ul>
    {picks.length>1 && <button type="button" aria-expanded={all} onClick={()=>setAll(!all)}
      className="min-h-11 w-full text-sm font-semibold text-orange-300 underline underline-offset-4">
      {all ? 'Sakrij druge mogućnosti' : `Prikaži druge mogućnosti (${picks.length-1})`}</button>}
  </div>;
}
