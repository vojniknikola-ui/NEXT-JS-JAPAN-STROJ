'use client';

import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Page } from '@/types';
import { useCart } from '@/lib/hooks/useCart';
import { CONTACT_INFO } from '@/lib/constants';
import { FacebookIcon, ViberIcon, WhatsAppIcon } from '@/lib/icons';

const orderMessage = encodeURIComponent('Pozdrav, želim naručiti dio preko JapanStroj stranice.');

const contactLinks = [
  {
    label: 'Mobitel',
    value: CONTACT_INFO.phone,
    href: `tel:${CONTACT_INFO.phoneInternational}`,
  },
  {
    label: 'Telefon',
    value: CONTACT_INFO.secondaryPhone,
    href: `tel:${CONTACT_INFO.secondaryPhoneInternational}`,
  },
  {
    label: 'Email',
    value: CONTACT_INFO.displayEmail,
    href: `mailto:${CONTACT_INFO.email}`,
  },
  {
    label: 'Lokacija',
    value: CONTACT_INFO.address,
    href: CONTACT_INFO.mapsUrl,
    external: true,
  },
];

export default function ContactPage() {
  const [activePage, setActivePage] = React.useState<Page>('contact');
  const { cartItemCount } = useCart();

  return (
    <div className="bg-shell text-neutral-100 min-h-screen flex flex-col">
      <Header activePage={activePage} setActivePage={setActivePage} cartItemCount={cartItemCount} />

      <main className="wrap flex-grow py-8 sm:py-12">
        <section>
          <p className="eyebrow mb-3">JapanStroj</p>
          <h1 className="page-title">Kontakt i narudžbe</h1>
        </section>
        <section className="mt-6 sm:mt-9">
          <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="min-w-0 rounded-xl border border-white/10 bg-panel p-5 sm:p-6">
              <h2 className="section-title sm:text-2xl">Kontakt podaci</h2>
              <div className="mt-5 divide-y divide-white/10">
                {contactLinks.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    target={item.external ? '_blank' : undefined}
                    rel={item.external ? 'noopener noreferrer' : undefined}
                    className="group block py-3 transition-colors hover:text-brand"
                  >
                    <span className="block text-xs font-semibold uppercase tracking-[.16em] text-neutral-400">
                      {item.label}
                    </span>
                    <span className="mt-1 block font-semibold text-white group-hover:text-brand [overflow-wrap:anywhere] sm:text-lg">
                      {item.value}
                    </span>
                  </a>
                ))}
                <p className="py-3">
                  <span className="block text-xs font-semibold uppercase tracking-[.16em] text-neutral-400">Radno vrijeme</span>
                  <span className="mt-1 block font-semibold text-white sm:text-lg">{CONTACT_INFO.hours}</span>
                </p>
              </div>
            </div>

            <div className="min-w-0 rounded-xl border border-white/10 bg-panel p-5 sm:p-6">
              <h2 className="section-title sm:text-2xl">Naručivanje</h2>
              <p className="mt-3 text-sm leading-6 text-neutral-300">
                Pošaljite naziv dijela, kataloški broj ili fotografiju.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <a
                  href={`https://wa.me/${CONTACT_INFO.phoneClean}?text=${orderMessage}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="action action-primary"
                >
                  <WhatsAppIcon className="size-6" />
                  WhatsApp
                </a>
                <a
                  href={`viber://chat?number=%2B${CONTACT_INFO.phoneClean}&text=${orderMessage}`}
                  className="action action-outline"
                >
                  <ViberIcon className="size-6" />
                  Viber
                </a>
              </div>

              <div className="mt-4 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-3">
                <a
                  href={CONTACT_INFO.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="action action-outline px-2"
                >
                  Google Maps
                </a>
                <a
                  href={CONTACT_INFO.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="action action-outline px-2"
                >
                  <FacebookIcon className="h-4 w-4" />
                  Facebook
                </a>
                <a
                  href={CONTACT_INFO.olxUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="action action-outline px-2"
                >
                  OLX
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
