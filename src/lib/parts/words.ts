// 1 dio, 2 dijela, 5 dijelova, 21 dio
export function countParts(count: number) {
  const ten = count % 10, hundred = count % 100;
  if (ten === 1 && hundred !== 11) return `${count} dio`;
  if (ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14)) return `${count} dijela`;
  return `${count} dijelova`;
}

// What a group contains, read from the part names: "dihtung glave, karika klipa, pumpa vode".
export function kindsOf(items: { title: string; brand: string; model: string }[], max = 6) {
  const counts = new Map<string, number>();
  for (const { title, brand, model } of items) {
    const skip = new Set(`${brand} ${model}`.toLowerCase().split(/\s+/));
    const kind = title.toLowerCase().split(/\s+/).filter(word => word && !skip.has(word) && !/\d/.test(word)).slice(0, 2).join(' ').replace(/[^\p{L} ]/gu, '').trim();
    if (kind) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, max).map(([kind]) => kind).join(', ');
}
