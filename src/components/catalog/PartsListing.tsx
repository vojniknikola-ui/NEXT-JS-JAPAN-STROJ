import Link from 'next/link';
import PageShell from '@/components/PageShell';
import ProductCard from '@/components/catalog/ProductCard';
import RequestButton from '@/components/shop/RequestButton';
import type { CatalogPart } from '@/lib/parts/store';

type Crumb = [name: string, href: string];

export default function PartsListing({ title, intro, trail, links, parts, request, manual }: {
  title: string; intro: string; trail: Crumb[]; links?: { label: string; items: Crumb[] }; parts: CatalogPart[]; request: string; manual?: Crumb;
}) {
  return (
    <PageShell page="catalog">
      <nav aria-label="Putanja" className="mb-4 flex flex-wrap items-center gap-x-2 text-sm text-neutral-400">
        {trail.map(([name, href]) => (
          <span key={href} className="flex items-center gap-2">
            <Link href={href} className="inline-flex min-h-10 items-center underline-offset-4 hover:text-brand hover:underline">{name}</Link>
            <span aria-hidden>/</span>
          </span>
        ))}
      </nav>
      <h1 className="page-title">{title}</h1>
      <p className="mt-4 max-w-[70ch] text-sm leading-relaxed text-neutral-300 sm:text-base">{intro}</p>
      {manual && <Link href={manual[1]} className="action action-outline mt-5">{manual[0]}</Link>}
      {links && links.items.length > 0 && (
        <nav aria-label={links.label} className="mt-6">
          <h2 className="mb-3 text-sm font-bold text-white">{links.label}</h2>
          <ul className="flex flex-wrap gap-2">
            {links.items.map(([name, href]) => (
              <li key={href}><Link href={href} className="action action-outline min-h-10 px-3 py-1.5 text-[13px]">{name}</Link></li>
            ))}
          </ul>
        </nav>
      )}
      <div className="mt-8 grid grid-cols-1 gap-2.5 min-[350px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {parts.map((part, index) => <ProductCard key={part.id} part={part} cardIndex={index} />)}
      </div>
      <section className="mt-10 flex flex-col justify-between gap-5 rounded-xl border border-white/10 bg-panel p-5 sm:p-8 lg:flex-row lg:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Niste našli dio?</h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-300">Pošaljite kataloški broj ili naziv dijela i provjerit ćemo nabavku.</p>
        </div>
        <RequestButton primary description={request} className="shrink-0" />
      </section>
    </PageShell>
  );
}
