import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageShell from '@/components/PageShell';
import JsonLd from '@/components/JsonLd';
import ProductCard from '@/components/catalog/ProductCard';
import RequestButton from '@/components/shop/RequestButton';
import { CONTACT_INFO } from '@/lib/constants';
import { PhoneIcon, WhatsAppIcon } from '@/lib/icons';
import { engineManuals, faults, findManual, jobs } from '@/lib/manuals/engines';
import { brandGroups } from '@/lib/parts/store';
import { countParts } from '@/lib/parts/words';
import { available, orderable, unitPrice } from '@/lib/pricing';
import { absolute, breadcrumbs, business, shareImage } from '@/lib/site';

type Props = { params: Promise<{ motor: string }> };
export const revalidate = 300;
export const dynamicParams = false;
export const generateStaticParams = () => engineManuals.map(({ slug }) => ({ motor: slug }));

const cell = 'px-4 py-3 align-top sm:px-5';
const card = 'overflow-hidden rounded-xl border border-white/10 bg-panel';
const whatsapp = (text: string) => `https://wa.me/${CONTACT_INFO.phoneClean}?text=${encodeURIComponent(text)}`;

async function load({ params }: Props) {
  const manual = findManual((await params).motor);
  if (!manual) notFound();
  return manual;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { brand, model, slug } = await load(props);
  const title = `${brand} ${model}: priručnik, podaci i dijelovi`;
  const description = `${brand} ${model}: zapremina, količina ulja, zazor ventila, momenti pritezanja, održavanje i česti kvarovi. Uz svaki posao dijelovi s cijenom.`;
  return { title, description, alternates: { canonical: `/manuals/${slug}` },
    openGraph: { type: 'article', siteName: 'JapanStroj', locale: 'bs_BA', title, description, url: `/manuals/${slug}`, images: [shareImage] } };
}

