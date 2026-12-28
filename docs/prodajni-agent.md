# JapanStroj prodajni agent

## Plan razgovora

1. Kupac otvara **Prodaja** na telefonu ili **Pitajte za dio** na računaru. Može početi opisom, odabrati sačuvani stroj ili tražiti provjeru otvorenog artikla.
2. Agent utvrđuje šta kupac traži. Kod upita „Treba mi filter” prvo pita za vrstu, zatim za model stroja ili motora. Ako kupac navede kataloški broj, agent direktno provjerava oznaku.
3. Server vraća do tri aktivna artikla. Kartica prikazuje podatke iz kataloga, fotografiju ako postoji, oznaku, raspoloživu količinu i cijenu s PDV-om nakon popusta. Podudaranje modela nije garancija ugradnje. Kod sumnje kupca se upućuje na provjeru s prodajom.
4. Kupac bira dio i količinu. Klik na **Dodaj u košaricu** ponovo provjerava cijenu, identitet dijela i ukupnu traženu zalihu, uključujući postojeće komade. Kod promjene cijene potrebna je nova potvrda. U košarici kupac može izraditi predračun ili nastaviti naručivanje putem WhatsAppa ili Vibera.
5. Kada postoji dodatna ponuda za istu marku i model, kupac nakon dodavanja može provjeriti do dva povezana artikla. Svaki odabir je dobrovoljan.
6. Kada artikla nema u katalogu, a poznati su dio i stroj ili kataloški broj, agent sam pretražuje internet i predlaže najviše tri oznake. Prikazuje se samo oznaka koja doslovno piše na pronađenoj stranici, uz link na izvor. Za svaki izvor se provjerava stoji li oznaka uz model kupca, uz druge modele iste marke ili model nije naveden. Oznaka koju izvori vežu samo uz druge modele se ne nudi. Ako se izvori ne slažu, kartica to piše, a u napomenu narudžbe ulazi „Provjeriti odgovara li modelu“. Prvo se prikazuje jedna preporuka, a ostale na **Prikaži druge mogućnosti**. Provjera teksta ne potvrđuje ugradnju, to radi prodaja. Ako je ista oznaka u katalogu, nudi se artikal iz kataloga. **Naruči ovaj dio** traži broj telefona. Prodaja poziva kupca i potvrđuje da dio odgovara, cijenu i rok. Agent ne navodi cijene s interneta.
7. Kada ni pretraga ne pomogne, agent pomaže kupcu utvrditi dio, po jedno pitanje: oznaka na starom dijelu, godište stroja, izgled i kvar. Ako kupac ne zna koji mu dio treba, pita gdje se dio nalazi i nudi moguće nazive. Nakon svakog korisnog odgovora ponovo pretražuje katalog. Svako pitanje postavlja jednom. Tek kada nema više pitanja nudi **Zatraži posebnu nabavku**, a odgovori se upisuju u obrazac. Kupac može odmah napisati „posebna nabavka” i preskočiti pitanja.
8. Bez cijene ili dovoljne zalihe kupac može poslati upit. Ako dio nije na stanju, može tražiti obavijest. Tek potvrda zasebnog obrasca šalje podatke prodajnom timu u pregled upita. Odgovor kupcu daje prodajni tim.

## Narudžbe i posebna nabavka

- Dugme **Naruči odmah** otvara pregled artikla, količine i cijene s PDV-om. **Pošalji narudžbu** ponovo provjerava oznaku, naziv, količinu i cijenu u katalogu. Ako je došlo do promjene, kupac mora provjeriti artikal prije ponovnog slanja. Prodaja se javlja kupcu radi potvrde i dostave. Nema automatske naplate ni skidanja zalihe.
- Ako se dio ni nakon pitanja ne pronađe u katalogu ili nema dovoljne količine, **Zatraži posebnu nabavku** priprema naziv ili broj dijela, model stroja i količinu. Kupac može dodati serijski broj ili željeni rok. Prodaja utvrđuje dobavljivost i cijenu.
- U administraciji je tab **Razgovori**. Broj na tabu prikazuje otvorene razgovore pri učitavanju pregleda. Filtrirajte po vrsti ili statusu, otvorite prepisku, javite se kupcu i označite razgovor riješenim. Razgovor se može ponovo otvoriti. Status ne briše podatke. Obrasci trgovine izvan chata i dalje se prikazuju u **Katalog i prodaja**.
- Pristup imaju administrator i urednik. U Vercelu postavite `ADMIN_PASSWORD` i zasebnu tajnu `ADMIN_SESSION_SECRET`. Ako tajna nije postavljena, ključ za sesiju se izvodi iz privatne administratorske lozinke. Dodatne uloge zahtijevaju vlastite lozinke `EDITOR_PASSWORD` i `READ_ONLY_PASSWORD`. Nema ugrađenih lozinki.
- Tab i obrazac koriste zasebnu tabelu `shop_conversations`. Aplikacija je kreira na prvom pristupu uz postojeću vezu `DATABASE_URL` i pravo kreiranja tabele. Postojeći upiti u `shop_requests` ostaju odvojeni.

## Aktivacija

