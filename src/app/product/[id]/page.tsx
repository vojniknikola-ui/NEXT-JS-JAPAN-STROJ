'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import PartImage from '@/components/catalog/PartImage';
import Button from '@/components/ui/Button';
import { useParams, useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Page, SparePart, Availability } from '@/types';
import { ArrowLeftIcon, ShareIcon, FacebookIcon, CopyIcon, CheckIcon, CartIcon, WhatsAppIcon } from '@/lib/icons';
import { useCart } from '@/lib/hooks/useCart';
import { useSpareParts } from '@/lib/hooks/useSpareParts';
import { useToast } from '@/components/ui/ToastProvider';
import ImageLightbox from '@/components/ui/ImageLightbox';
import ProductDetailLoadingScreen from '@/components/product/ProductDetailLoadingScreen';

const AvailabilityBadge: React.FC<{ availability: Availability }> = ({ availability }) => {
  const baseClasses = 'px-2 sm:px-3 py-1 text-[10px] sm:text-xs font-semibold rounded-md tracking-wide';
  switch (availability) {
    case Availability.Available:
      return <div className={`${baseClasses} bg-emerald-950 text-emerald-300`}>Dostupno odmah</div>;
    case Availability.FifteenDays:
      return <div className={`${baseClasses} bg-[#ff6b00] text-black`}>Rok isporuke 15 dana</div>;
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



export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const toast = useToast();
  const productId = parseInt(params.id as string);

  const [activePage, setActivePage] = useState<Page>('productDetail');
  const { cartItemCount, addToCart } = useCart();
  const { getRecommendations } = useSpareParts();
  const [product, setProduct] = useState<SparePart | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<SparePart[]>([]);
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
    setIsLoading(true);
    setSelectedImage(null);
    setSelectedBlur(null);

    if (!Number.isFinite(productId) || productId <= 0) {
      if (isActive) {
        setProduct(null);
        setRecommendations([]);
        setIsLoading(false);
      }
      return;
    }

    const controller = new AbortController();

    const loadProduct = async () => {
      try {
        const response = await fetch(`/api/parts/${productId}`, { signal: controller.signal });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json() as Record<string, unknown>;
        if (typeof data.id !== 'number' || typeof data.title !== 'string') {
          throw new Error('Neispravan odgovor za proizvod');
        }

        const sparePart: SparePart = {
          id: data.id,
          name: data.title,
          brand: typeof data.brand === 'string' ? data.brand : '',
          model: typeof data.model === 'string' ? data.model : '',
          catalogNumber: typeof data.catalogNumber === 'string' ? data.catalogNumber : '',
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

        if (!isActive) {
          return;
        }

        setProduct(sparePart);
        setRecommendations(getRecommendations(sparePart, 3));
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        if (!isActive) {
          return;
        }
        console.error('Error loading product:', error);
        setProduct(null);
        setRecommendations([]);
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
  }, [productId, getRecommendations]);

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
          currency: 'BAM',
        };
        const updated = [slimProduct, ...current.filter((p) => p.id !== product.id)].slice(0, 4);
        localStorage.setItem(key, JSON.stringify(updated));
      } catch (e) {
        console.error('Error saving recently viewed:', e);
      }
    }
  }, [product]);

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
  const priceAfterDiscount = product ? product.priceWithVAT * (1 - product.discount / 100) : 0;
  const shareMessage = encodeURIComponent(`Pogledaj ${product?.name} (${product?.catalogNumber}) za ${priceAfterDiscount.toFixed(2)} BAM: ${productUrl}`);
  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productUrl)}`;

  if (isLoading) {
    return <ProductDetailLoadingScreen />;
  }

  if (!product) {
    return (
      <div className="bg-shell text-neutral-100 min-h-screen flex flex-col">
        <Header activePage={activePage} setActivePage={setActivePage} cartItemCount={cartItemCount} />
        <main className="flex-grow flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white mb-4">Proizvod nije pronađen</h1>
            <button
              onClick={() => {
                setActivePage('catalog');
                router.push('/catalog');
              }}
              className="action action-primary"
            >
              Povratak na katalog
            </button>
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
          <div className="max-w-6xl mx-auto">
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 md:gap-10 lg:gap-12">
              {/* Product Image & Gallery */}
              <div className="min-w-0 space-y-4">
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-white">
                  <PartImage src={mainImageUrl} alt={product.name} sizes="(max-width: 1024px) 100vw, 552px"
                    fallback={selectedImage ? undefined : product.thumbUrl} blurData={mainBlur} priority />
                  <div className="absolute right-3 top-3 z-10">
                    <button
                      onClick={handleShareToggle}
                      className="action action-icon bg-shell/90 text-white hover:bg-brand hover:text-black"
                      aria-label="Podijeli proizvod" aria-expanded={shareMenuOpen}
                    >
                      <ShareIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                    {shareMenuOpen && (
                      <div className="absolute top-full right-0 mt-2 sm:mt-3 w-48 sm:w-52 bg-[#101010] border border-white/10 rounded-lg sm:rounded-xl shadow-[0_25px_60px_-20px_rgba(0,0,0,0.9)] z-20 overflow-hidden">
                        <a
                          href={facebookShareUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center px-3 sm:px-4 py-2 text-xs sm:text-sm text-neutral-200 active:bg-white/5 transition-colors touch-manipulation"
                          onClick={() => setShareMenuOpen(false)}
                        >
                          <FacebookIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3" /> Facebook
                        </a>
                        <a
                          href={`https://wa.me/?text=${shareMessage}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center px-3 sm:px-4 py-2 text-xs sm:text-sm text-neutral-200 active:bg-white/5 transition-colors touch-manipulation"
                          onClick={() => setShareMenuOpen(false)}
                        >
                          <WhatsAppIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3" /> WhatsApp
                        </a>
                        <button
                          onClick={handleCopyLink}
                          className="w-full text-left flex items-center px-3 sm:px-4 py-2 text-xs sm:text-sm text-neutral-200 active:bg-white/5 transition-colors touch-manipulation"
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
                      className={`relative w-20 h-20 rounded-lg bg-white overflow-hidden flex-shrink-0 border-2 transition-all ${!selectedImage ? 'border-[#ff6b00]' : 'border-transparent'}`}
                    >
                      <PartImage src={product.thumbUrl} fallback={product.imageUrl} alt="Glavna slika" sizes="80px" />
                    </button>
                    {product.images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => { setSelectedImage(img.url); setSelectedBlur(img.blurData || null); }}
                        className={`relative w-20 h-20 rounded-lg bg-white overflow-hidden flex-shrink-0 border-2 transition-all ${selectedImage === img.url ? 'border-[#ff6b00]' : 'border-transparent'}`}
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
                    <p className="eyebrow mb-3">{[product.brand, product.model].filter(Boolean).join(' · ')}</p>
                  )}
                  <h1 className="mb-4 text-2xl font-bold leading-tight tracking-tight text-white sm:text-4xl">{product.name}</h1>
                  <AvailabilityBadge availability={product.delivery} />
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
                    <strong className="text-3xl font-bold tracking-tight text-white">{priceAfterDiscount.toFixed(2)} BAM</strong>
                    {product.discount > 0 && (
                      <>
                        <del className="text-sm text-neutral-400">{product.priceWithVAT.toFixed(2)} BAM</del>
                        <span className="rounded bg-orange-400/10 px-2 py-1 text-sm font-bold text-orange-300">−{product.discount}%</span>
                      </>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-neutral-300 sm:text-sm">PDV uključen</p>
                  <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
                    {product.discount > 0 ? 'Prije popusta bez PDV-a' : 'Bez PDV-a'} {product.priceWithoutVAT.toFixed(2)} BAM
                  </p>
                  <Button data-testid="product-add-to-cart" onClick={handleAddToCart} disabled={isAdded}
                    variant={isAdded ? 'success' : 'primary'} size="lg" className="mt-5 w-full px-2">
                    {isAdded ? <><CheckIcon className="size-5" /> Dodano u košaricu</> :
                      <><CartIcon className="size-5" /> Dodaj u košaricu</>}
                  </Button>
                </div>
              </div>
            </div>

            {Object.values(product.technicalSpecs).some(Boolean) && (
            <div className="mt-12">
              <h2 className="section-title mb-6">Tehnička specifikacija</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Object.entries(product.technicalSpecs).map(([key, value], index) => (
                  value && (
                    <div key={key} className="bg-panel border border-white/10 rounded-xl p-5 [overflow-wrap:anywhere]">
                      <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wide mb-2">
                        Specifikacija {index + 1}
                      </h3>
                      <p className="text-white">{value}</p>
                    </div>
                  )
                ))}
              </div>
            </div>
            )}

            {/* Recommended Products */}
            {recommendations.length > 0 && (
              <div className="mt-12 sm:mt-16">
                <h2 className="section-title mb-6">Preporučeni proizvodi</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {recommendations.map((recommendedProduct) => (
                    <Link
                      key={recommendedProduct.id}
                      href={`/product/${recommendedProduct.id}`}
                      className="group min-w-0 rounded-xl border border-white/10 bg-panel p-4 transition-colors hover:border-brand"
                    >
                      <div className="relative mb-3 h-44 overflow-hidden rounded-lg bg-white">
                        <PartImage src={recommendedProduct.thumbUrl} fallback={recommendedProduct.imageUrl} alt={recommendedProduct.name}
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          blurData={recommendedProduct.blurData} className="transition-transform group-hover:scale-[1.04]" />
                      </div>

                      <div className="space-y-2">
                        <h3 className="text-sm font-semibold text-white line-clamp-2 group-hover:text-[#ff6b00] transition-colors">
                          {recommendedProduct.name}
                        </h3>
                        <p className="text-xs text-neutral-400">
                          {[recommendedProduct.brand, recommendedProduct.model].filter(Boolean).join(' · ')}
                        </p>

                        {/* Recommendation Reasons */}
                        {recommendedProduct.recommendationReasons && recommendedProduct.recommendationReasons.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {recommendedProduct.recommendationReasons.slice(0, 2).map((reason, idx) => (
                              <span key={idx} className="text-[10px] bg-[#ff6b00]/20 text-[#ff6b00] px-2 py-0.5 rounded-full">
                                {reason}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-[#ff6b00]">
                            {(recommendedProduct.priceWithVAT * (1 - recommendedProduct.discount / 100)).toFixed(2)} BAM
                          </span>
                          {recommendedProduct.discount > 0 && (
                            <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full">
                              -{recommendedProduct.discount}%
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />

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
