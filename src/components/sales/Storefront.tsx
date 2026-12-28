'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { CartProvider } from '@/lib/hooks/useCart';
import { ChatIcon } from '@/lib/icons';

const Chat = dynamic(() => import('./SalesChat'), {ssr:false});
export type Start = {query?:string; product?:{id:number; name:string; catalogNumber:string}};
const Sales = createContext<(entry?:Start) => void>(() => {});

export function AskSales({query,product}:Start) {
  const open = useContext(Sales);
  return <button type="button" aria-haspopup="dialog" onClick={()=>open({query,product})}
    className={`action action-outline ${product?'mt-2 w-full':''}`}>
    <ChatIcon className="size-5 text-brand" />{product?'Pitaj za ovaj dio':'Pitaj prodaju'}
  </button>;
}

export function SalesButton({mobile = false}: {mobile?: boolean}) {
  const open = useContext(Sales);
  return <button type="button" aria-label="Razgovor s prodajom" title={mobile ? undefined : 'Pitajte za dio'} aria-haspopup="dialog" onClick={()=>open()}
    className={mobile
      ? 'tab text-brand active:bg-white/5'
      : 'fixed right-3 bottom-6 z-40 hidden size-13 items-center justify-center gap-2 rounded-full border border-orange-300/60 bg-brand text-sm font-extrabold text-black shadow-[0_5px_26px_#0006] transition hover:-translate-y-0.5 hover:bg-orange-400 lg:flex min-[1640px]:right-6 min-[1640px]:w-auto min-[1640px]:px-5'}>
    <ChatIcon aria-hidden className="size-6"/>{mobile ? 'Prodaja' : <span className="max-[1639px]:hidden">Pitajte za dio</span>}
  </button>;
}

export default function Storefront({children}: {children:ReactNode}) {
  const path = usePathname();
  const [open,setOpen] = useState<boolean>();
  const [entry,setEntry] = useState<Start>();
  if (path.startsWith('/admin')) return children;
  return <CartProvider>
    <Sales.Provider value={context => {setEntry(context); setOpen(true);}}>
      {children}
      <SalesButton />
      {open !== undefined && <Chat entry={entry} open={open} close={() => setOpen(false)} />}
    </Sales.Provider>
  </CartProvider>;
}
