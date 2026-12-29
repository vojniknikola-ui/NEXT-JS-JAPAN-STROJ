// Search vocabulary only. A model does not imply a part fit, an engine pairing or stock.
// Sources and maintenance instructions are in docs/strojevi.md.
export type Kind = 'Bager' | 'Utovarivač' | 'Rovokopač' | 'Motor' | 'Stroj';
export type Machine = {brand:string; model:string; kind:Kind; listed?:boolean};
export type CatalogModel = {brand:string; model:string};

const series: [string,Kind,string][] = [
  ['Kubota','Bager','KX027-4 KX019-4 U27-4 K008-5 U10-5 U17-3 U17-5 U20-3a U35-4 U36-4 U48-5 U50-5 U55-5 U56-5 KX015-4 KX016-4 KX018-4 KX030-4 KX033-4 KX037-4 KX040-4 KX040-5 KX042-4 KX057-4 KX057-5 KX060-5 KX71-3 KX080-4 KX080-4a KX080-4a2 KX080-5 KX085-5 KX101-3 KX121-3 KX71-3S'],
  ['Kubota','Utovarivač','R070 R090 RT280'],
  ['Yanmar','Bager','ViO17 ViO17-1 ViO12-2A ViO23-6 ViO27-7 ViO33-6 ViO33-7 ViO38-6 ViO38-7 ViO50-6B ViO57-6B ViO80-1 SV08-1C SV10 SV15VT SV17 SV17e SV19 SV20 SV26-7 SV39-7 SV60-6B SV86-7 SV100-7'],
  ['Takeuchi','Bager','TB216 TB225 TB235-2 TB210R TB215R TB217R TB219 TB228 TB230 TB235 TB240 TB250 TB250-2 TB257FR TB260 TB285 TB290-2 TB295W TB325R TB335R TB370 TB138FR TB2150 TB2150R TB3150 TB3150R'],
  ['Bobcat','Bager','E19 E26 E27 E27z E35z E50z E08 E10 E10z E10e E16 E17 E17z E19e E20 E20z E32 E34 E35'],
  ['Bobcat','Utovarivač','S70 S100 S450 S510 S530 S550 S590 S650 S770 T450 T550 T590 T595 T630 T650 T770 T66 T76 T86 T66-2 T76-2 T86-2'],
  ['Caterpillar','Bager','320D 320C 320B 320 320D2 320D3 320E 300.9D 301.5 301.7 301.8 302 302.7 303 303.5 304 305 306 306.5 307.5 308 309 310 311D 312B 312C 312D 313 314D 315D 316 316E 318D2 319D 321D 322B 322C 323 323D 324D 325B 325F 328D 329D 329F 330D 330D2 330F 336 336D 336D2 340D 340F 345D 349D 352F 385C'],
  ['Caterpillar','Rovokopač','428 428B 428C 428D 428E 428F 428F2 432F 432F2 434E 434F 434F2 438D 444F 416B 416D 416E 416F 416F2 420D 420E 420F 420F2 430F 430F2 450F'],
  ['Komatsu','Bager','PC26MR-5 PC55MR-5 PC210LC-11 PC09-1 PC09R-1 PC14R-3 PC16R-3 PC17R-5 PC18MR-5 PC20R-5 PC20E-6 PC24MR-5 PC26E-6 PC30MR-5 PC33E-6 PC33MR-5 PC35MR-5 PC38MR-5 PC45MR-5 PC50MR-5 PC58MR-5 PC138US-2 PC138US-11 PC210-8 PC210-11 PC210LC-8 PC210LC-10 PC210NLC-8 PC210NLC-11 PC240-7 PC240LC-10 PC240NLC-10 PC290LC PC340LC PC350LC PC360LC-11 PC450LC-8 PC490LC-10 PC800LC-8'],
  ['JCB','Rovokopač','3CX 4CX 1CXT 3CX-14 4CX-14 4CX-15'],
  ['JCB','Bager','8008E 16C-1 18Z-1 19C-1 19C-1E 25Z-1 26C-1 35Z-1 36C-1 50Z-1 50Z-2 55Z-1 56Z-2 60C-2 85Z-2 86C-2 90Z-2 100C-2 220X'],
  ['Hitachi','Bager','ZX17U-6 ZX19U-6 ZX26U-6 ZX33U-6 ZX38U-6 ZX55U-6 ZX55U-5A ZX55U-6EB ZX65USB-6 ZX70-5G ZX85US ZX130-5G ZX130-7 ZX130-7B ZX130LCN-7 ZX135US-7 ZX210LC-7 ZX210LCN-7 ZX210W-5A ZX225US-7 ZX225USLC-7 ZX240LC-5G ZX250LC ZX300LC-7 ZX350LC-7 ZX490LCH-7'],
  ['Volvo','Bager','EC15E EC18D EC18E EC20E EC27D EC35D EC37 ECR18E ECR25D ECR35D ECR40D ECR50 ECR50D ECR58D ECR88D ECR145E ECR235E ECR355E EC55C EC140E EC160E EC180E EC200E EC220E EC250E EC300E EC380E EC480E EC750E'],
  ['Kobelco','Bager','SK10SR SK17SR-3E SK26SR SK28SR-6 SK28SR-7 SK30SR-6 SK34SR SK35SR-6 SK39SR SK50SRX SK58SRX SK85MSR SK140SRLC SK180LC SK210LC SK210NLC SK230SRLC SK260LC SK260LC-11E SK270SRLC SK300LC SK350LC SK380SRLC'],
  ['Hyundai','Bager','HX10A HX17A HX19A HX25A HX30A HX35A HX40A HX48A HX55A HX130A HX140A HX145A HX160A HX180A HX210A HX220A HX220L HX235A HX300 HX300L HX300NL HX300LR HX480A HX520A HX800A HX1000A'],
  ['Liebherr','Bager','R_918 R_920 R_922 R_924 R_925 R_926 R_928 R_930 R_934 R_938 R_945'],
  ['Develon','Bager','DX55R-7 DX140LC-7 DX140LC-7K DX140LCR-7 DX225LC-7 DX225LC-7X DX300LC-7 DX300LC-7K DX300LC-9 DX350LC-7K'],
  ['Wacker Neuson','Bager','ET08 ET16 ET18 ET20 ET24 ET25 ET35 ET42 EZ17 EZ20 EZ25 EZ26 EZ28 EZ36 EZ50'],
  ['Kubota','Motor','D1105 D722 D902 D1005 V1505 V2203 V2403 Z400 Z402 Z482 Z500 Z600 Z602 D600 D640 D662 D750 D782 D850 D905 D950 D1102 D1302 D1305 D1402 D1403 D1503 D1703 D1803 V800 V1100 V1200 V1205 V1305 V1502 V1505T V1702 V1902 V1903 V2003 V2003M V2203M V2607 V3300 V3307 V3600 V3800 V5009'],
  ['Yanmar','Motor','2TNV70 3TNM68 3TNM72 3TNV70 3TNV74F 3TNV76 3TNV82A 3TNV84T 3TNV88 4TNV84T 4TNV86CT 4TNV86CHT 4TNV88 4TNV88C 4TNV94L 4TNV98 4TNV98T 4TNV106 4TNV106T'],
  ['Isuzu','Motor','3CA1 3CB1 3CD1 3CE1 3LA1 3LB1 3LD1 3YA1 3YC1 3KC1 3KR1 3AB1 4LB1 4LC1 4LE1 4LE1T 4LE2 4LE2X 4LE2T 4LE2N 4JA1 4JB1 4JC1 4JG1 4JJ1 4BB1 4BD1 4BG1 4BG1T 4HK1 4HL1 6BB1 6BD1 6BF1 6BG1 6HK1 6HK1X 6HK1TC 6SA1 6SD1 6UZ1 6RB1 6WG1'],
  ['Perkins','Motor','403D-11 403D-15 403D-15T 403F-11 403J-11 403J-E17T 404D-22 404D-22T 404D-22TA 404J-E22T 404J-E22TA 904J-E28T 904J-E36TA 1103D-33 1104C-44 1104C-44T 1104C-44TA 1104D-44T 1104D-44TA 1104D-E44TA 1106D-E70TA 1204E-E44TA 1204J-E44TA 1204J-E44TTA 1206J-E70TTA 1706D-E93TA 1706EA-E93TA 2206D-E13TA 2406EA-E13TA 2606J-E13TA'],
  ['Deutz','Motor','TD_2.9_L4 TCD_2.9_L4 TCD_3.6_L4 TCD_4.1_L4 TCD_5.2_L4 TCD_6.1_L6 TCD_7.8_L6'],
  ['Cummins','Motor','QSF2.8 QSF3.8 QSB3.3 QSB4.5 QSB6.7 QSC8.3 QSL9 QSM11 QSX11.9 QSX15 QSG12 QSK19 QSK38 QSK45 QSK50 QSK60'],
  ['Mitsubishi','Motor','L2E L3E S3L2 S4L2 S4Q2 S4S S6S S4K S6K'],
];

