export function extractJson(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return;
  try { return JSON.parse(text.slice(start,end+1)); } catch { return; }
}
