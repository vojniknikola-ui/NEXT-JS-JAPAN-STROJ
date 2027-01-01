import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/JsonLd';
import PartsListing from '@/components/catalog/PartsListing';
import { manualFor } from '@/lib/manuals/engines';
import { brandGroups } from '@/lib/parts/store';
import { countParts, kindsOf } from '@/lib/parts/words';
import { breadcrumbs } from '@/lib/site';

type Props = { params: Promise<{ marka: string; motor: string }> };
export const revalidate = 300;
export const generateStaticParams = () => [];

async function load({ params }: Props) {
  const { marka, motor } = await params;
  const brand = (await brandGroups())?.find(group => group.slug === marka);
  const model = brand?.models.find(group => group.slug === motor);
  if (!brand || !model) notFound();
  return { brand, model, name: `${brand.name} ${model.name}` };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { brand, model, name } = await load(props);
  return {
    title: `Dijelovi za ${name}`,
    description: `Rezervni dijelovi za motor ${name}: ${kindsOf(model.parts, 4)}. Cijene, zalihe i kataloški brojevi.`,
    alternates: { canonical: `/dijelovi/${brand.slug}/${model.slug}` },
    // A page with one part says nothing the part's own page does not.
    ...(model.parts.length < 2 && { robots: { index: false, follow: true } }),
  };
}

export default async function EnginePage(props: Props) {
  const { brand, model, name } = await load(props);
  const base = `/dijelovi/${brand.slug}`;
  const manual = manualFor(brand.slug, model.slug);
  return (
    <>
      <JsonLd data={[breadcrumbs([['Rezervni dijelovi', '/dijelovi'], [brand.name, base], [model.name, `${base}/${model.slug}`]])]} />
      <PartsListing title={`Dijelovi za ${name}`} manual={manual && [`Priručnik za ${name}`, `/manuals/${manual.slug}`]} parts={model.parts} request={`Dio za ${name}`}
        intro={`${countParts(model.parts.length)} za motor ${name}: ${kindsOf(model.parts)}. Prije narudžbe uporedite kataloški broj sa starim dijelom.`}
        trail={[['Početna', '/'], ['Dijelovi', '/dijelovi'], [brand.name, base]]}
        links={{ label: `Drugi ${brand.name} motori`, items: brand.models.filter(item => item !== model).slice(0, 12).map(item => [item.name, `${base}/${item.slug}`]) }} />
    </>
  );
}
