import { CONTACT_INFO } from '@/lib/constants';

// Vercel sets the production host, so the address follows the domain once it is attached.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || `https://${host || 'next-js-japan-stroj.vercel.app'}`).replace(/\/+$/, '');
export const absolute = (path: string) => new URL(path, siteUrl).toString();

export const business = {
  '@type': 'AutoPartsStore',
  '@id': `${siteUrl}/#firma`,
  name: 'JapanStroj',
  url: siteUrl,
  image: absolute('/opengraph-image.jpg'),
  telephone: [CONTACT_INFO.phoneInternational, CONTACT_INFO.secondaryPhoneInternational],
  email: CONTACT_INFO.email,
  address: { '@type': 'PostalAddress', streetAddress: 'Zvijezda 32', addressLocality: 'Vareš', addressCountry: 'BA' },
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:00', closes: '16:00' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '08:00', closes: '12:00' },
  ],
  sameAs: [CONTACT_INFO.facebookUrl, CONTACT_INFO.olxUrl],
};

export function breadcrumbs(items: [name: string, path: string][]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, item: absolute(path) })),
  };
}
