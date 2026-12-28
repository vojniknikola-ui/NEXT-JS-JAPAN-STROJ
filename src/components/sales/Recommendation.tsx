import type { Pick } from '@/lib/sales/dialogue';
import Button from '@/components/ui/Button';

export default function Recommendation({picks,order,sent}: {picks:Pick[]; order:(pick:Pick)=>void; sent:boolean}) {
  return <ul aria-label="Preporučeni dijelovi" className="space-y-3">
    {picks.map((pick,i) => <li key={pick.number} className="space-y-2.5 rounded-2xl border border-white/15 bg-gradient-to-br from-[#252a30] to-[#15181d] p-3.5 shadow-lg">
      <p className="text-xs font-semibold text-orange-200">{i===0 ? 'Moja preporuka' : 'Druga mogućnost'}</p>
      <div>
        <h3 className="text-base font-bold text-white first-letter:uppercase">{pick.name}</h3>
        <p className="text-lg font-extrabold tracking-wide text-orange-300 tabular-nums">{[pick.brand,pick.number].filter(Boolean).join(' ')}</p>
      </div>
      {!!pick.alternatives?.length && <p className="text-xs leading-5 text-neutral-300">Zamjenske oznake: {pick.alternatives.join(', ')}</p>}
      {!!pick.sources?.length && <p className="text-xs leading-5 text-neutral-300">
        {pick.confirmed ? 'Izvor navodi vaš model: ' : 'Izvor: '}
        {pick.sources.map((source,n) => <span key={source.url}>{n>0 && ', '}<a href={source.url} target="_blank" rel="noopener noreferrer nofollow"
          className="font-semibold text-orange-300 underline underline-offset-4">{new URL(source.url).hostname.replace(/^www\./,'')}</a></span>)}
      </p>}
      {!sent && <Button className="w-full" variant={i===0 ? 'primary' : 'outline'} aria-label={`Naruči ${pick.number}`} onClick={()=>order(pick)}>Naruči ovaj dio</Button>}
    </li>)}
  </ul>;
}