- U postavkama projekta na Vercelu postaviti tajnu `OPENROUTER_API_KEY` za željeno okruženje. Preporuka je prvo provjeriti Preview sa zasebnom testnom bazom, pa postaviti ključ i za Production prije objave. Nakon promjene varijabli pokrenuti novi deployment.
- Server koristi `deepseek/deepseek-v4.1-flash-1214` putem OpenRoutera. Ključ se čita samo na serveru. Nema prefiksa `NEXT_PUBLIC_`. Nikada ga ne unositi u razgovor ili repozitorij.
- Potrebna je postojeća PostgreSQL veza `DATABASE_URL` sa pristupom katalogu i upitima. Za prvi AI zahtjev aplikacija pokušava kreirati tabelu `shop_ai_usage`. Ako aplikacijski korisnik nema pravo kreiranja tabela, administrator može unaprijed izvršiti sljedeću naredbu i dodijeliti aplikaciji prava čitanja, unosa i izmjene brojača.

```sql
CREATE TABLE IF NOT EXISTS shop_ai_usage (
  day date PRIMARY KEY,
  attempts integer NOT NULL
);
```

- `SALES_AI_DAILY_LIMIT` je izborni broj pokušaja po UTC danu i bazi. Podrazumijevano je 300. Vrijednost 0 isključuje AI pozive. Brojač je zajednički ako Preview i Production koriste istu bazu. To je ograničenje broja pokušaja, a novčani limit se može postaviti za ključ kod OpenRoutera.
- `SALES_RESEARCH_DAILY_LIMIT` je izborni dnevni broj pretraga interneta. Podrazumijevano je 100, a vrijednost 0 ih isključuje. Pretraga se naplaćuje kod OpenRoutera uz cijenu modela. Pronađene preporuke čuvaju se 30 dana u tabeli `shop_part_research`, pa se isti upit ne plaća ponovo. OpenRouteru se šalju samo podaci o dijelu i stroju.
- Chat koristi dodatno lokalno ograničenje od 18 poruka u minuti po IP adresi i instanci servera. Bez ključa, nakon isteka 7,5 sekundi na pozivu modela, kod greške ili iscrpljenog limita aktivira se vođena pretraga. Ako katalog nije dostupan, agent javlja da provjera nije uspjela.

## Podaci i kontrola

`POST /api/sales` prima poruku do 500 znakova i ograničen skup podataka iz prethodnog koraka. OpenRouter dobija poruku i sažetak potreba kupca. Uobičajeni telefonski brojevi, email adrese i pristupni ključevi filtriraju se prije poziva modela. Filter ne prepoznaje sve moguće lične podatke. Kontakt kupca pripada posebnom obrascu za ponudu. Prepoznati kontakt iz poruke otvara obrazac za pregled. Bez potvrde se prepiska ne sprema u bazu trgovine. Kupac slanjem obrasca dijeli kontakt i do 24 posljednja koraka razgovora s prodajom. Prikazane artikle i poruke u prepisci tretirajte kao podatke s uređaja kupca. Sažetak narudžbe provjerava server prema katalogu.

DeepSeek bira namjeru, nove podatke za pretragu i vrstu pitanja. Server provjerava format odgovora, postavlja pitanje iz prodajnog scenarija i računa iznose. Model nema pristup bazi, ne određuje cijene i ne može samostalno kreirati narudžbu, poslati poruku ili izmijeniti košaricu.

## Popis modela i provjera veze

Kupac može odabrati [stroj ili motor](strojevi.md), zatim tražiti dio. Kada postoji više rezultata, može ih uporediti i odabrati po oznaci. Prethodni korak vraća prikaz ranijeg dijela razgovora. Stavke u košarici ostaju sačuvane.

1. Na [OpenRouteru](https://openrouter.ai/settings/keys) napravite namjenski ključ s ograničenjem potrošnje.
2. U [postavkama Vercela](https://vercel.com/vojniknikola-uis-projects/next-js-japan-stroj/settings/environment-variables) dodajte `OPENROUTER_API_KEY` kao **Secret** za željeno okruženje. Sačuvajte i ponovite objavu preko **Redeploy**.
3. U administraciji prijavljeni administrator ili urednik može u odjeljku **Prodajni agent** pritisnuti **Provjeri vezu**. Provjera obavlja najviše jedan poziv iz dnevnog limita. Koristi fiksni testni upit i ne šalje podatke kupaca. Uspješna provjera traži da model prepozna naziv dijela, D1105 i dva komada. Kod problema se prikazuje uputa za ključ, kredit, dozvole, limit ili dostupnost usluge.

## Provjera prije objave

- Administrativni pregled prikazuje da li je ključ postavljen. To potvrđuje prisustvo postavke. Za provjeru poziva napisati „Trebam dva filtera ulja za Kubotu D1105”. Nakon uspješnog odgovora modela u zaglavlju razgovora piše **AI savjetnik · DeepSeek**. U rezervnom režimu piše **Vođena pretraga**.
- S poznatim kataloškim brojem provjeriti iznos na kartici, u košarici i u predračunu. Isprobati i artikl bez zalihe te upit s kontrolnim kontaktom u testnom okruženju.
- Za ponovljivu provjeru koristiti `npm run build`, `npx tsc --noEmit` i `npx playwright test tests/sales.spec.ts --project=chromium`. Testovi koriste kontrolisane podatke i ne troše OpenRouter kredit.
