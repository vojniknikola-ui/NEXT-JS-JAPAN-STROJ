import type { Metadata } from 'next';
import CatalogView from '@/components/catalog/CatalogView';
import { catalogParts } from '@/lib/parts/store';
import { CATALOG_PAGE_SIZE } from '@/lib/parts/page';

type Props = { searchParams: Promise<{ q?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: 'Katalog rezervnih dijelova',
    description: 'Rezervni dijelovi za Kubota, Mitsubishi i Yanmar motore: klipovi, karike, ležajevi, dihtunzi i pumpe. Pretraga po kataloškom broju, cijene i zalihe.',
    alternates: { canonical: '/catalog' },
    ...(q && { robots: { index: false, follow: true } }),
  };
}

export default async function CatalogPage({ searchParams }: Props) {
  const { q } = await searchParams;
  // A search is loaded by the browser. The plain catalogue arrives with its first page of parts.
  const all = q ? null : await catalogParts();
  const items = all?.slice(0, CATALOG_PAGE_SIZE);
  const hasMore = Boolean(all && all.length > CATALOG_PAGE_SIZE);
  return <CatalogView key={q ? 'search' : 'all'} initial={items && { items, hasMore, nextCursor: hasMore ? String(items[items.length - 1].id) : null }} />;
}
