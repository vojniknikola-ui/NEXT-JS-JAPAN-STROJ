'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Page } from '@/types';
import { CONTACT_INFO } from '@/lib/constants';
import { CheckIcon, PhoneIcon, WhatsAppIcon } from '@/lib/icons';
import { useCart } from '@/lib/hooks/useCart';

const services = [
  {
    title: 'Strojna obrada',
    description: 'Strojna obrada dijelova motora, radilica, blokova i glava. Kompletan servis glava motora, blokova motora, radilica i klipnjača na strojevima za obradu dijelova.',
    features: ['Precizna obrada dijelova', 'Moderni CNC strojevi', 'Kvalitetni materijali', 'Brza isporuka'],
  },
  {
    title: 'Remont motora',
    description: 'Remont (obnova) industrijskih motora koji uključuje ugradnju visoko kvalitetnih zamjenskih ili original dijelova. Bavimo se svim poslovima vezanim uz strojnu obradu dijelova motora.',
    features: ['Kompletna obnova motora', 'Originalni dijelovi', 'Dugogodišnje iskustvo', 'Garancija na rad'],
  },
  {
    title: 'Servis hidraulike',
    description: 'Popravka i održavanje hidrauličnih sistema i komponenti. Dijagnostika curenja, zamjena pumpi, ventila i hidrauličnih cilindara.',
    features: ['Dijagnostika curenja', 'Zamjena pumpi', 'Popravka ventila', 'Testiranje sistema'],
  },
  {
    title: 'Električni sistemi',
    description: 'Dijagnostika i popravka električnih sistema strojeva. Popravka alternatora, startera, senzora i elektroničkih komponenti.',
    features: ['Popravka alternatora', 'Servis startera', 'Zamjena senzora', 'Dijagnostika elektronike'],
  },
  {
    title: 'Preventivno održavanje',
    description: 'Redovno servisiranje i održavanje strojeva po preporukama proizvođača. Zamjena filtera, ulja, remena i drugih potrošnih dijelova.',
    features: ['Zamjena filtera', 'Servisiranje motora', 'Kontrola remena', 'Zamjena ulja'],
  },
  {
    title: 'Dijagnostika',
    description: 'Profesionalna dijagnostika problema sa modernom opremom. Identifikacija grešaka i preporuke za popravku.',
    features: ['Skeniranje grešaka', 'Mjerenje performansi', 'Analiza podataka', 'Izvještaji o stanju'],
  },
];

const whatsapp = (text: string) => `https://wa.me/${CONTACT_INFO.phoneClean}?text=${encodeURIComponent(text)}`;

export default function ServicesPage() {
  const [activePage, setActivePage] = React.useState<Page>('services');
  const { cartItemCount } = useCart();

  return (
    <div className="flex min-h-screen flex-col bg-shell text-neutral-100">
      <Header activePage={activePage} setActivePage={setActivePage} cartItemCount={cartItemCount} />
      <main className="flex-1">
        <section className="relative isolate overflow-hidden border-b border-white/10 bg-[#0d0f11]">
          <Image src="/bager.webp" alt="" fill priority sizes="100vw" className="-z-10 object-cover object-[68%_center] opacity-70 max-sm:opacity-35" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0d0f11] via-[#0d0f11cc] to-transparent" />
          <div className="wrap py-10 sm:py-16">
            <p className="eyebrow mb-3">Profesionalne usluge</p>
            <h1 className="page-title max-w-[14ch]">Stručnost i preciznost u <span className="text-brand">svakom detalju</span></h1>
            <p className="mt-4 max-w-[52ch] text-sm leading-relaxed text-neutral-200 sm:text-base">
              Više od 20 godina iskustva u popravci i održavanju građevinskih strojeva.
              Koristimo najmoderniju opremu i originalne dijelove za maksimalnu pouzdanost vaših strojeva.
            </p>
          </div>
        </section>

        <div className="wrap pb-12 pt-8 sm:pb-16 sm:pt-12">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {services.map(({ title, description, features }) => (
              <article key={title} className="flex flex-col rounded-xl border border-white/10 bg-panel p-5 sm:p-6">
                <h2 className="font-display text-2xl font-bold uppercase leading-none text-white sm:text-[1.75rem]">{title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-neutral-300">{description}</p>
                <ul className="mb-6 mt-5 grid gap-2 border-t border-white/10 pt-5 text-sm text-neutral-200 min-[400px]:grid-cols-2">
                  {features.map(feature => (
                    <li key={feature} className="flex items-start gap-2">
                      <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" /> {feature}
                    </li>
                  ))}
                </ul>
                <a href={whatsapp(`Pozdrav, zanima me ponuda za uslugu: ${title}.`)} target="_blank" rel="noopener noreferrer"
                  aria-label={`Zatraži ponudu: ${title}`} className="action action-outline mt-auto w-full">
                  <WhatsAppIcon aria-hidden className="size-[18px] text-brand" /> Zatraži ponudu
                </a>
              </article>
            ))}
          </div>

          <section className="mt-10 flex flex-col justify-between gap-5 rounded-xl border border-white/10 bg-panel p-5 sm:mt-14 sm:p-8 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Spremni za servis vašeg stroja?</h2>
              <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-neutral-300">Kontaktirajte nas za procjenu i termin servisiranja. Radionica: {CONTACT_INFO.address}.</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <a href={`tel:${CONTACT_INFO.phoneInternational}`} className="action action-primary flex-auto">
                <PhoneIcon aria-hidden className="size-[18px]" /> Pozovite odmah
              </a>
              <Link href="/contact" className="action action-outline flex-auto">Kontakt</Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
