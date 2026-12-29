import type { Metadata } from 'next';
import Link from 'next/link';
import PageShell from '@/components/PageShell';
import JsonLd from '@/components/JsonLd';
import RequestButton from '@/components/shop/RequestButton';
import { brandGroups } from '@/lib/parts/store';
import { otherMakes, suppliedEngines } from '@/lib/parts/engines';
import { countParts } from '@/lib/parts/words';
import { breadcrumbs } from '@/lib/site';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Dijelovi motora po marki i modelu',
  description: 'Rezervni dijelovi za Kubota, Mitsubishi, Yanmar, Caterpillar, Komatsu, Cummins, Isuzu, Liebherr i druge industrijske motore. Odaberite marku i oznaku motora.',
  alternates: { canonical: '/dijelovi' },
};

export default async function PartsIndex() {
  const brands = await brandGroups() ?? [];
  return (
    <PageShell page="catalog">
      <JsonLd data={[breadcrumbs([['Rezervni dijelovi', '/dijelovi']])]} />
      <p className="eyebrow mb-3">Katalog</p>
      <h1 className="page-title">Dijelovi po marki i motoru</h1>
      <p className="mt-4 max-w-[70ch] text-sm leading-relaxed text-neutral-300 sm:text-base">
        Odaberite oznaku motora i pogledajte dijelove s cijenom i zalihom. Prije narudžbe uporedite kataloški broj sa starim dijelom.
      </p>
      {brands.length === 0 && <Link href="/catalog" className="action action-primary mt-6">Otvorite katalog</Link>}
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        {brands.map(brand => (
          <section key={brand.slug} className="rounded-xl border border-white/10 bg-panel p-5 sm:p-6">
            <h2 className="section-title"><Link href={`/dijelovi/${brand.slug}`} className="hover:text-brand">{brand.name}</Link></h2>
            <p className="mb-4 mt-2 text-sm text-neutral-400">{countParts(brand.parts.length)} u katalogu</p>
            <ul className="flex flex-wrap gap-2">
              {brand.models.map(model => (
                <li key={model.slug}>
                  <Link href={`/dijelovi/${brand.slug}/${model.slug}`} className="action action-outline min-h-10 px-3 py-1.5 text-[13px]">
                    {model.name} <span className="text-neutral-400">{model.parts.length}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="mt-10 rounded-xl border border-white/10 bg-panel p-5 sm:mt-14 sm:p-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div>
            <h2 className="section-title">Dijelovi po upitu</h2>
            <p className="mt-3 max-w-[70ch] text-sm leading-relaxed text-neutral-300">
              Nabavljamo i dijelove za motore koji nisu u katalogu. Pošaljite oznaku motora i kataloški broj ili fotografiju dijela.
            </p>
          </div>
          <RequestButton primary className="shrink-0" />
        </div>
        <dl className="mt-6 divide-y divide-white/10 border-t border-white/10 text-sm">
          {suppliedEngines.map(([brand, engines]) => (
            <div key={brand} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
              <dt className="font-bold text-white">{brand}</dt>
              <dd className="leading-relaxed text-neutral-300">{engines}</dd>
            </div>
          ))}
        </dl>
        <p className="border-t border-white/10 pt-4 text-sm text-neutral-300">Radimo i s markama {otherMakes}.</p>
      </section>
    </PageShell>
  );
}
