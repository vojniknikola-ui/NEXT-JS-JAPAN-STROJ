// Our own guides for the engines we stock the most parts for. The figures come from the service
// documents named in `source`; the wording is ours. Change a figure only with such a document at hand.
type Row = [label: string, value: string, limit?: string];

export type EngineManual = {
  slug: string; brand: string; model: string; modelSlug: string;
  lead: string; machines: string; identify: string[];
  specs: Row[]; care: [when: string, what: string][]; wear: Row[]; torque: Row[]; torqueNote: string;
  headNote: string; compression?: string; source: string;
};

const kubotaCare = (oil: { at100?: string; at200: string }): EngineManual['care'] => [
  ['Prvih 50 h', 'Zamijenite ulje i filter ulja na novom ili remontovanom motoru.'],
  ['Svakih 50 h', 'Pregledajte crijeva goriva i obujmice.'],
  ['Svakih 100 h', `${oil.at100 ?? ''}Očistite filter zraka i filter goriva, provjerite remen i akumulator.`],
  ['Svakih 200 h', `${oil.at200} Pregledajte crijeva hladnjaka i usis zraka.`],
  ['Svakih 400 h', 'Zamijenite filter goriva.'],
  ['Svakih 500 h', 'Isperite hladnjak i vodene kanale, zamijenite remen.'],
  ['Jednom godišnje', 'Zamijenite filter zraka.'],
  ['Svakih 800 h', 'Provjerite zazor ventila.'],
  ['Svakih 1500 h', 'Provjerite dizne.'],
  ['Svakih 3000 h', 'Provjerite pumpu visokog pritiska i ubrizgavanje.'],
  ['Svake 2 godine', 'Zamijenite antifriz, crijeva hladnjaka i crijeva goriva.'],
];

const kubota05Wear: Row[] = [
  ['Zazor ventila, hladan motor', '0,145–0,185 mm'],
  ['Kompresija, usisni motor', '3,72–4,12 MPa (oko 37–41 bar)', '2,25 MPa'],
  ['Kompresija, turbo izvedba', '3,14–3,53 MPa (oko 31–35 bar)', '2,25 MPa'],
  ['Razlika kompresije među cilindrima', '', '10 %'],
  ['Prečnik cilindra', '78,000–78,019 mm', '78,15 mm'],
  ['Prvi veći cilindar (+0,5 mm)', '78,500–78,519 mm', '78,65 mm'],
  ['Zazor prve i druge karike u bravi, usisni motor', '0,30–0,45 mm', '1,25 mm'],
  ['Zazor uljne karike u bravi, usisni motor', '0,25–0,40 mm', '1,25 mm'],
  ['Zazor prve karike u bravi, turbo', '0,20–0,35 mm', '1,20 mm'],
  ['Zazor druge karike u bravi, turbo', '0,40–0,55 mm', '1,20 mm'],
  ['Uljni zazor letećeg ležaja', '0,029–0,091 mm', '0,20 mm'],
  ['Uljni zazor glavnog ležaja 1', '0,034–0,114 mm', '0,20 mm'],
  ['Uljni zazor ostalih glavnih ležajeva', '0,034–0,098 mm', '0,20 mm'],
  ['Aksijalni zazor radilice', '0,15–0,31 mm', '0,50 mm'],
  ['Ravnost glave', '', '0,05 mm'],
  ['Pritisak ulja pri radnim obrtajima', '196–441 kPa (2,0–4,4 bar)', '147 kPa'],
  ['Pritisak ulja na leru', 'više od 49 kPa (0,5 bar)'],
  ['Termostat', 'počinje na 69,5–72,5 °C, otvoren na 85 °C'],
  ['Ugib remena pri sili 98 N', '7–9 mm'],
];
const kubota05Torque: Row[] = [
  ['Vijci glave', '63,7–68,6 Nm', 'M10×1,25'],
  ['Vijci klipnjače', '41,2–46,1 Nm', 'M8×1,0'],
  ['Kućište glavnog ležaja, vijak 1', '29,4–34,3 Nm', 'M8×1,25'],
  ['Kućište glavnog ležaja, vijak 2', '49,0–53,9 Nm', 'M9×1,25'],
  ['Vijci zamajca', '53,9–58,8 Nm', 'M10×1,25'],
  ['Nosač klackalica', '21,6–26,5 Nm', 'M7×1,0'],
  ['Grijač', '7,8–14,7 Nm', 'M8×1,0'],
  ['Nosač dizne u glavi', '49,0–68,6 Nm', 'M20×1,5'],
];
const oiled = 'Navoje i naslon vijaka glave, klipnjače, ležajeva, klackalica i zamajca lagano nauljite prije pritezanja.';
const kubotaHead = (last: string, first: string) =>
  `Kubota je na ovom motoru prešla s grafitnog na metalni dihtung glave. Grafitni ide na motore do serijskog broja ${last}, metalni od ${first}. Metalni dihtung ne ugrađujte na motor predviđen za grafitni. Uz grafitni ide i O-ring na vodećoj cijevi, a vijci glave se dotežu nakon 30 minuta rada. Kod metalnog nema O-ringa ni dotezanja. Brojevi vrijede za izvedbe E2B, a za ostale nam pošaljite broj motora. Ne birajte samo po nazivu artikla, jer prije slanja potvrđujemo koji dihtung ide.`;

