import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';
import { breadcrumbs, business } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Remont i strojna obrada motora, Vareš',
  description: 'Remont industrijskih motora, strojna obrada blokova, glava i radilica, servis hidraulike i elektrike i dijagnostika građevinskih strojeva. Radionica u Varešu.',
  alternates: { canonical: '/services' },
};

const services = ['Remont motora', 'Strojna obrada dijelova motora', 'Servis hidraulike', 'Popravka električnih sistema', 'Preventivno održavanje strojeva', 'Dijagnostika strojeva'];

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>
    <JsonLd data={[business, breadcrumbs([['Servis i obrada motora', '/services']]),
      ...services.map(name => ({ '@type': 'Service', name, serviceType: name, provider: { '@id': business['@id'] } }))]} />
    {children}
  </>;
}
