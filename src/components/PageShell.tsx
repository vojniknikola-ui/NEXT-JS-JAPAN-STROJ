'use client';

import { useState, type ReactNode } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useCart } from '@/lib/hooks/useCart';
import type { Page } from '@/types';

// Header and footer around content that is rendered on the server.
export default function PageShell({ page, children }: { page: Page; children: ReactNode }) {
  const [activePage, setActivePage] = useState<Page>(page);
  const { cartItemCount } = useCart();
  return (
    <div className="flex min-h-screen flex-col bg-shell text-neutral-100">
      <Header activePage={activePage} setActivePage={setActivePage} cartItemCount={cartItemCount} />
      <main className="wrap flex-1 pb-12 pt-6 sm:py-10">{children}</main>
      <Footer />
    </div>
  );
}
