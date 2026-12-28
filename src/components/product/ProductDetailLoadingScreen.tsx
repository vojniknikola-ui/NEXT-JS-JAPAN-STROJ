import { Wordmark } from '@/components/Header';

const bone = 'animate-pulse rounded-md bg-white/10';

// Same grid as the product page, so nothing jumps when the part arrives.
export default function ProductDetailLoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col bg-shell text-neutral-100" aria-busy="true">
      <div className="border-b border-white/10 bg-[#101214]">
        <div className="wrap flex h-16 items-center lg:h-[76px]"><Wordmark /></div>
      </div>
      <main className="wrap flex-1 pb-12 pt-5 sm:pt-8">
        <h1 className="sr-only" role="status">Učitavanje detalja proizvoda</h1>
        <div className={`${bone} mb-5 h-11 w-40`} />
        <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 lg:gap-12">
          <div className="aspect-[4/3] animate-pulse rounded-xl bg-panel" />
          <div className="space-y-5 lg:pt-2">
            <div className={`${bone} h-3.5 w-32`} />
            <div className={`${bone} h-9 w-4/5`} />
            <div className={`${bone} h-6 w-44`} />
            <div className="h-60 animate-pulse rounded-xl border border-white/10 bg-panel" />
          </div>
        </div>
      </main>
    </div>
  );
}