const warm = (limit: string) => `Kompresiju mjerite na toplom motoru, uz pun akumulator i podešene ventile. Ispod ${limit} tražite uzrok: ventili, dihtung glave ili karike.`;

export const engineManuals: EngineManual[] = [
  {
    slug: 'kubota-v2203', brand: 'Kubota', model: 'V2203', modelSlug: 'v2203',
    lead: 'Četverocilindrični dizel od 2,2 litre iz Kubotine serije 03. Čest je u utovarivačima i bagerima, a postoji u dvije izvedbe koje se lako zamijene.',
    machines: 'Najčešće se sreće u kompaktnim utovarivačima i mini bagerima klase 3–5 tona, npr. Bobcat S150, S175, 331 i 341. Neke od tih serija imaju DI izvedbu, pa provjerite punu oznaku. Ugrađuje se i u valjke, dampere i agregate.',
    identify: [
      'Oznaka na poklopcu ventila nije dovoljna. V2203-M ima komoru u glavi (indirektno ubrizgavanje), a V2203-M-DI ubrizgava direktno u cilindar. Klipovi, dizne i vrijednosti kompresije nisu isti. Podaci na ovoj stranici su za V2203-M.',
      'Neki rashladni agregati Carrier koriste V2203-DI s cilindrom 83 × 102,4 mm. To je drugi motor, pa dijelovi s ove stranice za njega ne vrijede.',
      'Prije narudžbe očitajte punu oznaku i broj motora s pločice ili bloka.',
    ],
    specs: [
      ['Izvedba', 'V2203-M (E3B), indirektno ubrizgavanje'], ['Cilindri', '4 u liniji, vodeno hlađenje'], ['Cilindar × hod', '87 × 92,4 mm'],
      ['Zapremina', '2197 cm³'], ['Snaga (bruto)', '35,9 kW (49 KS) pri 2800 o/min'], ['Obrtni moment', '143 Nm pri 1600 o/min'],
      ['Kompresioni omjer', '22 : 1'], ['Redoslijed paljenja', '1-3-4-2'], ['Ugao ubrizgavanja', '15,5–17,0° prije GMT'], ['Pritisak dizni', '13,73–14,70 MPa (137–147 bar)'],
      ['Ulje u motoru', '7,6 L s plićim karterom (90 mm), 9,5 L s dubljim (124 mm)'], ['Masa bez tečnosti', '180 kg'],
    ],
    care: kubotaCare({ at200: 'Zamijenite ulje i filter ulja (s plićim karterom na 150 h).' }),
    wear: [
      ['Zazor ventila, hladan motor', '0,18–0,22 mm'], ['Kompresija pri 290 o/min', '3,24–3,72 MPa (oko 32–37 bar)', '2,55 MPa'],
      ['Razlika kompresije među cilindrima', '', '10 %'], ['Prečnik cilindra', '87,000–87,022 mm', '87,17 mm'],
      ['Prvi veći cilindar (+0,25 mm)', '87,250–87,272 mm', '87,42 mm'], ['Zazor prve karike u bravi', '0,25–0,40 mm', '1,25 mm'],
      ['Zazor druge karike u bravi', '0,30–0,45 mm', '1,25 mm'], ['Zazor uljne karike u bravi', '0,25–0,45 mm', '1,25 mm'],
      ['Uljni zazor letećeg ležaja', '0,025–0,087 mm', '0,20 mm'], ['Uljni zazor glavnog ležaja 1', '0,040–0,118 mm', '0,20 mm'],
      ['Uljni zazor ostalih glavnih ležajeva', '0,040–0,104 mm', '0,20 mm'], ['Aksijalni zazor radilice', '0,15–0,31 mm', '0,50 mm'],
      ['Ravnost glave', '', '0,05 mm na 500 mm'], ['Pritisak ulja pri radnim obrtajima', '300–440 kPa (3,0–4,4 bar)', '250 kPa'],
      ['Pritisak ulja na leru', 'više od 98 kPa (1 bar)', '50 kPa'], ['Termostat', 'počinje na 69,5–72,5 °C, otvoren na 85 °C'],
      ['Ugib remena pri sili 98 N', '7–9 mm'],
    ],
    torque: [
      ['Vijci glave', '93,2–98,0 Nm', 'M11×1,25'], ['Vijci klipnjače', '45–49 Nm', 'M8×1,0'],
      ['Kućište glavnog ležaja, vijak 1', '46–50 Nm', 'M9×1,25'], ['Kućište glavnog ležaja, vijak 2', '69–73 Nm', 'M10×1,25'],
      ['Vijci zamajca', '98,1–107 Nm', 'M12×1,25'], ['Nosač klackalica', '24–27 Nm', 'M8×1,25'],
      ['Grijač', '20–24 Nm', 'M10×1,25'], ['Nosač dizne u glavi', '49–68 Nm', 'M20×1,5'],
    ],
    torqueNote: `${oiled} Vrijednosti su za seriju 03-M-E3B. Za starije izvedbe bez slova M pošaljite nam broj motora.`,
    headNote: 'Dihtung glave postoji u pet debljina, s oznakama 15, 20, 25, 30 i 35. Prije skidanja zapišite oznaku, jer novi treba imati istu. Ako mijenjate klipove, klipnjače ili leteće ležajeve, debljina se bira mjerenjem visine klipa. U ponudi imamo grafitni i metalni, pa uz oznaku pošaljite i broj motora, a mi potvrđujemo koji ide.',
    compression: warm('2,55 MPa'),
    source: 'Kubota tehnički list V2203-M-E3B i servisna dokumentacija serije 03-M-E3B',
  },
  {
    slug: 'kubota-v1505', brand: 'Kubota', model: 'V1505', modelSlug: 'v1505',
    lead: 'Četverocilindrični motor od 1,5 litre iz serije 05. Mali je, radi mirno i lako se održava, ali traži tačne dihtunge i čisto gorivo.',
    machines: 'Mini bageri Kubota KX91-2 i KX027, Airman AX30-2 i AX35-2, Bobcat 425 i 428, utovarivači Bobcat S100 i Case 1825, valjci Bomag BW131.',
    identify: [
      'V1505 i V1505-T (turbo) imaju isti cilindar, ali različit kompresioni omjer i karike.',
      'Slova iza oznake (E2B, E3B, E4B, BG) govore o izvedbi i emisijama. Navedite ih u upitu.',
      'D1105 je trocilindrična verzija istog motora, s istim cilindrom i hodom. Dio vijaka i ležajeva je zajednički, a dihtung glave i radilica nisu.',
    ],
    specs: [
      ['Izvedba', 'V1505-E2B, indirektno ubrizgavanje'], ['Cilindri', '4 u liniji, vodeno hlađenje'], ['Cilindar × hod', '78 × 78,4 mm'],
      ['Zapremina', '1498 cm³'], ['Snaga (bruto)', '26,5 kW (36 KS) pri 3000 o/min'], ['Kompresioni omjer', '24 : 1, turbo 23 : 1'],
      ['Redoslijed paljenja', '1-3-4-2'], ['Ugao ubrizgavanja', '18° prije GMT pri 3000 o/min'], ['Pritisak dizni', '13,73–14,71 MPa (137–147 bar)'],
      ['Ulje u motoru', '6,0 L, turbo 6,7 L (karter 125 mm)'], ['Masa bez tečnosti', '110 kg'],
    ],
    care: kubotaCare({ at200: 'Zamijenite ulje i filter ulja.' }), wear: kubota05Wear, torque: kubota05Torque, torqueNote: oiled,
    headNote: kubotaHead('4E9455', '4E9456'), compression: warm('2,25 MPa'),
    source: 'Kubota servisna dokumentacija serije 05-E2B i 05-E3B',
  },
  {
    slug: 'kubota-d1105', brand: 'Kubota', model: 'D1105', modelSlug: 'd1105',
    lead: 'Trocilindrični motor od 1,1 litre iz iste serije 05 kao V1505. Čest je u mini bagerima oko 1,5–2 tone i malim utovarivačima.',
    machines: 'Mini bageri Airman AX15-2K, AX16 i AX22, utovarivači Bobcat B100B, B200 i B250, te razni agregati i komunalni strojevi.',
    identify: [
      'D1105-T je turbo verzija. Ima niži kompresioni omjer i druge klipne karike.',
      'D905 i D1005 izgledaju gotovo isto, ali imaju cilindar 72 odnosno 76 mm. Klip i karike od 78 mm im ne odgovaraju.',
      'Cilindar i hod su isti kao kod V1505, pa im je dio potrošnih dijelova zajednički.',
    ],
    specs: [
      ['Izvedba', 'D1105-E2B, indirektno ubrizgavanje'], ['Cilindri', '3 u liniji, vodeno hlađenje'], ['Cilindar × hod', '78 × 78,4 mm'],
      ['Zapremina', '1123 cm³'], ['Snaga (bruto)', '19,4 kW (26 KS) pri 3000 o/min'], ['Kompresioni omjer', '24 : 1, turbo 23 : 1'],
      ['Redoslijed paljenja', '1-2-3'], ['Ugao ubrizgavanja', '18° prije GMT pri 3000 o/min'], ['Pritisak dizni', '13,73–14,71 MPa (137–147 bar)'],
      ['Ulje u motoru', '5,1 L (karter 125 mm)'], ['Masa bez tečnosti', '93 kg'],
    ],
    care: kubotaCare({ at200: 'Zamijenite ulje i filter ulja.' }), wear: kubota05Wear, torque: kubota05Torque, torqueNote: oiled,
    headNote: kubotaHead('4J0010', '4J0011'), compression: warm('2,25 MPa'),
    source: 'Kubota servisna dokumentacija serije 05-E2B i 05-E3B',
  },
  {
    slug: 'kubota-d722', brand: 'Kubota', model: 'D722', modelSlug: 'd722',
    lead: 'Najmanji motor u ovoj grupi: tri cilindra, 0,7 litara i samo 63 kg. Sitne mjere znače i male momente pritezanja, pa se vijci lako oštete.',
    machines: 'Utovarivač Bobcat 453, mini bager Bobcat 56, komunalne kosačice i mali agregati.',
    identify: [
      'Z482 (dva cilindra) i D782 (duži hod) imaju isti cilindar od 67 mm. D902 ima 72 mm i drugi klip.',
      'Karter postoji u dvije dubine. Od toga zavisi količina ulja i razmak između zamjena.',
      'Navedite cijelu oznaku, npr. D722-E2B ili D722-E4B, i broj motora.',
    ],
    specs: [
      ['Izvedba', 'D722-E2B, indirektno ubrizgavanje'], ['Cilindri', '3 u liniji, vodeno hlađenje'], ['Cilindar × hod', '67 × 68 mm'],
      ['Zapremina', '719 cm³'], ['Snaga (bruto)', '14,9 kW (20 KS) pri 3600 o/min'], ['Kompresioni omjer', '23,5 : 1'],
      ['Redoslijed paljenja', '1-2-3'], ['Ugao ubrizgavanja', '20° prije GMT (E2B)'], ['Pritisak dizni', '13,73–14,71 MPa (137–147 bar)'],
      ['Ulje u motoru', '3,8 L s karterom 121 mm, 3,2 L s karterom 101 mm'], ['Masa bez tečnosti', '63 kg'],
    ],
    care: kubotaCare({ at100: 'Zamijenite ulje (s plićim karterom na 75 h). ', at200: 'Zamijenite filter ulja (s plićim karterom na 150 h).' }),
    wear: [
      ['Zazor ventila, hladan motor', '0,145–0,185 mm'], ['Kompresija', '2,84–3,24 MPa (oko 28–32 bar)', '2,26 MPa'],
      ['Razlika kompresije među cilindrima', '', '10 %'], ['Prečnik cilindra', '67,000–67,019 mm', '67,15 mm'],
      ['Prvi veći cilindar (+0,25 mm)', '67,250–67,269 mm', '67,40 mm'], ['Zazor prve karike u bravi', '0,15–0,30 mm', '1,20 mm'],
      ['Zazor druge karike u bravi', '0,30–0,45 mm', '1,20 mm'], ['Zazor uljne karike u bravi', '0,15–0,30 mm', '1,20 mm'], ['Uljni zazor letećeg ležaja', '0,020–0,051 mm', '0,15 mm'],
      ['Uljni zazor glavnog ležaja 1', '0,034–0,106 mm', '0,20 mm'], ['Uljni zazor ostalih glavnih ležajeva', '0,028–0,059 mm', '0,20 mm'],
      ['Aksijalni zazor radilice', '0,15–0,31 mm', '0,50 mm'], ['Ravnost glave', '', '0,05 mm'],
      ['Pritisak ulja pri radnim obrtajima', '196–441 kPa (2,0–4,4 bar)', '147 kPa'], ['Pritisak ulja na leru', 'više od 49 kPa (0,5 bar)'],
      ['Termostat', 'počinje na 69,5–72,5 °C, otvoren na 85 °C'], ['Ugib remena pri sili 98 N', '7–9 mm'],
    ],
    torque: [
      ['Vijci glave', '37,3–42,2 Nm', 'M8×1,25'], ['Vijci klipnjače', '26,5–30,4 Nm', 'M7×0,75'],
      ['Kućište glavnog ležaja, vijak 1', '12,7–15,7 Nm', 'M6×1,0'], ['Kućište glavnog ležaja, vijak 2', '26,5–30,4 Nm', 'M7×1,0'],
      ['Vijci zamajca', '53,9–58,8 Nm', 'M10×1,25'], ['Nosač klackalica', '9,8–11,3 Nm', 'M6×1,0'],
      ['Grijač', '7,8–14,7 Nm', 'M8×1,0'], ['Nosač dizne u glavi', '49,0–68,6 Nm', 'M20×1,5'],
    ],
    torqueNote: oiled,
    headNote: 'Vijci glave su samo M8. Koristite moment ključ manjeg opsega i pritežite u više koraka. Zamijenite i O-ring uz dihtung, a vijke dotegnite nakon 30 minuta rada.',
    compression: warm('2,26 MPa'),
    source: 'Kubota servisna dokumentacija serije SM-E2B i SM-E3B',
  },
  {
    slug: 'mitsubishi-s4s', brand: 'Mitsubishi', model: 'S4S', modelSlug: 's4s',
    lead: 'Robustan četverocilindrični motor od 3,3 litre iz serije SS. Najpoznatiji je po viljuškarima, gdje godinama radi na niskim obrtajima.',
    machines: 'Viljuškari Mitsubishi i Caterpillar nosivosti oko 2–3,5 tone, npr. FD20, FD25, FD30, FD35 i DP30, te agregati.',
    identify: [
      'S4S je usisni motor s komorom u glavi. S4S-DT je turbo s direktnim ubrizgavanjem i ima druge klipove, dizne i glavu.',
      'S6S je šestocilindrični motor istog cilindra i hoda (94 × 120 mm). Radilica, glava i dihtung glave nisu isti.',
      'Uz oznaku motora pošaljite i model viljuškara, jer se ventilator, karter i pumpa vode razlikuju.',
    ],
    specs: [
      ['Izvedba', 'S4S, usisni, indirektno ubrizgavanje'], ['Cilindri', '4 u liniji, vodeno hlađenje'], ['Cilindar × hod', '94 × 120 mm'],
      ['Zapremina', '3331 cm³'], ['Snaga (bruto)', '47 kW (64 KS) pri 2500 o/min'], ['Kompresioni omjer', '22 : 1'],
      ['Redoslijed paljenja', '1-3-4-2'], ['Pritisak dizni', '11,77–12,75 MPa (118–128 bar)'],
      ['Ulje u motoru', 'oko 10 L, s filterom'], ['Rashladna tečnost', 'oko 5,5 L u motoru, bez hladnjaka'], ['Masa bez tečnosti', '245 kg'],
    ],
    care: [
      ['Prvih 50 h', 'Zamijenite ulje i filter ulja na novom ili remontovanom motoru.'],
      ['Svaki dan', 'Provjerite nivo ulja i rashladne tečnosti i pogledajte ima li curenja.'],
      ['Prema priručniku stroja', 'Zamijenite ulje i filtere, provjerite remen i zazor ventila. Razmak zavisi od ugradnje.'],
      ['Svakih 1500 h', 'Očistite i provjerite dizne.'],
      ['Svake 2 godine', 'Zamijenite antifriz.'],
    ],
    wear: [
      ['Zazor ventila, hladan motor', '0,25 mm, usis i izduv'], ['Prečnik cilindra', '94,000–94,035 mm', '94,20 mm za obradu, 94,70 mm za zamjenu'],
      ['Veći klipovi', '+0,25 i +0,50 mm'], ['Termostat', 'počinje na 75–78 °C, otvoren na 90 °C'],
      ['Ventil pritiska ulja', 'otvara na 0,30–0,40 MPa'],
    ],
    torque: [['Vijci glave', '113–123 Nm', 'M12×1,75'], ['Vijci klipnjače', '49–59 Nm', 'M10×1,25']],
    torqueNote: 'Zazor ventila i ove momente potvrdite u priručniku za broj svog motora. Moment glavnih ležajeva ne navodimo, jer ga nismo mogli potvrditi u dva izvora.',
    headNote: 'Dihtung za S4S nije isti kao za S4S-DT. Prije skidanja glave provjerite koju izvedbu imate.',
    source: 'Mitsubishi tehnički list i servisna dokumentacija serije SS',
  },
  {
    slug: 'mitsubishi-s4l2', brand: 'Mitsubishi', model: 'S4L2', modelSlug: 's4l2',
    lead: 'Četverocilindrični motor od 1,76 litara iz serije SL. Dug hod mu daje dobru vuču na niskim obrtajima, pa ga često biraju za mini bagere od 3 do 4 tone.',
    machines: 'Mini bageri Volvo EC35, Terex TC35, Pel-Job EB406 i LS386, Schaeff HR14, traktor Mitsubishi MT341, agregati i brodski motori.',
    identify: [
      'S4L i S4L2 imaju isti cilindar od 78 mm, ali različit hod: 78,5 i 92 mm. Radilicu i klipove birajte tačno po oznaci.',
      'S3L i S3L2 su trocilindrične verzije. Kod nas dijele iste klipne karike, ali ne i dihtung glave.',
      'S4L2-T je turbo izvedba.',
    ],
    specs: [
      ['Izvedba', 'S4L2, usisni, indirektno ubrizgavanje'], ['Cilindri', '4 u liniji, vodeno hlađenje'], ['Cilindar × hod', '78 × 92 mm'],
      ['Zapremina', '1758 cm³'], ['Snaga (bruto)', '28,8 kW (39 KS) pri 3000 o/min'], ['Kompresioni omjer', '22 : 1'], ['Redoslijed paljenja', '1-3-4-2'],
      ['Ugao ubrizgavanja', '17° prije GMT'], ['Pritisak dizni', '14,22–15,00 MPa (142–150 bar), novi dio'],
      ['Ulje u motoru', 'oko 6,0 L, s dubljim karterom oko 8,2 L'], ['Rashladna tečnost', '2,5 L u motoru, bez hladnjaka'], ['Masa bez tečnosti', 'oko 155 kg'],
    ],
    care: [
      ['Svaki dan', 'Provjerite nivo ulja i rashladne tečnosti i pogledajte ima li curenja.'],
      ['Prema priručniku stroja', 'Zamijenite ulje i filter ulja. Razmak zavisi od kartera i ugradnje.'],
      ['Svakih 100 h', 'Provjerite filter goriva i ispustite vodu i talog.'],
      ['Svakih 400 h', 'Zamijenite filter goriva s patronom (papirni uložak na 500 h).'],
      ['Kod pada snage', 'Izmjerite kompresiju i uporedite je s mjerom kada je motor bio ispravan.'],
    ],
    wear: [
      ['Zazor ventila, hladan motor', '0,25 mm, usis i izduv'], ['Kompresija pri 290 o/min', '2,9 MPa (29 bar) ili više', '2,6 MPa'], ['Razlika kompresije među cilindrima', '', '0,29 MPa'],
      ['Prečnik cilindra', '78,03–78,06 mm', '78,2 mm'], ['Veći klipovi', '+0,25 i +0,50 mm'], ['Zazor između klipa i cilindra', '', '0,30 mm'],
      ['Zazor prve karike u bravi', '0,15–0,30 mm', '1,50 mm'], ['Zazor druge karike u bravi', '0,15–0,35 mm', '1,50 mm'], ['Zazor uljne karike u bravi', '0,20–0,40 mm', '1,50 mm'], ['Uljni zazor letećeg ležaja', '0,025–0,072 mm', '0,15 mm'],
      ['Uljni zazor glavnog ležaja', '0,030–0,077 mm', '0,10 mm'], ['Aksijalni zazor radilice', '0,050–0,175 mm', '0,50 mm'],
      ['Ravnost glave', 'do 0,05 mm', '0,10 mm'], ['Pritisak ulja pri radnim obrtajima', '0,29–0,39 MPa (2,9–3,9 bar)'], ['Pritisak ulja na leru', '0,098 MPa (1 bar)'],
      ['Termostat', 'počinje na 80,5–83,5 °C, otvoren na 95 °C'], ['Ugib remena pri sili 98 N', '10–12 mm'],
    ],
    torque: [
      ['Vijci glave', '83,4–93,2 Nm', 'M10×1,75'], ['Matice klipnjače', '32,4–37,3 Nm', 'M9×1,0'], ['Vijci glavnih ležajeva', '49,0–53,9 Nm', 'M10×1,25'],
      ['Vijci zamajca', '127–137 Nm', 'M12×1,25'], ['Matica remenice radilice', '147–196 Nm', 'M18×1,5'], ['Nosač dizne', '49,0–58,8 Nm', 'M20×1,5'],
    ],
    torqueNote: 'Vijke pritežite postepeno i ravnomjerno, moment ključem.',
    headNote: 'Glava ima 14 vijaka. Krenite od srednjih i idite prema krajevima, u više koraka do punog momenta.',
    compression: 'Kompresiju mjerite s uljem i vodom na 20–30 °C, uz pun akumulator i podešene ventile. Ispod 2,6 MPa motor treba otvoriti.',
    source: 'Mitsubishi servisna dokumentacija serije SL (99619-12150)',
  },
];

