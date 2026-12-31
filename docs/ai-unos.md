# AI unos artikla

Administrator telefonom uslika deklaraciju ili napiše opis. Agent popuni nacrt, a administrator ga pregleda, doradi i doda u katalog. Nacrt je u bazi, pa se isti otvara na telefonu i na računaru.

## Plan

1. **Nacrt u bazi.** Slika se sprema čim se uslika. Nacrt ima polja, porijeklo svakog polja i slike. Telefon i računar čitaju isti nacrt.
2. **Čitanje.** Model prepisuje tekst s deklaracije i popunjava polja. Broj kojeg nema u prepisanom tekstu dobija oznaku „Provjerite“.
3. **Internet.** Po kataloškom broju se traže primjena, mjere i zamjenski brojevi. Ostaje samo podatak koji piše na stranici s tim brojem.
4. **Slike.** Slike pronađene po broju spremaju se u nacrt. Na artikal idu samo one koje administrator označi.
5. **Pregled.** Fotografija deklaracije stoji pored polja. Ručno upisano polje agent više ne mijenja.
6. **Dodavanje.** Ista provjera kao kod ručnog unosa. Neiskorištene slike se brišu.

## Korištenje

1. Na telefonu otvorite `/admin#novi` i prijavite se kao administrator. Stranicu možete dodati na početni ekran. Uloga `editor` nema ovaj ekran.
2. Dodirnite **Uslikaj**. Slikajte deklaraciju, pa sam dio, najviše četiri slike odjednom. U napomenu upišite cijenu i količinu, npr. „5 komada, cijena 28 KM“.
3. Dodirnite **Popuni podatke**. Obrada se nastavlja na serveru i kad zaključate telefon.
4. Na računaru otvorite isti ekran. Nacrt se pojavi za nekoliko sekundi. Izmjene se spremaju same i vide se na oba uređaja.
5. Pregledajte žuta polja s oznakom „Provjerite“, označite slike (prva je glavna, najviše pet) i kliknite **Dodaj u katalog**.

Slika se može dodati i s telefona, preko **Otvori Google slike**, lijepljenjem (Ctrl+V), povlačenjem ili linkom slike, stranice ili rezultata Google slika. Faktura, PDF i Excel redovi opisani su u [unos-faktura.md](unos-faktura.md).

## Pravila

- Prodajna cijena se upisuje samo ako je administrator napiše. Nabavna cijena s fakture prikazuje se uz polje i ne sprema se na artikal.
- Fotografija dijela se odmah stavlja na artikal. Deklaracija i slike s interneta čekaju da ih administrator označi. Slike s interneta mogu biti zaštićene autorskim pravom.
- Ako SKU ili kataloški broj već postoji, nacrt to prikaže prije dodavanja.
- Nacrti ne ističu. Brišu se kad se odbace, zajedno sa slikama koje niko drugi ne koristi.
- Dva uređaja ne mogu dodati isti nacrt dva puta.

## Podešavanje

| Varijabla | Obavezna | Namjena |
| --- | --- | --- |
| `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN` | da | Nacrti i slike. Tabele `admin_drafts` i `admin_draft_images` nastaju pri prvom otvaranju. |
| `OPENROUTER_API_KEY` | da | Čitanje i pretraga. Bez ključa polja se popunjavaju ručno, a sinhronizacija radi. |
| `SERPER_API_KEY` | ne | Automatske Google slike preko [Serpera](https://serper.dev). Bez ključa slike se uzimaju samo sa stranica na kojima je broj pronađen. |
| `INTAKE_MODEL` | ne | Drugi OpenRouter model za čitanje slika. Mora primati slike. |
| `INTAKE_DAILY_LIMIT` | ne | Najviše AI poziva za unos dnevno (300). Jedan dio troši do dva. |

Google zvanični API za pretragu slika ne prima nove korisnike i gasi se 1. 1. 2027, zato se koristi Serper ([izvor](https://developers.google.com/custom-search/v1/overview)).

Obrada traje do 165 sekundi. Rute su u `vercel.json` podešene na 180 sekundi, što traži uključen Fluid compute.

## Provjera

```bash
npx tsx --test scripts/test-intake.ts
```

```bash
npx playwright test tests/intake.spec.ts --project=chromium
```
