import Link from 'next/link';
import { FacebookIcon } from '@/lib/icons';
import { CONTACT_INFO } from '@/lib/constants';
import { Wordmark } from './Header';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-[#0b0d0e] pb-[calc(var(--tabbar)+env(safe-area-inset-bottom))] text-sm text-neutral-300 lg:pb-0">
      <div className="wrap">
        <div className="grid gap-7 py-10 min-[480px]:grid-cols-2 md:grid-cols-[1.1fr_1fr_1fr_auto]">
          <div className="min-[480px]:max-md:col-span-2">
            <Link href="/" className="inline-flex"><Wordmark /></Link>
            <p className="mt-3 max-w-[32ch] leading-relaxed text-neutral-400">Rezervni dijelovi za građevinske strojeve.</p>
          </div>
          <div className="flex flex-col items-start [&_a:hover]:text-brand [&_a]:inline-flex [&_a]:min-h-10 [&_a]:items-center">
            <h2 className="mb-1.5 font-bold text-white">Kontakt</h2>
            <a href={`tel:${CONTACT_INFO.phoneInternational}`}>{CONTACT_INFO.phone}</a>
            <a href={`tel:${CONTACT_INFO.secondaryPhoneInternational}`}>{CONTACT_INFO.secondaryPhone}</a>
            <a href={`mailto:${CONTACT_INFO.email}`}>{CONTACT_INFO.email}</a>
            <a href={CONTACT_INFO.mapsUrl} target="_blank" rel="noopener noreferrer">{CONTACT_INFO.address}</a>
            <p className="py-2 text-neutral-400">{CONTACT_INFO.hours}</p>
          </div>
          <nav aria-label="Informacije" className="flex flex-col items-start [&_a:hover]:text-brand [&_a]:inline-flex [&_a]:min-h-10 [&_a]:items-center">
            <h2 className="mb-1.5 font-bold text-white">Informacije</h2>
            <Link href="/dijelovi">Dijelovi po marki i motoru</Link>
            <Link href="/manuals">Priručnici za motore</Link>
            <Link href="/services">Strojna obrada i remont</Link>
            <Link href="/uslovi">Uslovi prodaje i dostave</Link>
            <Link href="/privatnost">Politika privatnosti</Link>
          </nav>
          <div>
            <h2 className="mb-3 font-bold text-white">Pratite nas</h2>
            <div className="flex gap-2">
              <a href={CONTACT_INFO.facebookUrl} target="_blank" rel="noopener noreferrer" className="action action-outline px-4">
                <FacebookIcon aria-hidden className="size-4" /> Facebook
              </a>
              <a href={CONTACT_INFO.olxUrl} target="_blank" rel="noopener noreferrer" className="action action-outline px-4">OLX</a>
            </div>
          </div>
        </div>
        <p className="border-t border-white/10 py-5 text-xs text-neutral-400">© {new Date().getFullYear()} JapanStroj. Sva prava pridržana.</p>
      </div>
    </footer>
  );
}
