import type { ReactNode } from 'react';
import PageShell from './PageShell';

export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <PageShell page="notFound">
      <article className="max-w-[72ch] text-sm leading-relaxed text-neutral-300 sm:text-base [&_a]:text-orange-300 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-white [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        <h1 className="page-title">{title}</h1>
        <p className="!mt-4 text-sm text-neutral-400">Ažurirano {updated}</p>
        {children}
      </article>
    </PageShell>
  );
}