export default async function EngineManualPage(props: Props) {
  const manual = await load(props);
  const name = `${manual.brand} ${manual.model}`;
  const path = `/manuals/${manual.slug}`;
  const parts = (await brandGroups())?.find(brand => brand.name === manual.brand)?.models.find(model => model.slug === manual.modelSlug)?.parts ?? [];
  const partsPath = `/dijelovi/${manual.slug.replace('-', '/')}`;
  const sections = [['prepoznavanje', 'Prepoznavanje'], ['podaci', 'Podaci'], ['odrzavanje', 'Održavanje'], ['mjere', 'Mjere'], ['momenti', 'Momenti'], ['kvarovi', 'Kvarovi'], ['popravke', 'Popravke'], ['dijelovi', 'Dijelovi']];
  return (
    <PageShell page="manuals">
      <JsonLd data={[
        { '@type': 'TechArticle', headline: `${name}: priručnik za održavanje i popravke`, inLanguage: 'bs', url: absolute(path),
          description: manual.lead, image: absolute(shareImage.url), author: { '@id': business['@id'] }, publisher: { '@id': business['@id'] } },
        business, breadcrumbs([['Priručnici', '/manuals'], [name, path]]),
      ]} />
      <nav aria-label="Putanja" className="mb-4 flex items-center gap-2 text-sm text-neutral-400">
        <Link href="/manuals" className="inline-flex min-h-10 items-center underline-offset-4 hover:text-brand hover:underline">Priručnici</Link>
        <span aria-hidden>/</span>
      </nav>
      <p className="eyebrow mb-3">Priručnik za motor</p>
      <h1 className="page-title">{name}</h1>
      <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-neutral-300">{manual.lead}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href="#dijelovi" className="action action-primary">{parts.length ? `Pogledajte ${countParts(parts.length)}` : 'Dijelovi za ovaj motor'}</a>
        <a href={whatsapp(`Pozdrav, treba mi dio za motor ${name}. Broj motora: `)} target="_blank" rel="noopener noreferrer" className="action action-outline">
          <WhatsAppIcon className="size-6" /> Pitajte za dio
        </a>
      </div>

      <nav aria-label="Sadržaj" className="scrollbar-hide -mx-4 mt-8 flex gap-2 overflow-x-auto border-y border-white/10 px-4 py-3 sm:mx-0 sm:flex-wrap sm:px-0">
        {sections.map(([id, label]) => <a key={id} href={`#${id}`} className="action action-outline min-h-10 shrink-0 px-3 py-1.5 text-[13px]">{label}</a>)}
      </nav>

      <div className="mt-10 space-y-12 [&>section]:scroll-mt-24 sm:space-y-16">
        <section id="prepoznavanje">
          <h2 className="section-title">Prepoznajte svoj motor</h2>
          <p className="mt-4 max-w-[70ch] leading-relaxed text-neutral-300">{manual.machines} Isti stroj se kroz godine proizvodio i s drugim motorima, pa uvijek provjerite pločicu.</p>
          <ul className="mt-4 max-w-[70ch] list-disc space-y-2 pl-5 leading-relaxed text-neutral-300 marker:text-brand">
            {manual.identify.map(text => <li key={text}>{text}</li>)}
          </ul>
        </section>

        <div className="grid gap-12 lg:grid-cols-2 lg:gap-6 [&>section]:scroll-mt-24">
          <section id="podaci">
            <h2 className="section-title mb-5">Tehnički podaci</h2>
            <dl className={`${card} divide-y divide-white/10 text-sm`}>
              {manual.specs.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[2fr_3fr] gap-3 px-4 py-3 sm:px-5">
                  <dt className="text-neutral-400">{label}</dt><dd className="font-semibold text-white">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section id="odrzavanje">
            <h2 className="section-title mb-5">Plan održavanja</h2>
            <dl className={`${card} divide-y divide-white/10 text-sm`}>
              {manual.care.map(([when, what]) => (
                <div key={when + what} className="grid grid-cols-[2fr_3fr] gap-3 px-4 py-3 sm:px-5">
                  <dt className="font-semibold text-white">{when}</dt><dd className="leading-relaxed text-neutral-300">{what}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm leading-relaxed text-neutral-400">U prašini, na vrućini i uz loše gorivo skratite razmake.</p>
          </section>
        </div>

        <section id="mjere">
          <h2 className="section-title mb-5">Mjere i granice trošenja</h2>
          <div className={card}>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/15 text-xs text-neutral-400"><tr><th className={cell}>Mjera</th><th className={cell}>Ispravno</th><th className={cell}>Granica</th></tr></thead>
              <tbody className="divide-y divide-white/10">
                {manual.wear.map(([label, value, limit]) => (
                  <tr key={label}><th scope="row" className={`${cell} font-normal text-neutral-300`}>{label}</th>
                    <td className={`${cell} font-semibold text-white`}>{value || '–'}</td><td className={`${cell} text-orange-300`}>{limit ?? '–'}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          {manual.compression && <p className="mt-3 max-w-[70ch] text-sm leading-relaxed text-neutral-400">{manual.compression}</p>}
        </section>

        <section id="momenti">
          <h2 className="section-title mb-5">Momenti pritezanja</h2>
          <div className={card}>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/15 text-xs text-neutral-400"><tr><th className={cell}>Spoj</th><th className={cell}>Navoj</th><th className={cell}>Moment</th></tr></thead>
              <tbody className="divide-y divide-white/10">
                {manual.torque.map(([label, value, thread]) => (
                  <tr key={label}><th scope="row" className={`${cell} font-normal text-neutral-300`}>{label}</th>
                    <td className={`${cell} text-neutral-300`}>{thread ?? '–'}</td><td className={`${cell} font-semibold text-white`}>{value}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 max-w-[70ch] text-sm leading-relaxed text-neutral-400">{manual.torqueNote}</p>
        </section>

        <section id="kvarovi">
          <h2 className="section-title mb-5">Česti kvarovi</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {faults.map(([sign, check, job]) => (
              <li key={sign} className={`${card} p-4 sm:p-5`}>
                <h3 className="font-bold text-white">{sign}</h3>
                <p className="mt-1 text-sm leading-relaxed text-neutral-300">Provjerite redom: {check[0].toLowerCase() + check.slice(1)}.</p>
                <a href={`#${job}`} className="mt-1 inline-flex min-h-10 items-center text-sm font-bold text-brand underline-offset-4 hover:underline">Postupak i dijelovi</a>
              </li>
            ))}
          </ul>
        </section>

        <section id="popravke">
          <h2 className="section-title">Popravke korak po korak</h2>
          <p className="mb-6 mt-4 max-w-[70ch] leading-relaxed text-neutral-300">{manual.headNote}</p>
          <div className="space-y-4">
            {jobs.map(job => {
              const needed = parts.filter(part => job.parts.test(part.title.trim().toLowerCase()));
              return (
                <div key={job.id} id={job.id} className={`${card} grid scroll-mt-24 lg:grid-cols-[3fr_2fr]`}>
                  <div className="p-5 sm:p-7">
                    <h3 className="text-xl font-bold tracking-tight text-white">{job.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-300"><strong className="text-white">Znakovi:</strong> {job.when}</p>
                    <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-neutral-300 marker:font-bold marker:text-brand">
                      {job.steps.map(step => <li key={step} className="pl-1">{step}</li>)}
                    </ol>
                  </div>
                  <div className="flex flex-col border-t border-white/10 bg-white/[.03] p-5 sm:p-7 lg:border-l lg:border-t-0">
                    <h4 className="font-bold text-white">Dijelovi za ovaj posao</h4>
                    {needed.length > 0 ? (
                      <ul className="mb-5 mt-2 divide-y divide-white/10 text-sm">
                        {needed.map(part => (
                          <li key={part.id}>
                            <Link href={`/product/${part.id}`} className="flex min-h-11 items-center justify-between gap-4 py-2 hover:text-brand">
                              <span>{part.title.replace(new RegExp(`^${manual.brand}\\s+`, 'i'), '')}<span className="block text-xs text-neutral-400">{part.catalogNumber}</span></span>
                              <span className="shrink-0 text-right font-bold">{orderable(part) && unitPrice(part) > 0 ? `${unitPrice(part).toFixed(2)} ${part.currency}` : 'Na upit'}
                                {!available(part) && <span className="block text-xs font-normal text-neutral-400">Po narudžbi</span>}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="mb-5 mt-2 text-sm leading-relaxed text-neutral-300">Ove dijelove nabavljamo na upit. Pošaljite broj motora.</p>}
                    <RequestButton primary className="mt-auto w-full" description={`${job.title}, motor ${name}. Broj motora: `} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section id="dijelovi">
          <h2 className="section-title">Dijelovi za {name}</h2>
          <p className="mb-6 mt-4 max-w-[70ch] leading-relaxed text-neutral-300">Prije narudžbe uporedite kataloški broj sa starim dijelom.</p>
          {parts.length > 0 ? (
            <div className="grid grid-cols-1 gap-2.5 min-[350px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
              {parts.map((part, index) => <ProductCard key={part.id} part={part} cardIndex={index} />)}
            </div>
          ) : <Link href={partsPath} className="action action-outline">Otvorite ponudu dijelova</Link>}
        </section>
      </div>

      <section className="mt-12 rounded-xl border border-brand/40 bg-brand/10 p-6 sm:mt-16 sm:p-10">
        <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Trebate dio za {name}?</h2>
        <p className="mt-3 max-w-[60ch] leading-relaxed text-neutral-200">Pošaljite broj motora i fotografiju starog dijela. Provjerit ćemo da li odgovara i javiti cijenu i rok.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={whatsapp(`Pozdrav, treba mi dio za motor ${name}. Broj motora: `)} target="_blank" rel="noopener noreferrer" className="action action-primary"><WhatsAppIcon className="size-6" /> Pošaljite na WhatsApp</a>
          <RequestButton description={`Dio za motor ${name}. Broj motora: `} />
          <a href={`tel:${CONTACT_INFO.phoneInternational}`} className="action action-outline"><PhoneIcon aria-hidden className="size-[18px]" /> {CONTACT_INFO.phone}</a>
        </div>
      </section>
      <p className="mt-8 max-w-[80ch] text-sm leading-relaxed text-neutral-400">
        Priručnik je napisao JapanStroj. Izvor mjera: {manual.source}. Vrijednosti se razlikuju po izvedbi, pa prije remonta potvrdite podatke za broj svog motora. Kubota i Mitsubishi su žigovi svojih vlasnika.
      </p>
    </PageShell>
  );
}
