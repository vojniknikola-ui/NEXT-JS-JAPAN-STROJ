# Odabir stroja ili motora

## Za kupca

Na početnoj stranici i u katalogu pritisnite **Odaberi stroj**. U razgovoru koristite **Odaberi stroj ili motor**. Odaberite marku ili upišite dio oznake. Primjerice, pretrage `Kubota KX027-4` i `cubota kx 027 4` vode na istu oznaku. Oznake s različitim nastavcima ostaju odvojene.

Oznaka **U katalogu** znači da postoji barem jedan aktivan zapis s odgovarajućim poljima marke i modela. Raspoloživost pojedinog dijela vidi se na njegovoj kartici. Kupac može pretražiti sve modele, uključujući one za koje želi poslati upit. Prije naručivanja treba provjeriti kataloški broj.

U **Moji strojevi** odaberite model stroja i po potrebi motor s njegove identifikacijske pločice. Odabir stroja ne određuje motor. Oba podatka možete ručno izmijeniti prije spremanja u preglednik.

## Za prodaju

- U obrascu dijela odaberite **Popuni marku i model**. Izbor popunjava samo ta dva polja. Provjerite podatke prije spremanja. Proizvođač motora može se razlikovati od proizvođača stroja.
- Za model koji još nije na listi koristite ručni unos. Javni upit `/api/machines` čita do 1.500 različitih parova iz aktivnih neobrisanih artikala. Podaci se mogu zadržati u predmemoriji do dvije minute. Ukoliko servis nije dostupan, ostaje početni popis.
- Za trajno proširenje popisa provjerite oznaku na stranici proizvođača, dodajte je u odgovarajuću grupu u `src/lib/machines/directory.ts` i pokrenite `npx playwright test tests/machines.spec.ts --project=chromium`. Razmak unutar oznake se u izvornoj grupi zapisuje kao donja crta.
- Modeli su pomoć za pronalaženje dijelova. Popis ne sadrži veze između dijelova i serijskih brojeva strojeva. Unosom oznake ne stvaraju se artikli ni zalihe.

## Početni izbor i primjeri izvora proizvođača

| Marka | Strojevi | Motori | Primjeri iz kataloga i dokumentacije |
|---|---:|---:|---|
| Kubota | 38 | 48 | [1](https://kbm.kubota-eu.com/constructionmachinery/en/products/kx027-4/) · [2](https://www.kubotausa.com/choosing-the-right-excavator-for-your-project) · [3](https://www.kubotaengine.com/wp-content/uploads/2023/06/Kubota_Parts_OilFilter_EN_HR.pdf) |
| Yanmar | 24 | 19 | [1](https://www.yanmar.com/eu/construction/products/mini_excavator/) · [2](https://www.yanmar.com/eu/industrial/product/engines/3tnv76/) |
| Takeuchi | 26 | 0 | [1](https://www.takeuchiglobal.com/en/products) |
| Bobcat | 41 | 0 | [1](https://www.bobcat.com/eu/en/buyers-guides/mini-excavators?page=1) · [2](https://www.bobcat.com/eu/en/buyers-guides/skid-steer-loaders) · [3](https://www.bobcat.com/eu/en/buyers-guides/compact-track-loaders?page=4) |
| Caterpillar | 83 | 0 | [1](https://www.cat.com/en_US/by-industry/construction-industry-resources/mini-excavators/mini-excavators.html) · [2](https://parts.cat.com/en/catcorp/product/8C-6866) |
| Komatsu | 39 | 0 | [1](https://www.komatsu.eu/-/media/projects/komatsu/brochures/product-range-2026/product-range_2026_eplsb16003_2602.ashx?hash=9EE75A20080C3A9EC23009D42F91C134&rev=5f1cb521b07642baa6cadc1a2c99d649) · [2](https://www.komatsu.eu/en/Excavators/Crawler-Excavators/Standard-Crawler-Excavators/PC210LCNLC-11) |
| JCB | 25 | 0 | [1](https://www.jcb.com/en-US/products/machines/mini-excavators/) · [2](https://www.jcb.com/en-US/products/machines/mini-excavators/19c/) |
| Hitachi | 26 | 0 | [1](https://www.hitachicm.com/eu/en/machinery/excavators/mini-excavators/product.zx26u-6/) · [2](https://www.hitachicm.com/eu/en/machinery/excavators/medium-excavators/product.zx225us-7/) |
| Volvo | 29 | 0 | [1](https://www.volvoce.com/europe/products/excavators/compact-excavators/) · [2](https://www.volvoce.com/europe/products/excavators/ec300e/) |
| Kobelco | 23 | 0 | [1](https://kobelco-europe.com/wp-content/uploads/2026/09/ENG_SK28SR-6_SK30SR-6_35SR-6_Maghreb_Final.pdf) |
| Hyundai | 26 | 0 | [1](https://www.hyundai-ce.eu/en/products/excavators/crawler-excavators/hx300l) |
| Liebherr | 11 | 0 | [1](https://www.liebherr.com/en-us/earthmoving/products/excavators/crawler-excavators-4342668) |
| Develon | 10 | 0 | [1](https://eu.develon-ce.com/en/machines/dx140lc-7) |
| Wacker Neuson | 15 | 0 | [1](https://www.wackerneuson.com/cemea/products/excavators/mini-excavators-up-to-6-t/) |
| Isuzu | 0 | 43 | [1](https://warranty.isuzuengines.com/pdf/site/isuzudieselenginemodelserialnumberguide.pdf) |
| Perkins | 0 | 30 | [1](https://www.perkins.com/en_GB/products/new/perkins/industrial/industrial-diesel-engines/1000002599.html) |
| Deutz | 0 | 7 | [1](https://www.deutz.com/en/products/engine-finder/engine-detail/tcd-41-l4/) |
| Cummins | 0 | 16 | [1](https://mart.cummins.com/imagelibrary/data/assetfiles/0032425.pdf) |
| Mitsubishi | 0 | 9 | [1](https://www.mhi.com/business/products-services/industrial-machinery/engines-diesel-gas/small-engines/product-search-small-engines/s4l2-t) · [2](https://www.mhi.com/business/products-services/industrial-machinery/engines-diesel-gas/small-engines/product-search-small-engines/sk-series-s4k-s6k) |
| **Ukupno** | **416** | **172** | |

Kod pretrage je podržana i oznaka CAT za Caterpillar, kao i Doosan za Develon. Varijante modela s različitim završecima prikazane su zasebno.

## Ispravka naziva marki

Lista brendova i filter spajaju različite zapise iste marke (npr. `MITSUBISHI`, `Mitshubishi` → `Mitsubishi`, `CAT` → `Caterpillar`). Za trajnu ispravku u bazi pokrenite `npx dotenv -e .env.local -- tsx scripts/normalize-brands.ts` (samo pregled), pa isto s `--apply`. Mijenja se samo polje marke; artikli, zalihe, cijene i slike ostaju.
