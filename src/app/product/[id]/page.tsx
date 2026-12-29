import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProductView from '@/components/product/ProductView';
import JsonLd from '@/components/JsonLd';
import { manualFor } from '@/lib/manuals/engines';
import { partById } from '@/lib/parts/store';
import { fullName, slug } from '@/lib/parts/naming';
import { available, orderable, unitPrice } from '@/lib/pricing';
import { absolute, breadcrumbs, business } from '@/lib/site';

type Props = { params: Promise<{ id: string }> };

// Built on the first visit, then refreshed every five minutes and after each change in the admin.
// The browser still asks for the current price and stock.
export const revalidate = 300;
export const generateStaticParams = () => [];

async function load({ params }: Props) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();
  const part = await partById(Number(id));
  if (part === null) notFound();
  return { id: Number(id), part };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { id, part } = await load(props);
  if (!part) return { title: 'Detalji dijela' };
  const title = fullName(part);
  const price = unitPrice(part);
  const description = [
    `${part.title.trim()}${part.catalogNumber ? `, kataloški broj ${part.catalogNumber}` : ''}.`,
    price && orderable(part) ? `Cijena ${price.toFixed(2)} ${part.currency} s PDV-om.` : 'Cijena na upit.',
    available(part) ? 'Na stanju.' : 'Trenutno nije na stanju, zatražite ponudu.',
    'Provjera kompatibilnosti i narudžba putem WhatsAppa, Vibera ili telefona.',
  ].join(' ');
  const image = part.imageUrl || part.thumbUrl;
  return {
    title, description, alternates: { canonical: `/product/${id}` },
    openGraph: { type: 'website', siteName: 'JapanStroj', locale: 'bs_BA', title, description, url: `/product/${id}`, ...(image && { images: [{ url: image, alt: title }] }) },
  };
}

export default async function ProductPage(props: Props) {
  const { id, part } = await load(props);
  if (!part) return <ProductView key={id} id={id} />;
  const path = `/product/${id}`;
  const price = unitPrice(part);
  const manual = manualFor(slug(part.brand), slug(part.model));
  const images = [part.imageUrl, ...part.images.map(image => image.url)].filter((url): url is string => Boolean(url));
  return (
    <>
      <JsonLd data={[
        {
          '@type': 'Product', name: fullName(part), url: absolute(path), sku: part.sku,
          ...(part.catalogNumber && { mpn: part.catalogNumber }),
          ...(part.brand && { brand: { '@type': 'Brand', name: part.brand } }),
          ...(images.length && { image: images }),
          ...(price > 0 && orderable(part) && { offers: {
            '@type': 'Offer', url: absolute(path), price: price.toFixed(2), priceCurrency: part.currency,
            availability: `https://schema.org/${available(part) ? 'InStock' : 'OutOfStock'}`, seller: { '@id': business['@id'] },
          } }),
        },
        business,
        breadcrumbs([['Rezervni dijelovi', '/dijelovi'],
          ...(part.brand ? [[part.brand, `/dijelovi/${slug(part.brand)}`] as [string, string]] : []), [part.title, path]]),
      ]} />
      <ProductView key={id} id={id} initial={part} manual={manual && [`Priručnik za ${manual.brand} ${manual.model}`, `/manuals/${manual.slug}`]} />
    </>
  );
}
