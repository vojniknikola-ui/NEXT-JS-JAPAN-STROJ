'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import PartImage from '@/components/catalog/PartImage';
import SearchForm from '@/components/catalog/SearchForm';
import Button from '@/components/ui/Button';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Page, SparePart, Availability } from '@/types';
import { ArrowLeftIcon, ShareIcon, FacebookIcon, CopyIcon, CheckIcon, CartIcon, WhatsAppIcon } from '@/lib/icons';
import { useCart } from '@/lib/hooks/useCart';
import ProductCard, { type PartData } from '@/components/catalog/ProductCard';
import { available, orderable, unitPrice } from '@/lib/pricing';
import { origin } from '@/lib/parts/origin';
import { fullName, slug } from '@/lib/parts/naming';
import { AskSales } from '@/components/sales/Storefront';
import RequestButton from '@/components/shop/RequestButton';
import { WatchButton } from '@/components/shop/StockWatch';
import { useToast } from '@/components/ui/ToastProvider';
import ImageLightbox from '@/components/ui/ImageLightbox';
import ProductDetailLoadingScreen from '@/components/product/ProductDetailLoadingScreen';

const AvailabilityBadge: React.FC<{ availability: Availability }> = ({ availability }) => {
  const baseClasses = 'px-2 sm:px-3 py-1 text-[10px] sm:text-xs font-semibold rounded-md tracking-wide';
  switch (availability) {
    case Availability.Available:
      return <div className={`${baseClasses} bg-emerald-950 text-emerald-300`}>Dostupno odmah</div>;
    case Availability.FifteenDays:
      return <div className={`${baseClasses} bg-brand text-black`}>Rok isporuke 15 dana</div>;
    case Availability.OnRequest:
      return <div className={`${baseClasses} bg-zinc-700`}>Dostupnost po dogovoru</div>;
    default:
      return null;
  }
};

type RecentlyViewedProduct = Pick<
  SparePart,
  'id' | 'name' | 'brand' | 'model' | 'imageUrl' | 'priceWithVAT' | 'discount' | 'thumbUrl' | 'blurData'
> & {
  currency: string;
};


export type PartRecord = Record<string, unknown> & { id: number; title: string };

function toSparePart(data: PartRecord): SparePart {
  return {
    id: data.id,
    name: data.title,
    currency: typeof data.currency === 'string' ? data.currency : 'BAM',
    brand: typeof data.brand === 'string' ? data.brand : '',
    model: typeof data.model === 'string' ? data.model : '',
    catalogNumber: String(data.catalogNumber || data.sku || ''),
    application: typeof data.application === 'string' ? data.application : '',
    delivery: data.delivery === 'available'
      ? Availability.Available
      : data.delivery === '15_days'
        ? Availability.FifteenDays
        : Availability.OnRequest,
    priceWithoutVAT: parseFloat(String(data.priceWithoutVAT ?? data.price ?? 0)),
    priceWithVAT: parseFloat(String(data.priceWithVAT ?? data.price ?? 0)),
    discount: parseFloat(String(data.discount ?? 0)),
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    thumbUrl: typeof data.thumbUrl === 'string' ? data.thumbUrl : undefined,
    blurData: typeof data.blurData === 'string' ? data.blurData : undefined,
    images: Array.isArray(data.images)
      ? data.images
          .filter((image): image is { url?: unknown; thumbUrl?: unknown; blurData?: unknown } => typeof image === 'object' && image !== null)
          .map((image) => ({
            url: typeof image.url === 'string' ? image.url : '',
            thumbUrl: typeof image.thumbUrl === 'string' ? image.thumbUrl : undefined,
            blurData: typeof image.blurData === 'string' ? image.blurData : undefined,
          }))
          .filter((image) => image.url)
      : undefined,
    technicalSpecs: {
      spec1: typeof data.spec1 === 'string' ? data.spec1 : '',
      spec2: typeof data.spec2 === 'string' ? data.spec2 : '',
      spec3: typeof data.spec3 === 'string' ? data.spec3 : '',
      spec4: typeof data.spec4 === 'string' ? data.spec4 : '',
      spec5: typeof data.spec5 === 'string' ? data.spec5 : '',
      spec6: typeof data.spec6 === 'string' ? data.spec6 : '',
      spec7: typeof data.spec7 === 'string' ? data.spec7 : '',
    },
    stock: typeof data.stock === 'number' ? data.stock : 0,
  };
}