export const directory: Machine[] = series.flatMap(([brand,kind,models]) =>
  models.split(' ').map(model => ({brand,kind,model:model.replaceAll('_',' ')})));
export const machineKey = (value:string) => value.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
const aliases: Record<string,string[]> = {
  Kubota:['Cubota','Kubotu','Cubotu'], Caterpillar:['CAT'], Develon:['Doosan'],
  Yanmar:['Yanmaru','Janmar'], 'Wacker Neuson':['Wacker','Neuson'],
  Mitsubishi:['Mitshubishi','Mitsubisi','Mitsubushi','Mitsubischi','Mitsibishi'],
};
export const names = (brand:string) => [brand,...(Object.hasOwn(aliases,brand) ? aliases[brand] : [])];
const brands = [...new Set(directory.map(m => m.brand))];
const brandMap = new Map(brands.flatMap(brand => names(brand).map(v => [machineKey(v),brand] as const)));
export const canonicalBrand = (brand:string) => brandMap.get(machineKey(brand)) ?? brand.trim();
// Display form of a stored brand. An empty one is read from the title when it starts with a known make.
export const cleanBrand = (brand:string | null | undefined, title = '') => {
  const value = (brand ?? '').trim().replace(/\s+/g,' ');
  return value ? canonicalBrand(value) : brandMap.get(machineKey(title.trim().split(/\s+/)[0] ?? '')) ?? '';
};
// Every spelling that belongs to the same make, as compact keys for exact matching.
export const brandKeys = (brand:string) => [...new Set(names(canonicalBrand(brand)).map(machineKey).filter(Boolean))];
const shouting = (value:string) => /[A-Z]/.test(value) && value === value.toUpperCase();
// One entry per make: known makes use their directory name, other spellings merge by key.
export function uniqueBrands(values:string[]) {
  const byKey = new Map<string,string>();
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const brand = canonicalBrand(value).replace(/\s+/g,' ');
    const key = machineKey(brand);
    const current = byKey.get(key);
    if (key && (!current || (shouting(current) && !shouting(brand)))) byKey.set(key,brand);
  }
  return [...byKey.values()].sort((a,b) => a.localeCompare(b,'bs'));
}
export const label = (m:CatalogModel) => m.brand+' '+m.model;
const index = new Map(directory.flatMap(m => names(m.brand).map(b => [machineKey(b+m.model),m] as const)));
export const exactMachine = (query:string) => index.get(machineKey(query));
const singleModel = new Map<string,Machine | undefined>();
for (const m of directory) {
  const key = machineKey(m.model);
  if (/[a-z]/.test(key)) singleModel.set(key,singleModel.has(key)?undefined:m);
}
export const identifyModel = (query:string) => singleModel.get(machineKey(query));

