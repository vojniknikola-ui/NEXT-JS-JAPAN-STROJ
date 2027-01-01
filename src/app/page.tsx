import type { Metadata } from 'next';
import HomeView from '@/components/HomeView';
import JsonLd from '@/components/JsonLd';
import { brandGroups, catalogParts } from '@/lib/parts/store';
import { business, siteUrl } from '@/lib/site';

export const revalidate = 300;
export const metadata: Metadata = {
  description: 'Rezervni dijelovi za Kubota, Mitsubishi i Yanmar motore i građevinske strojeve. Tražite po nazivu, modelu ili kataloškom broju. JapanStroj, Vareš.',
  alternates: { canonical: '/' },
};

export default async function Home() {
  const [parts, brands] = await Promise.all([catalogParts(), brandGroups()]);
  return (
    <>
      <JsonLd data={[business, { '@type': 'WebSite', '@id': `${siteUrl}/#sajt`, name: 'JapanStroj', alternateName: 'Japan Stroj', url: siteUrl, inLanguage: 'bs', publisher: { '@id': business['@id'] } }]} />
      <HomeView initialParts={parts?.slice(0, 4)} initialBrands={brands?.map(brand => brand.name)} />
    </>
  );
}
