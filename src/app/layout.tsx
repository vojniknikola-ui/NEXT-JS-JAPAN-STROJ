import type { Metadata } from 'next';
import '@fontsource-variable/inter/wght.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-ext-700.css';
import './globals.css';
import Storefront from '@/components/sales/Storefront';
import ErrorBoundary from '@/components/ErrorBoundary';
import { ToastProvider } from '@/components/ui/ToastProvider';

export const metadata: Metadata = {
  title: 'JapanStroj - Rezervni dijelovi za građevinske strojeve',
  description: 'Vaš pouzdan partner za dijelove građevinskih strojeva',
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
      </body>
    </html>
  );
}
