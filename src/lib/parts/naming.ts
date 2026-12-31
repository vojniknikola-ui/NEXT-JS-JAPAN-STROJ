type Named = { title: string; brand?: string | null; model?: string | null; catalogNumber?: string | null };
const tidy = (value: string | null | undefined) => (value ?? '').replace(/\s+/g, ' ').trim();

// "Mitsubishi S4S Pumpa vode 32A45-00022". Add only what the title does not already say.
export function fullName({ title, brand, model, catalogNumber }: Named) {
  const name = tidy(title);
  const extra = [brand, model, catalogNumber].map(tidy).filter(value => value && !name.toLowerCase().includes(value.toLowerCase()));
  return [name, ...extra].join(' ');
}

export const slug = (value: string) => tidy(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const normalizeSku = (value: string) => value.trim().replace(/\s+/g, '-').toUpperCase();
