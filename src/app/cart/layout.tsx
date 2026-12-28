import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Košarica',
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
