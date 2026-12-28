import type { Metadata } from 'next';
import NotFoundView from '@/components/NotFoundView';

export const metadata: Metadata = { title: 'Stranica nije pronađena' };

export default function NotFound() {
  return <NotFoundView />;
}
