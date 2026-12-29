import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage from '@/components/LegalPage';
import { CONTACT_INFO } from '@/lib/constants';
import { FREE_SHIPPING } from '@/lib/pricing';

export const metadata: Metadata = {
  title: 'Uslovi prodaje i dostave',
  description: 'Kako naručiti rezervne dijelove, kako se potvrđuju cijena i dostava i kome prijaviti reklamaciju.',
  alternates: { canonical: '/uslovi' },
};

export default function TermsPage() {
  return (
    <LegalPage title="Uslovi prodaje i dostave" updated="29. 12. 2026.">
      <h2>Prodavac</h2>
      <p>JapanStroj, {CONTACT_INFO.address}. Telefon {CONTACT_INFO.phone} i {CONTACT_INFO.secondaryPhone}, email <a href={`mailto:${CONTACT_INFO.email}`}>{CONTACT_INFO.email}</a>. Radno vrijeme: {CONTACT_INFO.hours}.</p>
      <h2>Narudžba</h2>
      <ul>
        <li>Dijelove dodajete u košaricu i narudžbu šaljete putem WhatsAppa ili Vibera, ili tražite predračun.</li>
        <li>Na sajtu se ne plaća. Narudžba je prihvaćena kada je JapanStroj potvrdi porukom, pozivom ili emailom.</li>
        <li>Prije potvrde dogovaramo dostupnost, način plaćanja i rok isporuke.</li>
      </ul>
      <h2>Cijene</h2>
      <ul>
        <li>Cijene su u konvertibilnim markama (BAM) i uključuju PDV, osim gdje piše drugačije.</li>
        <li>Za dijelove s oznakom „Na upit” cijenu šaljemo u ponudi.</li>
        <li>Ako se cijena ili zaliha u međuvremenu promijeni, javljamo vam prije potvrde narudžbe.</li>
      </ul>
      <h2>Dostava</h2>
      <p>Za narudžbe od {FREE_SHIPPING} BAM dostava je besplatna. Za manje narudžbe trošak dostave javljamo prije potvrde.</p>
      <h2>Odabir dijela</h2>
      <p>Prije narudžbe uporedite kataloški broj sa starim dijelom. Ako niste sigurni, pošaljite nam fotografiju dijela ili oznaku motora. Fotografije na sajtu mogu odstupati od isporučenog dijela.</p>
      <h2>Povrat i reklamacija</h2>
      <ul>
        <li>Pogrešan, oštećen ili neispravan dio prijavite telefonom ili emailom. Pošaljite broj predračuna ili narudžbe i fotografiju.</li>
        <li>Kupci potrošači imaju prava iz Zakona o zaštiti potrošača u Bosni i Hercegovini, uključujući pravo na reklamaciju i odustanak od kupovine na daljinu. Ovi uslovi ta prava ne ograničavaju.</li>
        <li>Prije slanja dijela nazad javite nam se da dogovorimo adresu i način povrata.</li>
      </ul>
      <h2>Lični podaci</h2>
      <p>Koje podatke prikupljamo i zašto piše u <Link href="/privatnost">politici privatnosti</Link>.</p>
    </LegalPage>
  );
}
