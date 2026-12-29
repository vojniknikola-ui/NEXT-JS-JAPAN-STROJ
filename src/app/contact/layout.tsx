import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';
import { business } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Kontakt i narudžbe',
  description: 'Naručite dio telefonom, putem WhatsAppa ili Vibera. JapanStroj, Zvijezda 32, Vareš.',
  alternates: { canonical: '/contact' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <><JsonLd data={[business]} />{children}</>;
}
