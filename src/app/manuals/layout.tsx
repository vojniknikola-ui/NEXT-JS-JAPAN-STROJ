import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Priručnici',
  description: 'Zatražite servisni priručnik, katalog dijelova ili tehničku shemu za svoj stroj.',
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
