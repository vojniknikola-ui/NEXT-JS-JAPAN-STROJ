import type { Metadata } from 'next';
import Link from 'next/link';
import PageShell from '@/components/PageShell';
import JsonLd from '@/components/JsonLd';
import ManualRequests from '@/components/ManualRequests';
import { ArrowRightIcon } from '@/lib/icons';
import { engineManuals } from '@/lib/manuals/engines';
import { brandGroups } from '@/lib/parts/store';
import { countParts } from '@/lib/parts/words';
import { breadcrumbs } from '@/lib/site';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Priručnici za motore Kubota i Mitsubishi',
  description: 'Praktični priručnici na našem jeziku: tehnički podaci, održavanje, mjere, momenti pritezanja i kvarovi za Kubota V2203, V1505, D1105, D722 i Mitsubishi S4S, S4L2.',
  alternates: { canonical: '/manuals' },
};

export default async function ManualsPage() {
  const brands = await brandGroups();
  return (
    <PageShell page="manuals">
      <JsonLd data={[breadcrumbs([['Priručnici', '/manuals']])]} />
      <p className="eyebrow mb-3">Dokumentacija</p>
      <h1 className="page-title">Priručnici za motore</h1>
      <p className="mt-4 max-w-[65ch] text-sm leading-relaxed text-neutral-300 sm:text-base">
        Podaci, održavanje, mjere i popravke za motore za koje držimo najviše dijelova. Uz svaki posao vidite i dijelove koji vam trebaju, s cijenom i zalihom.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {engineManuals.map(manual => {
          const count = brands?.find(brand => brand.name === manual.brand)?.models.find(model => model.slug === manual.modelSlug)?.parts.length;
          return (
            <li key={manual.slug} className="relative flex flex-col rounded-xl border border-white/10 bg-panel p-5 transition-colors hover:border-brand/60 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wide text-brand">{manual.brand}</p>
              <h2 className="mt-1 font-display text-4xl font-bold text-white">
                <Link href={`/manuals/${manual.slug}`} className="after:absolute after:inset-0">{manual.model}</Link>
              </h2>
              <p className="mb-5 mt-2 text-sm leading-relaxed text-neutral-300">{manual.lead}</p>
              <p className="mt-auto flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm font-bold">
                <span className="text-neutral-300">{count ? `${countParts(count)} u ponudi` : 'Dijelovi u ponudi'}</span>
                <span className="inline-flex items-center gap-2 text-brand">Otvori <ArrowRightIcon aria-hidden className="size-4" /></span>
              </p>
            </li>
          );
        })}
      </ul>
      <ManualRequests />
    </PageShell>
  );
}
