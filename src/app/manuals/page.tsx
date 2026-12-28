'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Page } from '@/types';
import { CONTACT_INFO } from '@/lib/constants';
import { SearchIcon, WhatsAppIcon } from '@/lib/icons';
import { useCart } from '@/lib/hooks/useCart';

const manuals = [
  {
    id: 1,
    title: 'Servisni priručnik Caterpillar 320D',
    description: 'Kompletan priručnik za servis i održavanje bagera gusjeničara modela 320D.',
    category: 'servis',
    brand: 'Caterpillar',
    type: 'bager',
    language: 'Bosanski'
  },
  {
    id: 2,
    title: 'Katalog dijelova Komatsu PC200-8',
    description: 'Detaljan katalog rezervnih dijelova sa shemama za bager Komatsu PC200-8.',
    category: 'dijelovi',
    brand: 'Komatsu',
    type: 'bager',
    language: 'Bosanski'
  },
  {
    id: 3,
    title: 'Upute za rukovanje Volvo EC210',
    description: 'Službene upute za sigurno i efikasno rukovanje bagerom Volvo EC210.',
    category: 'upute',
    brand: 'Volvo',
    type: 'bager',
    language: 'Bosanski'
  },
  {
    id: 4,
    title: 'Shema hidraulike JCB 3CX',
    description: 'Dijagrami i sheme hidrauličnog sustava za kombinirani stroj JCB 3CX.',
    category: 'sheme',
    brand: 'JCB',
    type: 'kombinirani',
    language: 'Bosanski'
  },
  {
    id: 5,
    title: 'Priručnik za motor Cummins QSB6.7',
    description: 'Tehnički priručnik za popravak i održavanje Cummins QSB6.7 serije motora.',
    category: 'motor',
    brand: 'Cummins',
    type: 'motor',
    language: 'Engleski'
  },
  {
    id: 6,
    title: 'Sigurnosne upute za građevinske strojeve',
    description: 'Kompletne sigurnosne procedure i protokoli za rad sa građevinskim strojevima.',
    category: 'sigurnost',
    brand: 'Opći',
    type: 'sigurnost',
    language: 'Bosanski'
  }
];

const categories = [
  { id: 'all', name: 'Svi priručnici' },
  { id: 'servis', name: 'Servisni priručnici' },
  { id: 'dijelovi', name: 'Katalozi dijelova' },
  { id: 'upute', name: 'Upute za rukovanje' },
  { id: 'sheme', name: 'Tehničke sheme' },
  { id: 'motor', name: 'Motori' },
  { id: 'sigurnost', name: 'Sigurnost' }
];

const request = (title: string) =>
  `https://wa.me/${CONTACT_INFO.phoneClean}?text=${encodeURIComponent(`Pozdrav, treba mi: ${title}.`)}`;

export default function ManualsPage() {
  const [activePage, setActivePage] = useState<Page>('manuals');
  const { cartItemCount } = useCart();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const term = searchTerm.trim().toLowerCase();
  const visible = manuals.filter(manual =>
    (selectedCategory === 'all' || manual.category === selectedCategory) &&
    [manual.title, manual.description, manual.brand].some(text => text.toLowerCase().includes(term)));

  return (
    <div className="flex min-h-screen flex-col bg-shell text-neutral-100">
      <Header activePage={activePage} setActivePage={setActivePage} cartItemCount={cartItemCount} />
      <main className="wrap flex-1 pb-12 pt-6 sm:pb-16 sm:pt-10">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow mb-3">Dokumentacija</p>
            <h1 className="page-title">Priručnici</h1>
            <p className="mt-4 max-w-[52ch] text-sm leading-relaxed text-neutral-300 sm:text-base">
              Zatražite tehničku dokumentaciju, servisni priručnik ili upute za svoj građevinski stroj.
            </p>
          </div>
          <div role="search" className="flex min-h-[50px] items-center gap-3 rounded-lg border border-white/20 bg-panel px-4 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/25 lg:w-[42%]">
            <SearchIcon aria-hidden className="size-5 shrink-0 text-brand" />
            <input type="search" placeholder="Naziv, brend ili opis" aria-label="Pretraga priručnika"
              value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              className="min-w-0 flex-1 text-ellipsis bg-transparent py-3 text-base text-white outline-none placeholder:text-sm placeholder:text-neutral-400" />
          </div>
        </div>

        <div role="group" aria-label="Vrsta dokumentacije" className="scrollbar-hide -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {categories.map(({ id, name }) => (
            <button key={id} type="button" aria-pressed={selectedCategory === id} onClick={() => setSelectedCategory(id)}
              className="action action-outline shrink-0 px-4 aria-pressed:border-brand aria-pressed:bg-brand/15 aria-pressed:text-orange-300">
              {name}
            </button>
          ))}
        </div>

        <p role="status" className="mb-4 mt-6 text-sm text-neutral-300">
          {visible.length ? `Prikazano ${visible.length}` : 'Nema pronađenih priručnika. Pošaljite nam model stroja i provjerit ćemo.'}
        </p>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map(manual => (
            <article key={manual.id} className="flex flex-col rounded-xl border border-white/10 bg-panel p-5 sm:p-6">
              <p className="flex justify-between gap-3 text-xs">
                <span className="font-bold uppercase tracking-wide text-brand">{manual.brand}</span>
                <span className="text-neutral-400">{manual.language}</span>
              </p>
              <h2 className="mt-2 text-lg font-bold leading-snug text-white">{manual.title}</h2>
              <p className="mb-5 mt-2 text-sm leading-relaxed text-neutral-300">{manual.description}</p>
              <a href={request(manual.title)} target="_blank" rel="noopener noreferrer" aria-label={`Zatraži: ${manual.title}`}
                className="action action-outline mt-auto w-full">
                <WhatsAppIcon aria-hidden className="size-[18px] text-brand" /> Zatraži priručnik
              </a>
            </article>
          ))}
        </div>

        <section className="mt-10 flex flex-col justify-between gap-5 rounded-xl border border-white/10 bg-panel p-5 sm:mt-14 sm:p-8 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Trebate drugu dokumentaciju?</h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-300">Pošaljite nam marku, model i serijski broj stroja.</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <a href={request('dokumentacija za stroj')} target="_blank" rel="noopener noreferrer" className="action action-primary flex-auto">
              <WhatsAppIcon aria-hidden className="size-[18px]" /> WhatsApp
            </a>
            <Link href="/contact" className="action action-outline flex-auto">Kontakt</Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
