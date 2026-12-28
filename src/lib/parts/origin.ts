export function readSpecs(value?: string | null): Record<string, unknown> | null {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch { return null; }
}

export function origin(value?: string | null) {
  const type = readSpecs(value)?.partOrigin;
  return type === 'original' ? 'Originalni dio' : type === 'replacement' ? 'Zamjenski dio' : '';
}
