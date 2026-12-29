import type { Metadata } from 'next';
import LegalPage from '@/components/LegalPage';
import { CONTACT_INFO } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Politika privatnosti',
  description: 'Koje podatke JapanStroj prikuplja na sajtu, zašto ih koristi i kako možete tražiti njihovo brisanje.',
  alternates: { canonical: '/privatnost' },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Politika privatnosti" updated="29. 12. 2026.">
      <p>Podatke obrađuje JapanStroj, {CONTACT_INFO.address}. Za pitanja o podacima pišite na <a href={`mailto:${CONTACT_INFO.email}`}>{CONTACT_INFO.email}</a>.</p>
      <h2>Podaci koje nam pošaljete</h2>
      <ul>
        <li><strong>Upit ili obavijest o zalihi:</strong> telefon ili email i opis dijela. Koristimo ih da vam odgovorimo.</li>
        <li><strong>Predračun:</strong> naziv firme, ID i PDV broj, ime kontakt osobe, adresa, telefon ili email i sadržaj košarice. Koristimo ih za izradu predračuna i obradu narudžbe.</li>
        <li><strong>Prodajni chat:</strong> tekst poruka. Razgovor s vašim kontaktom čuvamo kada ga pošaljete prodaji.</li>
        <li><strong>WhatsApp, Viber i telefon:</strong> za poruke u tim aplikacijama važe i pravila njihovih kompanija.</li>
      </ul>
      <h2>Automatski savjetnik</h2>
      <p>Prodajni chat koristi vanjski servis umjetne inteligencije (OpenRouter) da razumije pitanje i pronađe dio. Tekst poruke se šalje tom servisu. Ne upisujte lozinke, brojeve kartica ni lične dokumente.</p>
      <h2>Podaci u pregledniku</h2>
      <ul>
        <li>Neophodni kolačić pamti vašu košaricu do 30 dana. Ne koristimo reklamne kolačiće.</li>
        <li>Košarica, nedavno pregledani dijelovi i sačuvani strojevi čuvaju se u vašem pregledniku. Brišete ih u njegovim postavkama.</li>
        <li>Posjete mjerimo zbirno, bez kolačića, alatom Vercel Web Analytics.</li>
        <li>Radi zaštite od zloupotrebe kratko pratimo broj zahtjeva s iste IP adrese.</li>
      </ul>
      <h2>Ko još obrađuje podatke</h2>
      <p>Sajt, baza i datoteke nalaze se kod pružalaca hosting usluga (Vercel i Neon), koji ih mogu obrađivati i izvan Bosne i Hercegovine. Podatke ne prodajemo. Dostavljaču dajemo samo podatke potrebne za isporuku.</p>
      <h2>Koliko dugo čuvamo podatke</h2>
      <p>Upite i razgovore čuvamo dok su potrebni za odgovor i praćenje narudžbe. Predračune i račune čuvamo onoliko koliko traže propisi.</p>
      <h2>Vaša prava</h2>
      <p>Možete tražiti uvid, ispravku ili brisanje svojih podataka na <a href={`mailto:${CONTACT_INFO.email}`}>{CONTACT_INFO.email}</a>. Imate i pravo na prigovor Agenciji za zaštitu ličnih podataka u Bosni i Hercegovini.</p>
    </LegalPage>
  );
}
