// Ispravlja samo polje `brand` u tabeli parts: pogrešno napisane marke i duplikate
// (MITSUBISHI, Mitshubishi, "Kubota " ...) svodi na jedan naziv po marki.
// Artikli, zalihe, cijene, slike i ostala polja ostaju netaknuti; ništa se ne briše.
//
//   npx dotenv -e .env.local -- tsx scripts/normalize-brands.ts          # samo pregled
//   npx dotenv -e .env.local -- tsx scripts/normalize-brands.ts --apply  # upis u bazu
import { neon } from '@neondatabase/serverless';
import { machineKey, uniqueBrands } from '../src/lib/machines/directory';

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL nije postavljen (.env.local).');
  const sql = neon(url);
  const apply = process.argv.includes('--apply');

  const rows = await sql`SELECT brand, count(*)::int AS n FROM parts
    WHERE brand IS NOT NULL AND trim(brand) <> '' GROUP BY brand ORDER BY brand` as {brand:string; n:number}[];

  // Najčešći oblik nepoznate marke ima prednost pri spajanju.
  const ordered = [...rows].sort((a,b) => b.n-a.n).map(r => r.brand);
  const target = new Map(uniqueBrands(ordered).map(b => [machineKey(b),b]));
  const changes = rows.flatMap(r => {
    const to = target.get(machineKey(uniqueBrands([r.brand])[0] ?? ''));
    return to && to !== r.brand ? [{from:r.brand,to,n:r.n}] : [];
  });

  console.log(`Marki u bazi: ${rows.length}, nakon ispravke: ${target.size}`);
  for (const c of changes) console.log(`  ${JSON.stringify(c.from)} -> ${JSON.stringify(c.to)}  (${c.n} art.)`);
  if (!changes.length) console.log('Nema pogrešnih naziva ni duplikata.');
  else if (!apply) console.log('\nPregled. Za upis pokreni ponovo sa --apply.');
  else {
    let total = 0;
    for (const c of changes) {
      const done = await sql`UPDATE parts SET brand = ${c.to} WHERE brand = ${c.from} RETURNING id`;
      total += done.length;
    }
    console.log(`\nIspravljeno artikala: ${total}. Ništa nije obrisano.`);
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
