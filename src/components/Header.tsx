import { Fragment } from 'react';
import { SalesButton } from '@/components/sales/Storefront';
import StockWatch from '@/components/shop/StockWatch';
import Link from 'next/link';
import type { Page } from '@/types';
import { HomeIcon, CatalogIcon, CartIcon, ContactIcon, PhoneIcon } from '@/lib/icons';
import { CONTACT_INFO } from '@/lib/constants';

interface HeaderProps {
  activePage: Page;
  setActivePage: (page: Page) => void;
  cartItemCount: number;
}

const links = [
  { id: 'home', label: 'Početna', href: '/', icon: HomeIcon },
  { id: 'catalog', label: 'Rezervni dijelovi', href: '/catalog', icon: CatalogIcon },
  { id: 'contact', label: 'Kontakt', href: '/contact', icon: ContactIcon },
] as const;

const mobileLinks = [...links, { id: 'cart', label: 'Košarica', href: '/cart', icon: CartIcon }] as const;

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2 text-[1.4rem] font-black italic leading-none tracking-[-.055em] text-white sm:gap-2.5 sm:text-[1.7rem]">
      <svg aria-hidden="true" className="h-9 w-9 text-brand sm:h-10 sm:w-10" viewBox="0 0 40 42" fill="currentColor">
        <path fillRule="evenodd" d="M20 0 39 10.5v21L20 42 1 31.5v-21L20 0ZM14 11l-1.4 5h9L19 25h-5l1-4H9.5L7.8 27l3.8 3H21l3.5-3L29 11Z" />
      </svg>
      <span>Japan<span className="text-brand">Stroj</span></span>
    </span>
  );
}

export default function Header({ activePage, setActivePage, cartItemCount }: HeaderProps) {
  const current = activePage === 'productDetail' ? 'catalog' : activePage;
  return (
    <>
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#101214] text-white">
        <div className="wrap flex h-16 items-center justify-between gap-2 lg:h-[76px]">
          <Link href="/" onClick={() => setActivePage('home')} data-testid="brand-logo" className="flex">
            <Wordmark />
          </Link>
          <nav aria-label="Glavna navigacija" className="hidden h-full gap-8 lg:flex xl:gap-11">
            {links.map(({ id, label, href }) => (
              <Link key={id} href={href} data-testid={`nav-${id}`}
                aria-current={current === id ? 'page' : undefined}
                className="relative flex items-center text-sm font-semibold text-neutral-200 transition-colors hover:text-brand aria-[current=page]:text-brand aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-[3px] aria-[current=page]:after:bg-brand">
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-6">
            <a href={`tel:${CONTACT_INFO.phoneInternational}`}
              aria-label={`Pozovite ${CONTACT_INFO.phone}`}
              className="flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold transition-colors hover:text-brand max-lg:border max-lg:border-white/15 max-lg:px-3">
              <PhoneIcon aria-hidden className="size-[18px] text-brand" />
              <span className="hidden min-[380px]:inline">{CONTACT_INFO.phone}</span>
              <span className="min-[380px]:hidden">Poziv</span>
            </a>
            <Link href="/cart" data-testid="nav-cart" aria-current={current === 'cart' ? 'page' : undefined}
              className="action action-primary hidden lg:inline-flex">
              <CartIcon aria-hidden className="size-5" /> Košarica
              <span className="ml-1 min-w-5 rounded-md bg-black/85 px-1 text-center text-xs leading-5 tabular-nums text-white">{cartItemCount}</span>
            </Link>
            <span data-testid="cart-count" className="sr-only">{cartItemCount}</span>
          </div>
        </div>
      </header>
      <StockWatch />
      <nav aria-label="Mobilna navigacija" className="safe-nav-padding fixed inset-x-0 bottom-0 z-[55] grid grid-cols-5 border-t border-white/15 bg-[#121416] px-1 text-white shadow-[0_-6px_24px_#0003] lg:hidden">
        {mobileLinks.map(({ id, label, href, icon: Icon }) => (
          <Fragment key={id}>
            {id === 'contact' && <SalesButton mobile />}
            <Link href={href} data-testid={`nav-${id}-mobile`}
              aria-current={current === id ? 'page' : undefined}
              className="relative flex min-h-[58px] flex-col items-center justify-center gap-1 border-t-2 border-transparent pt-1 text-[11px] font-semibold text-neutral-300 active:bg-white/5 aria-[current=page]:border-brand aria-[current=page]:text-brand">
              <Icon className="size-[21px]" aria-hidden />
              {id === 'catalog' ? 'Dijelovi' : label}
              {id === 'cart' && cartItemCount > 0 && (
                <span className="absolute left-[56%] top-0 min-w-5 rounded-full border-2 border-[#121416] bg-brand px-1 text-center text-[10px] font-bold text-black">
                  {cartItemCount > 99 ? '99+' : cartItemCount}
                </span>
              )}
            </Link>
          </Fragment>
        ))}
      </nav>
    </>
  );
}
