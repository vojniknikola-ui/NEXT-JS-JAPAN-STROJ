import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Katalog dijelova',
  description: 'Katalog rezervnih dijelova za bagere, utovarivače, viličare i motore.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
