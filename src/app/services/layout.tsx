import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Servis i obrada motora',
  description: 'Strojna obrada, remont motora, hidraulika, elektrika i dijagnostika građevinskih strojeva.',
  alternates: { canonical: '/services' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
