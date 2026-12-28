import { and, desc, eq, isNull, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/db';
import { parts } from '@/db/schema';
import { machineCondition } from '@/lib/machines/condition';
import { asSparePart, saleColumns } from '@/lib/checkout';
import { compact, normalize, type State } from './dialogue';

const fold = (value: SQL) => sql`translate(lower(coalesce(${value},'')), 'čćšžđ', 'ccszd')`;
const token = (value: SQL) => sql`regexp_replace(${fold(value)}, '[^a-z0-9]', '', 'g')`;
const title = fold(sql`${parts.title}`);
const exact = (code: string) => or(
  sql`${token(sql`${parts.sku}`)} = ${code}`,
  sql`${token(sql`${parts.catalogNumber}`)} = ${code}`,
);
const aliases: Record<string,string[]> = {
  filter:['filter','filtar'], zraka:['zraka','vazduha'], vazduha:['zraka','vazduha'],
  ulja:['ulja','uljni'], goriva:['goriva','gorivni','nafte'], hidraulike:['hidraul'],
  pumpa:['pump'], vodena:['voden','vode'], hidraulicna:['hidraul'],
};

export async function findByNumbers(numbers: string[]) {
  const codes = [...new Set(numbers.map(compact))].filter(code => code.length >= 4 && /\d/.test(code)).slice(0,15);
  if (!codes.length) return [];
  const rows = await db.select(saleColumns).from(parts).where(and(
    eq(parts.isActive,true), isNull(parts.deletedAt), or(...codes.map(exact))
  )).orderBy(desc(sql`${parts.stock} > 0`), desc(parts.id)).limit(3);
  return rows.map(asSparePart);
}

export async function findProducts(state: State) {
  const conditions: (SQL | undefined)[] = [];
  if (state.selected) conditions.push(eq(parts.id, state.selected));
  else if (state.code) {
    const code = compact(state.code);
    if (!code) return [];
    conditions.push(exact(code));
  } else {
    const words = normalize(state.part || '').match(/[a-z0-9]+/g)?.filter(w => w.length > 1 && w !== 'za') ?? [];
    const model = compact(state.model || '');
    if (!words.length && !model) return [];
    if (state.detail) {
      const detail = compact(state.detail);
      if (!detail) return [];
      conditions.push(sql`position(${detail} in ${token(sql`concat_ws(' ',${parts.title},${parts.application},${parts.description})`)}) > 0`);
    }
    for (const term of words.slice(0,8)) {
      const terms = Object.hasOwn(aliases,term) ? aliases[term] : [term];
      conditions.push(or(...terms.map(w => sql`position(${w} in ${title}) > 0`)));
    }
    conditions.push(machineCondition(state.brand,state.model));
  }
  const rows = await db.select(saleColumns).from(parts).where(and(
    eq(parts.isActive,true), isNull(parts.deletedAt), ...conditions
  )).orderBy(desc(sql`${parts.stock} > 0`), desc(parts.id)).limit(3);
  return rows.map(asSparePart);
}
