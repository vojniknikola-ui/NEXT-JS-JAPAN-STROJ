import type { MetadataRoute } from 'next';
import { brandGroups, catalogParts } from '@/lib/parts/store';
import { engineManuals } from '@/lib/manuals/engines';
import { absolute } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [parts, brands] = await Promise.all([catalogParts(), brandGroups()]);
  const groups = (brands ?? []).flatMap(brand => [`/dijelovi/${brand.slug}`,
    ...brand.models.filter(model => model.parts.length > 1).map(model => `/dijelovi/${brand.slug}/${model.slug}`)]);
  return [
    ...['/', '/catalog', '/dijelovi', ...groups, '/manuals', ...engineManuals.map(manual => `/manuals/${manual.slug}`), '/services', '/contact', '/uslovi', '/privatnost'].map(path => ({ url: absolute(path) })),
    ...(parts ?? []).map(part => ({
      url: absolute(`/product/${part.id}`),
      ...(part.updated && { lastModified: new Date(`${part.updated.replace(' ', 'T')}Z`) }),
      ...(part.imageUrl && { images: [part.imageUrl] }),
    })),
  ];
}
