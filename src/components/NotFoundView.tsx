'use client';

import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SearchForm from '@/components/catalog/SearchForm';
import { useCart } from '@/lib/hooks/useCart';

export default function NotFoundView({ title = 'Ova stranica ne postoji' }: { title?: string }) {
  const { cartItemCount } = useCart();
  return (
    <div className="flex min-h-screen flex-col bg-shell text-white">
      <Header activePage="notFound" setActivePage={() => {}} cartItemCount={cartItemCount} />
      <main className="wrap flex flex-1 flex-col justify-center py-14 sm:py-20">
        <p className="eyebrow mb-3">Greška 404</p>
        <h1 className="page-title">{title}</h1>
        <p className="mt-4 max-w-[46ch] text-neutral-300">Link je možda zastario ili je dio uklonjen iz ponude. Potražite ga po nazivu, modelu ili kataloškom broju.</p>
        <SearchForm />
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/catalog" className="action action-outline">Cijeli katalog</Link>
          <Link href="/contact" className="action action-outline">Kontakt</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
