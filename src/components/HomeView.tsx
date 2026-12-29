'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductCard, { type PartData } from '@/components/catalog/ProductCard';
import PartImage from '@/components/catalog/PartImage';
import { unitPrice } from '@/lib/pricing';
import { useSuggestions } from '@/components/catalog/Suggestions';
import ShopTools from '@/components/shop/ShopTools';
import { useBrands } from '@/lib/hooks/useBrands';
import { uniqueBrands } from '@/lib/machines/directory';
import Button from '@/components/ui/Button';
import { ArrowRightIcon, SearchIcon, WhatsAppIcon } from '@/lib/icons';
import { CONTACT_INFO } from '@/lib/constants';
import { useCart } from '@/lib/hooks/useCart';
import type { Page, SparePart } from '@/types';
import { slug } from '@/lib/parts/naming';
import styles from './home.module.css';

type ViewedPart = Pick<SparePart, 'id' | 'name' | 'imageUrl' | 'priceWithVAT' | 'thumbUrl' | 'blurData' | 'discount'> & {
  currency?: string;
};

const shortcuts = [
  { label: 'Filteri', query: 'filter', position: '0% 0%' },
  { label: 'Klipovi', query: 'klip', position: '100% 0%' },
  { label: 'Pumpe', query: 'pumpa', position: '0% 100%' },
  { label: 'Ležajevi', query: 'ležaj', position: '100% 100%' },
];

function catalogLink(q: string) {
  return q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog';
}

