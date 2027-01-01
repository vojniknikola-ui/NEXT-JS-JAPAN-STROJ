import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/JsonLd';
import PartsListing from '@/components/catalog/PartsListing';
import { brandGroups } from '@/lib/parts/store';
import { countParts, kindsOf } from '@/lib/parts/words';
import { breadcrumbs } from '@/lib/site';

type Props = { params: Promise<{ marka: string }> };
export const revalidate = 300;
export const generateStaticParams = () => [];

async function load({ params }: Props) {
  const { marka } = await params;
  const brand = (await brandGroups())?.find(group => group.slug === marka);
  if (!brand) notFound();
  return brand;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const brand = await load(props);
  return {
    title: `Rezervni dijelovi ${brand.name}`,
    description: `Dijelovi za ${brand.name} motore ${brand.models.slice(0, 5).map(model => model.name).join(', ')}: ${kindsOf(brand.parts, 3)}. Cijene, zalihe i kataloški brojevi.`,
    alternates: { canonical: `/dijelovi/${brand.slug}` },
  };
}

export default async function BrandPage(props: Props) {
  const brand = await load(props);
  const path = `/dijelovi/${brand.slug}`;
  return (
    <>
      <JsonLd data={[breadcrumbs([['Rezervni dijelovi', '/dijelovi'], [brand.name, path]])]} />
      <PartsListing title={`Rezervni dijelovi ${brand.name}`} parts={brand.parts} request={`Dio za ${brand.name}`}
        intro={`U katalogu je ${countParts(brand.parts.length)} za ${brand.name}. Najčešće: ${kindsOf(brand.parts)}. Odaberite oznaku motora ili pregledajte sve dijelove.`}
        trail={[['Početna', '/'], ['Dijelovi', '/dijelovi']]}
        links={{ label: 'Oznaka motora', items: brand.models.map(model => [`${model.name} (${model.parts.length})`, `${path}/${model.slug}`]) }} />
    </>
  );
}