// Longest full label wins. Ignore bare numbers and partial model prefixes in a sentence.
export function mentionedMachine(message:string) {
  const words = [...message.matchAll(/[A-Za-z0-9]+/g)];
  for (let i=0;i<words.length;i++) {
    for (let j=Math.min(i+6,words.length);j>i;j--) {
      const start = words[i].index;
      const end = words[j-1].index+words[j-1][0].length;
      const machine = exactMachine(message.slice(start,end));
      if (machine && !/^[-./][a-z0-9]/i.test(message.slice(end))) return {machine,start,end};
    }
  }
}

export function withCatalog(rows:CatalogModel[]):Machine[] {
  const map = new Map(directory.map(m => [machineKey(label(m)),m]));
  for (const row of rows) {
    if (!row || typeof row.brand !== 'string' || typeof row.model !== 'string') continue;
    const model = row.model.trim();
    const brand = canonicalBrand(row.brand);
    if (!model || !brand || model.length > 80 || brand.length > 80 || !machineKey(model) ||
      /[^\p{L}\d ./+_-]/u.test(brand+model)) continue;
    const key = machineKey(brand+model);
    const machine = map.get(key) ?? {brand,model,kind:'Stroj' as const};
    map.set(key,{...machine,listed:true});
  }
  return [...map.values()].sort((a,b) => Number(!!b.listed)-Number(!!a.listed));
}

export function matchingMachines(query:string, list:Machine[] = directory) {
  const q = machineKey(query);
  if (!q) return list;
  const typeMatch = q.length >= 3;
  const ranked = list.map(m => {
    const model = machineKey(m.model);
    const labels = names(m.brand).map(b => machineKey(b)+model);
    const score = model === q || labels.includes(q) ? 0 :
      model.startsWith(q) || labels.some(l => l.startsWith(q)) ? 1 :
      model.includes(q) || (typeMatch && machineKey(m.kind).startsWith(q)) ? 2 : 3;
    return {m,score};
  });
  return ranked.filter(x => x.score < 3).sort((a,b) => a.score-b.score).map(x=>x.m);
}