export default function HomeView({ initialParts, initialBrands }: { initialParts?: PartData[]; initialBrands?: string[] }) {
  const router = useRouter();
  const [query,setQuery] = useState('');
  const {field,suggestions} = useSuggestions(query);
  const [activePage, setActivePage] = useState<Page>('home');
  const { cartItemCount } = useCart();
  const [parts, setParts] = useState<PartData[]>(initialParts ?? []);
  const allBrands = useBrands(initialBrands);
  const brands = allBrands.length ? allBrands.slice(0, 4) : uniqueBrands(parts.map(part => part.brand || '')).slice(0, 4);
  const [viewed, setViewed] = useState<ViewedPart[]>([]);
  const [loading, setLoading] = useState(!initialParts);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('japanStrojRecentlyViewed') || '[]');
      if (Array.isArray(saved)) setViewed(saved.slice(0, 4));
    } catch {
      // History is optional when browser storage is unavailable.
    }
  }, []);

  useEffect(() => {
    if (initialParts) return;
    const controller = new AbortController();
    async function loadFeatured() {
      try {
        const res = await fetch('/api/parts?status=active&limit=4', { signal: controller.signal });
        if (!res.ok) throw new Error('Katalog nije dostupan');
        const data: PartData[] | { items?: PartData[] } = await res.json();
        if (!controller.signal.aborted) setParts(Array.isArray(data) ? data : data.items ?? []);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadFeatured();
    return () => controller.abort();
  }, [retry, initialParts]);

  return (
    <div className="flex min-h-screen flex-col bg-shell text-white">
      <Header activePage={activePage} setActivePage={setActivePage} cartItemCount={cartItemCount} />
      <main>
        <section className={styles.hero} aria-labelledby="home-title">
          <div className={styles.photo}>
            <Image src="/bager.webp" alt="" fill priority sizes="100vw" />
          </div>
          <div className={`wrap ${styles.copy}`}>
            <p className="eyebrow max-sm:text-[10px]">JapanStroj · Vareš, BiH</p>
            <h1 id="home-title" data-testid="hero-title" className={`${styles.headline} font-display font-bold`}>
              Rezervni dijelovi<br /><span className="text-brand">za vaše strojeve</span>
            </h1>
            <p className="max-w-[41ch] text-balance text-sm leading-relaxed text-neutral-200 sm:text-base lg:text-lg">
              Pronađite dio po nazivu, modelu stroja ili kataloškom broju.
            </p>
            <form action="/catalog" role="search" onSubmit={(e) => {
              e.preventDefault();
              const q = new FormData(e.currentTarget).get('q');
              router.push(catalogLink(String(q ?? '').trim()));
            }} className="relative mt-5 flex max-w-[36rem] items-center gap-2.5 rounded-xl bg-white p-1.5 pl-4 text-black shadow-lg focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-2 focus-within:ring-offset-black sm:mt-7 sm:w-[55%] sm:pl-5">
              <SearchIcon className="size-5 shrink-0 text-neutral-500" aria-hidden />
              <input {...field} autoComplete="off" value={query} onChange={e => setQuery(e.target.value)} type="search" name="q" placeholder="Naziv ili kataloški broj" aria-label="Pretraga dijelova"
                className="min-w-0 flex-1 bg-white py-2 text-base outline-none placeholder:text-sm placeholder:text-neutral-500 sm:placeholder:text-base" />
              <Button type="submit" aria-label="Pretraži katalog" className="px-3.5 sm:min-h-12 sm:px-6">
                <span className="max-sm:sr-only">Pretraži</span><ArrowRightIcon className="size-5" />
              </Button>
              {suggestions}
            </form>
            <div className="mt-3 flex min-h-9 flex-wrap items-center gap-x-4 text-xs font-medium sm:gap-x-5 sm:text-sm">
              {brands.length > 0 && <span className="text-neutral-400 max-[370px]:hidden">Brendovi</span>}
              {!loading && !brands.length && <Link href="/catalog" className="underline underline-offset-4 hover:text-brand">Pregledajte katalog</Link>}
              {brands.map((brand) => (
                <Link key={brand} href={`/dijelovi/${slug(brand)}`} className="max-w-full truncate py-2 underline decoration-white/40 underline-offset-4 hover:text-brand">{brand}</Link>
              ))}
            </div>
          </div>
        </section>

        <div className="wrap pb-12 sm:pb-16">
          <section aria-labelledby="shortcuts" className="pt-7 sm:pt-10">
            <div className="mb-4 flex items-center justify-between gap-2 sm:mb-6">
              <h2 id="shortcuts" className="section-title max-sm:text-xl">Vrste dijelova</h2>
              <Link href="/catalog" className="action action-outline gap-1.5 px-3 max-sm:text-xs sm:px-5">
                Cijeli katalog <ArrowRightIcon className="size-4 text-brand sm:size-5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
              {shortcuts.map(({ label, query, position }) => (
                <Link key={label} href={catalogLink(query)}
                  className={`${styles.tile} group relative flex min-h-24 flex-col items-start justify-center gap-3 overflow-hidden rounded-xl border border-white/10 px-3 transition-colors hover:border-brand focus-visible:border-brand sm:min-h-36 sm:gap-5 sm:px-6 lg:px-5 xl:min-h-40 xl:px-6`}>
                  <span className="text-sm font-bold tracking-tight min-[380px]:text-base sm:text-xl xl:text-[22px]">{label}</span>
                  <ArrowRightIcon aria-hidden className="size-5 text-brand transition-transform group-hover:translate-x-1 sm:size-6" />
                  <span className={styles.component} style={{ backgroundPosition: position }} aria-hidden />
                </Link>
              ))}
            </div>
          </section>

          <ShopTools home />
          {(loading || failed || parts.length > 0) && (
            <section aria-labelledby="featured" className="mt-10 sm:mt-14">
              <h2 id="featured" className="section-title mb-5 sm:mb-6">Izdvojeni dijelovi</h2>
              {failed ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-panel p-5">
                  <p role="status">Trenutno ne možemo učitati artikle.</p>
                  <Button variant="outline" onClick={() => { setLoading(true); setFailed(false); setRetry(n => n + 1); }}>
                    Pokušaj ponovo
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 min-[350px]:grid-cols-2 sm:gap-4 lg:grid-cols-4" aria-busy={loading}>
                  {loading
                    ? Array.from({ length: 4 }, (_, index) => <div key={index} className="aspect-[3/4] animate-pulse rounded-xl bg-panel" />)
                    : parts.slice(0, 4).map((part, index) => <ProductCard key={part.id} part={part} cardIndex={index} />)}
                </div>
              )}
            </section>
          )}

          {viewed.length > 0 && (
            <section className="mt-10 sm:mt-14">
              <h2 className="section-title mb-5">Nedavno pregledano</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {viewed.map((part) => (
                  <Link key={part.id} href={`/product/${part.id}`}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-panel p-3 hover:border-brand">
                    <span className="relative size-16 shrink-0 overflow-hidden rounded-md bg-white">
                      <PartImage src={part.thumbUrl} fallback={part.imageUrl} alt="" sizes="64px" />
                    </span>
                    <span className="min-w-0 text-sm font-semibold">
                      <span className="line-clamp-2 [overflow-wrap:anywhere]">{part.name}</span>
                      <span className="text-brand">{unitPrice(part).toFixed(2)} {part.currency || 'BAM'}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="mt-10 flex flex-col justify-between gap-5 rounded-xl border border-white/10 bg-panel p-6 sm:mt-14 sm:p-8 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Niste sigurni koji dio odgovara?</h2>
              <p className="mt-2 text-sm leading-relaxed text-neutral-300">Pošaljite nam fotografiju dijela ili oznaku motora da provjerimo kompatibilnost.</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <a href={`https://wa.me/${CONTACT_INFO.phoneClean}`} target="_blank" rel="noopener noreferrer" className="action action-primary flex-auto">
                <WhatsAppIcon className="size-6" /> WhatsApp
              </a>
              <Link href="/contact" className="action action-outline flex-auto">Kontakt</Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
