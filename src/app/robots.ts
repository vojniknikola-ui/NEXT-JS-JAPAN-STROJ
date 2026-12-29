import type { MetadataRoute } from 'next';
import { absolute } from '@/lib/site';

// Admin, cart and manuals carry noindex. They stay crawlable so that search engines can read it.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: absolute('/sitemap.xml') };
}
