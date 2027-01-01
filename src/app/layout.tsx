import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter/wght.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-ext-700.css';
import './globals.css';
import Storefront from '@/components/sales/Storefront';
import ErrorBoundary from '@/components/ErrorBoundary';
import { Analytics } from '@vercel/analytics/next';
import { siteUrl } from '@/lib/site';
import { ToastProvider } from '@/components/ui/ToastProvider';

const description = 'Rezervni dijelovi za građevinske strojeve i motore. Pretražite po nazivu, modelu stroja ili kataloškom broju.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'JapanStroj - Rezervni dijelovi za građevinske strojeve', template: '%s | JapanStroj' },
  description,
  openGraph: { type: 'website', siteName: 'JapanStroj', locale: 'bs_BA' }, // Each page fills in its own title and description.
};

export const viewport: Viewport = {
  themeColor: '#101214',
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="bs" suppressHydrationWarning>
      <body>
        <ToastProvider>
          <ErrorBoundary>
            <Storefront>{children}</Storefront>
          </ErrorBoundary>
        </ToastProvider>
        <Analytics />
      </body>
    </html>
  );
}