export default function ProductView({ id: productId, initial, manual }: { id: number; initial?: PartRecord; manual?: [label: string, href: string] }) {
  const router = useRouter();
  const toast = useToast();

  const [activePage, setActivePage] = useState<Page>('productDetail');
  const { cartItemCount, addToCart, cartItems, isLoaded } = useCart();
  const [originLabel,setOriginLabel] = useState(() => origin(typeof initial?.specJson === 'string' ? initial.specJson : undefined));
  const [product, setProduct] = useState<SparePart | null>(() => initial ? toSparePart(initial) : null);
  const [isLoading, setIsLoading] = useState(!initial);
  const [recommendations, setRecommendations] = useState<(PartData & {reason:string})[]>([]);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedBlur, setSelectedBlur] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const mainImageUrl = selectedImage || product?.imageUrl || product?.thumbUrl;
  const mainBlur = selectedBlur || product?.blurData || undefined;

  const allLightboxImages = product
    ? [
        {
          url: product.imageUrl || product.thumbUrl || '',
          thumbUrl: product.thumbUrl,
          blurData: product.blurData,
        },
        ...(product.images || []).map((img) => ({ url: img.url, thumbUrl: img.thumbUrl, blurData: img.blurData })),
      ].filter(image => image.url)
    : [];

  useEffect(() => {
    let isActive = true;
    const controller = new AbortController();

    const loadProduct = async () => {
      try {
        const response = await fetch(`/api/parts/${productId}`, { signal: controller.signal });

        if (response.status === 404 && isActive) setProduct(null);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json() as PartRecord;
        if (typeof data.id !== 'number' || typeof data.title !== 'string') {
          throw new Error('Neispravan odgovor za proizvod');
        }

        const sparePart = toSparePart(data);

        if (!isActive) {
          return;
        }

        setProduct(sparePart);
        setOriginLabel(origin(typeof data.specJson === 'string' ? data.specJson : undefined));
        fetch(`/api/related?partId=${productId}`, {signal:controller.signal})
          .then(res => res.ok ? res.json() : [])
          .then(items => { if (isActive && Array.isArray(items)) setRecommendations(items); })
          .catch(() => { /* Related parts never block the product page. */ });
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        if (!isActive) {
          return;
        }
        // Keep the part that came with the page when only the refresh failed.
        console.error('Error loading product:', error);
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void loadProduct();
    return () => {
      isActive = false;
      controller.abort();
    };
  }, [productId]);

  useEffect(() => {
    if (product && typeof window !== 'undefined') {
      const key = 'japanStrojRecentlyViewed';
      try {
        const currentStr = localStorage.getItem(key);
        const current = (currentStr ? JSON.parse(currentStr) : []) as RecentlyViewedProduct[];
        const slimProduct: RecentlyViewedProduct = {
          id: product.id,
          name: product.name,
          brand: product.brand,
          model: product.model,
          imageUrl: product.imageUrl,
          priceWithVAT: product.priceWithVAT,
          discount: product.discount,
          thumbUrl: product.thumbUrl,
          blurData: product.blurData,
          currency: product.currency || 'BAM',
        };
        const updated = [slimProduct, ...current.filter((p) => p.id !== product.id)].slice(0, 4);
        localStorage.setItem(key, JSON.stringify(updated));
      } catch (e) {
        console.error('Error saving recently viewed:', e);
      }
    }
  }, [product]);

  useEffect(() => {
    if (!product || initial) return; // The server already named the page.
    // document.title reads back with whitespace collapsed, and so does fullName(). Otherwise apply() never settles.
    const title = `${fullName({ ...product, title: product.name })} | JapanStroj`;
    const apply = () => { if (document.title !== title) document.title = title; };
    apply();
    // The route metadata can stream in after the part has loaded and overwrite the title.
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [product, initial]);

  const handleAddToCart = () => {
    if (!product) return;

    addToCart(product);
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
    }, 2000);
    toast.success('Dodano u košaricu', `${product.name} je dodan.`);
  };

  const handleShareToggle = () => {
    setShareMenuOpen((prev) => !prev);
  };

  const handleCopyLink = () => {
    const productUrl = typeof window !== 'undefined' ? window.location.href : '';
    if (!productUrl) return;
    navigator.clipboard.writeText(productUrl).then(() => {
      setLinkCopied(true);
      setTimeout(() => {
        setLinkCopied(false);
        setShareMenuOpen(false);
      }, 2000);
    });
  };

  const productUrl = typeof window !== 'undefined' ? window.location.href : '';
  const priceAfterDiscount = product ? unitPrice(product) : 0;
  const inCart = cartItems.find(item => item.part.id === productId)?.quantity ?? 0;
  const inStock = product && available(product) > 0;
  const atLimit = product && inCart >= available(product);
  const description = product && [product.name, product.brand, product.model, product.catalogNumber].filter(Boolean).join(' · ');
  const shareMessage = encodeURIComponent([product?.name,product?.catalogNumber,
    priceAfterDiscount ? `${priceAfterDiscount.toFixed(2)} ${product?.currency}` : 'Cijena na upit',productUrl].filter(Boolean).join(' · '));
  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productUrl)}`;

  if (isLoading) {
    return <ProductDetailLoadingScreen />;
  }

  if (!product) {
    return (
      <div className="bg-shell text-neutral-100 min-h-screen flex flex-col">
        <Header activePage={activePage} setActivePage={setActivePage} cartItemCount={cartItemCount} />
        <main className="wrap flex flex-1 flex-col justify-center py-14 sm:py-20">
          <p className="eyebrow mb-3">Katalog</p>
          <h1 className="page-title">Proizvod nije pronađen</h1>
          <p className="mt-4 max-w-[46ch] text-neutral-300">Dio je možda uklonjen iz ponude. Potražite ga po nazivu ili kataloškom broju, ili nas pitajte.</p>
          <SearchForm />
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={() => {
                setActivePage('catalog');
                router.push('/catalog');
              }}
              className="action action-outline"
            >
              Povratak na katalog
            </button>
            <Link href="/contact" className="action action-outline">Kontakt</Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="bg-shell text-neutral-100 min-h-screen flex flex-col">
      <Header activePage={activePage} setActivePage={setActivePage} cartItemCount={cartItemCount} />
      <main className="flex-grow">
        <div className="wrap pb-12 pt-5 sm:pt-8">
          <div>
            <button
              type="button"
              data-testid="back-to-catalog"
              onClick={() => {
                setActivePage('catalog');
                router.push('/catalog');
              }}
              className="action action-outline mb-5 px-3"
            >
              <ArrowLeftIcon className="size-4 text-brand" /> Nazad na katalog
            </button>
            <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 lg:gap-12">
              {/* Product Image & Gallery */}
              <div className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-white">
                  <PartImage src={mainImageUrl} alt={product.name} sizes="(max-width: 767px) 100vw, (max-width: 1420px) 45vw, 616px"
                    fallback={selectedImage ? undefined : product.thumbUrl} blurData={mainBlur} priority />
                  <div className="absolute right-3 top-3 z-10">
                    <button
                      onClick={handleShareToggle}
                      className="action action-icon bg-shell/90 text-white hover:bg-brand hover:text-black"
                      aria-label="Podijeli proizvod" aria-expanded={shareMenuOpen}
                      onKeyDown={e => { if (e.key === 'Escape') setShareMenuOpen(false); }}
                    >
                      <ShareIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                    {shareMenuOpen && (
                      <div className="absolute top-full right-0 mt-2 sm:mt-3 w-52 rounded-xl border border-white/15 bg-panel py-1 shadow-[0_25px_60px_-20px_rgba(0,0,0,0.9)] z-20 overflow-hidden">
                        <a
                          href={facebookShareUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-h-11 items-center px-4 text-sm text-neutral-200 transition-colors hover:bg-white/5 active:bg-white/10"
                          onClick={() => setShareMenuOpen(false)}
                        >
                          <FacebookIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3" /> Facebook
                        </a>
                        <a
                          href={`https://wa.me/?text=${shareMessage}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-h-11 items-center px-4 text-sm text-neutral-200 transition-colors hover:bg-white/5 active:bg-white/10"
                          onClick={() => setShareMenuOpen(false)}
                        >
                          <WhatsAppIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3" /> WhatsApp
                        </a>
                        <button
                          onClick={handleCopyLink}
                          className="w-full text-left flex min-h-11 items-center px-4 text-sm text-neutral-200 transition-colors hover:bg-white/5 active:bg-white/10"
                        >
                          <CopyIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3" /> {linkCopied ? 'Kopirano!' : 'Kopiraj link'}
                        </button>
                      </div>
                    )}
                  </div>
                  {mainImageUrl && (<>
                  <div className="absolute bottom-3 left-3 pointer-events-none">
                    <div className="bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg border border-white/10 flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5 text-neutral-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                      </svg>
                      <span className="text-[10px] font-bold text-neutral-300 uppercase tracking-wider">Povećaj sliku</span>
                    </div>
                  </div>
                  {/* Click Overlay */}
                  <button
                    onClick={() => {
                      const idx = allLightboxImages.findIndex(img => img.url === mainImageUrl);
                      setLightboxIndex(idx >= 0 ? idx : 0);
                      setLightboxOpen(true);
                    }}
                    className="absolute inset-0 w-full h-full cursor-zoom-in focus-visible:outline-offset-[-4px]"
                    aria-label="Povećaj sliku"
                  />
                  </>)}
                </div>

                {/* Gallery Thumbnails */}
                {product.images && product.images.length > 0 && (
                  <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                    <button
                      onClick={() => { setSelectedImage(null); setSelectedBlur(null); }}
                      aria-pressed={!selectedImage}
                      className={`relative size-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white transition-colors sm:size-20 ${!selectedImage ? 'border-brand' : 'border-transparent'}`}
                    >
                      <PartImage src={product.thumbUrl} fallback={product.imageUrl} alt="Glavna slika" sizes="80px" />
                    </button>
                    {product.images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => { setSelectedImage(img.url); setSelectedBlur(img.blurData || null); }}
                        aria-pressed={selectedImage === img.url}
                        className={`relative size-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white transition-colors sm:size-20 ${selectedImage === img.url ? 'border-brand' : 'border-transparent'}`}
                      >
                        <PartImage src={img.thumbUrl} fallback={img.url} alt={`Slika ${idx + 2}`} sizes="80px" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="min-w-0 space-y-5 [overflow-wrap:anywhere] lg:pt-2">
                <div>
                  {(product.brand || product.model) && (
                    <p className="eyebrow mb-3">
                      {product.brand && <Link href={`/dijelovi/${slug(product.brand)}`} className="hover:text-white">{product.brand}</Link>}
                      {product.brand && product.model && ' · '}
                      {product.brand && product.model ? <Link href={`/dijelovi/${slug(product.brand)}/${slug(product.model)}`} className="hover:text-white">{product.model}</Link> : product.model}
                    </p>
                  )}
                  <h1 className="mb-4 text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">{product.name}</h1>
                  <div className="flex flex-wrap items-center gap-2">
                    {originLabel && <span className="rounded bg-white/10 px-3 py-1 text-xs">{originLabel}</span>}
                    {inStock ? <AvailabilityBadge availability={product.delivery} /> : <span className="text-sm text-orange-300">Nema na stanju</span>}
                    {inStock && <span className="text-sm text-neutral-300">{available(product)} kom. na stanju</span>}
                  </div>
                </div>

                <dl className="divide-y divide-white/10 text-sm">
                  {product.catalogNumber && (
                    <div className="flex flex-wrap justify-between gap-2 py-3">
                      <dt className="text-neutral-400">Kataloški broj</dt>
                      <dd className="select-all font-semibold">{product.catalogNumber}</dd>
                    </div>
                  )}
                  {product.application && (
                    <div className="flex flex-wrap justify-between gap-2 py-3">
                      <dt className="text-neutral-400">Primjena</dt>
                      <dd className="font-semibold">{product.application}</dd>
                    </div>
                  )}
                </dl>

                <div className="rounded-xl border border-white/10 bg-panel p-4 sm:p-6">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                    <strong className="text-3xl font-bold tracking-tight text-white">{priceAfterDiscount ? `${priceAfterDiscount.toFixed(2)} ${product.currency}` : 'Cijena na upit'}</strong>
                    {product.discount > 0 && (
                      <>
                        <del className="text-sm text-neutral-400">{product.priceWithVAT.toFixed(2)} {product.currency}</del>
                        <span className="rounded bg-orange-400/10 px-2 py-1 text-sm font-bold text-orange-300">−{product.discount}%</span>
                      </>
                    )}
                  </div>
                  {priceAfterDiscount > 0 && <p className="mt-2 text-xs text-neutral-300 sm:text-sm">PDV uključen</p>}
                  {product.priceWithoutVAT > 0 && <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
                    {product.discount > 0 ? 'Prije popusta bez PDV-a' : 'Bez PDV-a'} {product.priceWithoutVAT.toFixed(2)} {product.currency}
                  </p>}
                  <div className="mt-5 max-lg:fixed max-lg:inset-x-0 above-tabbar max-lg:z-40 max-lg:flex max-lg:items-center max-lg:gap-3 max-lg:border-t max-lg:border-white/10 max-lg:bg-shell max-lg:px-4 max-lg:py-2 sm:max-lg:px-[5%]">
                    {inStock && orderable(product) && <strong className="shrink-0 text-sm tabular-nums lg:hidden">{priceAfterDiscount.toFixed(2)} BAM</strong>}
                    {!inStock || !orderable(product) ?
                      <RequestButton primary stock={!inStock} description={description || product.name} partId={product.id} className="w-full" />
                    : atLimit && !isAdded ?
                      <Link className="action action-primary w-full" href="/cart">Pogledaj košaricu</Link>
                    : <Button data-testid="product-add-to-cart" onClick={handleAddToCart} disabled={isAdded || !isLoaded}
                        variant={isAdded ? 'success' : 'primary'} className="w-full px-1.5 max-[360px]:text-xs lg:min-h-[52px] lg:text-base">
                        {isAdded ? <><CheckIcon className="size-5" /> Dodano u košaricu</> :
                          <><CartIcon className="size-5" /> Dodaj u košaricu</>}
                      </Button>}
                  </div>
                  {manual && <Link href={manual[1]} className="action action-outline mt-2 w-full">{manual[0]}</Link>}
                  <AskSales product={{id:product.id,name:product.name,catalogNumber:product.catalogNumber}} />
                  {!inStock && <WatchButton id={product.id} />}
                  {(!inStock || orderable(product)) && <RequestButton description={description || product.name} partId={product.id} className="mt-2 w-full" />}
                </div>
              </div>
            </div>

            {Object.values(product.technicalSpecs).some(Boolean) && (
            <div className="mt-10 sm:mt-14">
              <h2 className="section-title mb-5">Tehnička specifikacija</h2>
              <ul className="grid overflow-hidden rounded-xl border border-white/10 bg-panel md:grid-cols-2 md:gap-x-8 md:px-6">
                {Object.entries(product.technicalSpecs).filter(([, value]) => value).map(([key, value]) => {
                  // Specs are free text. Many are written as "Prečnik: 94 mm".
                  const [, name, rest] = value.match(/^([^:]{2,40}):\s*(\S.*)$/) ?? [];
                  return (
                    <li key={key} className="-mt-px flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-white/10 px-4 py-3.5 text-sm [overflow-wrap:anywhere] sm:text-base md:px-0">
                      {name ? <><span className="text-neutral-400">{name}</span><span className="font-semibold text-white">{rest}</span></> : <span className="text-white">{value}</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
            )}

            {recommendations.length > 0 && (
              <section className="mt-10 sm:mt-14">
                <h2 className="section-title">Povezani dijelovi</h2>
                <p className="mb-5 mt-2 text-sm text-neutral-300">Provjerite odgovara li kataloški broj vašem stroju.</p>
                <div className="scrollbar-hide -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0">
                  {recommendations.map((item,index) => (
                    <div className="grid w-[68%] shrink-0 snap-start grid-rows-[auto_1fr] gap-2 sm:w-auto" key={item.id}>
                      <span className="text-xs font-semibold uppercase tracking-wide text-orange-300">{item.reason}</span>
                      <ProductCard part={item} cardIndex={index} />
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </main>
      <Footer />
      <div className="h-16 bg-[#0b0d0e] lg:hidden" />

      {lightboxOpen && (
        <ImageLightbox 
          images={allLightboxImages}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  );
}
