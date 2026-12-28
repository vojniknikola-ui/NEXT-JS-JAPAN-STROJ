import { and, or, sql } from 'drizzle-orm';
import { parts } from '@/db/schema';
import { canonicalBrand, machineKey, names } from './directory';

function pattern(value:string) {
  return `(^|[^a-z0-9])${machineKey(value).split('').join('[ ./_-]*')}([^a-z0-9]|$)`;
}

// Only match entire identifiers. A D1105 is not a D110 and a 320D2 is not a 320D.
export function machineCondition(brand?:string,model?:string) {
  const fields = sql`lower(concat_ws(' ',${parts.brand},${parts.model},${parts.title},${parts.application}))`;
  const make = brand && machineKey(brand) ? canonicalBrand(brand) : '';
  return and(
    make ? or(...names(make).map(b => sql`${fields} ~ ${pattern(b)}`)) : undefined,
    model && machineKey(model) ? sql`${fields} ~ ${pattern(model)}` : undefined,
  );
}
