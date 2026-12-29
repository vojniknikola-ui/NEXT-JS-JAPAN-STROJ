import { useEffect, useState } from 'react';

export function useBrands(initial?: string[]) {
  const [brands, setBrands] = useState<string[]>(initial ?? []);
  useEffect(() => {
    if (initial) return;
    const controller = new AbortController();
    fetch('/api/brands', { signal: controller.signal }).then(res => res.ok ? res.json() : [])
      .then(items => { if (Array.isArray(items)) setBrands(items.filter(value => typeof value === 'string')); })
      .catch(() => { /* Use brands from loaded results when offline. */ });
    return () => controller.abort();
  }, [initial]);
  return brands;
}