// Jobs and the parts that belong to them, matched by the words used in our part names.
export const jobs: { id: string; title: string; when: string; steps: string[]; parts: RegExp }[] = [
  {
    id: 'glava', title: 'Zamjena dihtunga glave',
    when: 'Motor troši vodu, u ulju je bijela emulzija ili crijeva hladnjaka brzo otvrdnu od pritiska.',
    steps: [
      'Pustite motor da se potpuno ohladi, ispustite rashladnu tečnost i odspojite akumulator.',
      'Skinite usis, izduv, cijevi dizni i poklopac ventila. Otvore odmah začepite čistom krpom.',
      'Popuštajte vijke glave od krajeva prema sredini, u više krugova.',
      'Očistite obje površine bez dubokih ogrebotina i ravnalom provjerite ravnost glave.',
      'Postavite novi dihtung na čistu i suhu površinu. Ako uz njega ide O-ring, zamijenite i njega. Vijke pritežite iz sredine prema krajevima do propisanog momenta.',
      'Podesite ventile, napunite sistem, ispustite zrak i provjerite curenje na toplom motoru.',
    ],
    parts: /dihtung glave|garnitura|poklopca ventila|termostat|difon|ventil$/,
  },
  {
    id: 'ventili', title: 'Podešavanje ventila',
    when: 'Čuje se kuckanje pri vrhu motora, motor slabije pali ili je došao red po planu održavanja.',
    steps: [
      'Radite na hladnom motoru. Skinite poklopac ventila i grijače da se radilica lakše okreće.',
      'Dovedite prvi cilindar u gornju mrtvu tačku kompresije, kada su mu oba ventila zatvorena.',
      'Listićem propisane debljine provjerite zazor između klackalice i ventila. Listić treba klizati uz lagan otpor.',
      'Popustite maticu, okrenite vijak do mjere, pritegnite maticu i ponovo izmjerite.',
      'Okrećite radilicu i ponovite za ostale cilindre, svaki u svojoj mrtvoj tački kompresije.',
      'Stavite nov dihtung poklopca i provjerite curenje na toplom motoru.',
    ],
    parts: /poklopca ventila/,
  },
  {
    id: 'klipovi', title: 'Klipovi, karike i leteći ležajevi',
    when: 'Plav dim, veća potrošnja ulja i niska kompresija koja poraste kada u cilindar dodate malo ulja.',
    steps: [
      'Izmjerite kompresiju na svim cilindrima i zapišite rezultate prije rastavljanja.',
      'Skinite glavu i karter. Obilježite klipnjače i poklopce, jer se ne smiju miješati.',
      'Izmjerite cilindar na više visina i u dva smjera. Preko granice ide obrada na veću mjeru.',
      'Zazor nove karike provjerite u cilindru prije nego što je stavite na klip.',
      'Brave karika razmaknite po obimu klipa i nikad ih ne poravnajte jednu iznad druge.',
      'Ležajeve nauljite, pritegnite na moment i provjerite da se radilica okreće bez zapinjanja.',
    ],
    parts: /klip|karik|leteć|letec|garnitura|kartera/,
  },
  {
    id: 'radilica', title: 'Glavni ležajevi i semerinzi radilice',
    when: 'Pritisak ulja pada na toplom motoru, čuje se duboko lupanje ili ulje curi iza remenice i kod zamajca.',
    steps: [
      'Najprije potvrdite pritisak ulja mehaničkim manometrom, jer senzor zna pogriješiti.',
      'Izmjerite rukavce radilice. Ako su ispod mjere, bruse se i ugrađuju veći ležajevi (npr. 0,25).',
      'Uljni zazor provjerite mjernom trakom prije konačnog sklapanja.',
      'Semering utisnite ravno i nauljite mu usnu. Provjerite da li je stari urezao žlijeb na radilici.',
      'Prije prvog paljenja okrećite motor bez ubrizgavanja dok se ne pojavi pritisak ulja.',
    ],
    parts: /glavni lež|glavni lez|semering|kartera|pritiska ulja/,
  },
  {
    id: 'hladjenje', title: 'Pumpa vode, termostat i hlađenje',
    when: 'Temperatura raste pod opterećenjem, voda kapa ispod pumpe ili se motor sporo zagrijava.',
    steps: [
      'Ohladite motor prije otvaranja čepa. Vrela tečnost je pod pritiskom.',
      'Prvo očistite saće hladnjaka i provjerite remen, jer je to najbrža i najjeftinija provjera.',
      'Termostat provjerite u posudi s vodom i termometrom. Mora početi otvarati na propisanoj temperaturi.',
      'Pumpu mijenjajte ako kapa, šumi ili ima zračnost na osovini. Uvijek stavite novi dihtung.',
      'Napunite mješavinu antifriza, ispustite zrak i ponovo provjerite nivo nakon hlađenja.',
    ],
    parts: /pumpa vode|termostat|temperature|ventilator/,
  },
  {
    id: 'paljenje', title: 'Grijači, dizne i teško paljenje',
    when: 'Hladan motor dugo vergla, pali na dva ili tri cilindra, a iz auspuha izlazi bijeli dim.',
    steps: [
      'Provjerite akumulator i napon na grijačima dok je kontakt uključen.',
      'Svaki grijač izmjerite ommetrom. Onaj koji ne provodi struju je neispravan.',
      'Zamijenite filter goriva i ispustite zrak iz sistema.',
      'Grijače pritežite malim momentom. Pretegnut grijač puca u glavi.',
      'Dizne dajte na ispitivanje pritiska i mlaza prije nego što sumnjate na pumpu.',
    ],
    parts: /grijač|grijac|gijač|gijac|dizne/,
  },
];

export const faults: [sign: string, check: string, job: string][] = [
  ['Ne pali kad je hladan', 'Akumulator, grijači, gorivo, zatim kompresija', 'paljenje'],
  ['Crn dim', 'Filter zraka, preopterećenje, dizne, zazor ventila', 'paljenje'],
  ['Plav dim i trošenje ulja', 'Nivo ulja, gumice ventila (difoni), karike i cilindar', 'klipovi'],
  ['Pregrijava se', 'Hladnjak, remen, nivo vode, termostat, pumpa vode', 'hladjenje'],
  ['Voda u ulju', 'Dihtung glave, zatim pukotina na glavi ili bloku', 'glava'],
  ['Nizak pritisak ulja', 'Nivo i gustoća ulja, usisna mrežica, ležajevi', 'radilica'],
  ['Slab motor', 'Filteri zraka i goriva, dizne, kompresija', 'klipovi'],
];

export const findManual = (slug: string) => engineManuals.find(manual => manual.slug === slug);
export const manualFor = (brandSlug: string, modelSlug: string) =>
  findManual(`${brandSlug}-${modelSlug}`);
