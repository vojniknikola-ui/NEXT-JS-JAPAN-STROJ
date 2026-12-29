'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef, useDeferredValue } from 'react';
import { useSearchParams } from 'next/navigation';
import { useBrands } from '@/lib/hooks/useBrands';
import { uniqueBrands } from '@/lib/machines/directory';
import ShopTools from '@/components/shop/ShopTools';
import { AskSales } from '@/components/sales/Storefront';
import RequestButton from '@/components/shop/RequestButton';
import Button from '@/components/ui/Button';
import ProductCard, { type PartData } from '@/components/catalog/ProductCard';
import FilterPanel, { MobileFilters } from '@/components/catalog/FilterPanel';
import SearchBar from '@/components/catalog/SearchBar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Page, SparePart, Availability } from '@/types';
import { CATALOG_PAGE_SIZE } from '@/lib/parts/page';
import { useCart } from '@/lib/hooks/useCart';
import { SearchIcon, XIcon } from '@/lib/icons';
import { useToast } from '@/components/ui/ToastProvider';

interface PartsApiResponse {
  items?: PartData[];
  nextCursor?: string | null;
  hasMore?: boolean;
}

const CATALOG_MAX_PRICE = 10000;
type CatalogSortOption = 'newest' | 'price_asc' | 'price_desc' | 'relevance';

export default function CatalogView({ initial }: { initial?: PartsApiResponse }) {
  const toast = useToast();
  const [activePage, setActivePage] = useState<Page>('catalog');
  const { cartItemCount, addToCart, cartItems, isLoaded } = useCart();
  const [partsData, setPartsData] = useState<PartData[]>(initial?.items ?? []);
  const [categories, setCategories] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);
  const params = useSearchParams();
  const urlQuery = params.get('q') ?? '';
  const [searchQuery, setTypedQuery] = useState(urlQuery);
  // The router reports our own address changes late. Follow the address only when something else changed it.
  const written = useRef<string[]>([urlQuery]);
  useEffect(() => {
    const index = written.current.indexOf(urlQuery);
    if (index >= 0) written.current.splice(0, index);
    else {
      written.current = [urlQuery];
      setTypedQuery(urlQuery);
    }
  }, [urlQuery]);
  const setSearchQuery = (query: string) => {
    written.current.push(query);
    setTypedQuery(query);
    const url = new URL(window.location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url);
  };
  const [sortOption, setSortOption] = useState<CatalogSortOption>('newest');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedAvailability, setSelectedAvailability] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, CATALOG_MAX_PRICE]);
  const [showOnlyDiscount, setShowOnlyDiscount] = useState(false);
  const [retry, setRetry] = useState(0);
  const [addedToCart, setAddedToCart] = useState<Set<number>>(new Set());
  const [nextCursor, setNextCursor] = useState<string | null>(initial?.nextCursor ?? null);
  const [hasMore, setHasMore] = useState(Boolean(initial?.hasMore));
  const firstPageReady = useRef(Boolean(initial));
  const [loadingMore, setLoadingMore] = useState(false);
  const catalogRequest = useRef<AbortController | null>(null);
  const observerTarget = useRef<HTMLDivElement>(null);
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const deferredMinPrice = useDeferredValue(priceRange[0]);
  const deferredMaxPrice = useDeferredValue(priceRange[1]);

  useEffect(() => {
    const controller = new AbortController();

    const fetchCategories = async () => {
      try {
        const categoriesRes = await fetch('/api/categories', { signal: controller.signal });

        if (!categoriesRes.ok) {
          throw new Error(`Greška pri učitavanju kategorija: ${categoriesRes.status}`);
        }

        const cats = await categoriesRes.json();
        setCategories(cats);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        console.error('Error fetching categories:', error);
      }
    };

    void fetchCategories();

    return () => controller.abort();
  }, []);

  const buildCatalogParams = useCallback(
    (cursorValue?: string | null) => {
      const params = new URLSearchParams();
      params.set('status', 'active');
      params.set('limit', String(CATALOG_PAGE_SIZE));

      if (sortOption === 'price_asc') {
        params.set('sort', 'priceWithVAT');
        params.set('order', 'asc');
      } else if (sortOption === 'price_desc') {
        params.set('sort', 'priceWithVAT');
        params.set('order', 'desc');
      } else if (deferredSearchQuery.trim() && (sortOption === 'relevance' || sortOption === 'newest')) {
        params.set('sort', 'relevance');
        params.set('order', 'desc');
      } else {
        params.set('sort', 'id');
        params.set('order', 'desc');
      }

      if (cursorValue) params.set('cursor', cursorValue);
      if (deferredSearchQuery.trim()) params.set('q', deferredSearchQuery.trim());
      if (selectedCategory !== null) params.set('categoryId', String(selectedCategory));
      if (selectedBrands.length) params.set('brand', selectedBrands.join(','));
      if (selectedAvailability.length) params.set('delivery', selectedAvailability.join(','));
      if (showOnlyDiscount) params.set('withDiscount', 'true');

      if (deferredMinPrice > 0) params.set('minPrice', String(deferredMinPrice));
      if (deferredMaxPrice < CATALOG_MAX_PRICE) params.set('maxPrice', String(deferredMaxPrice));

      return params;
    },
    [
      deferredSearchQuery,
      sortOption,
      selectedCategory,
      selectedBrands,
      selectedAvailability,
      showOnlyDiscount,
      deferredMinPrice,
      deferredMaxPrice,
    ]
  );

  const fetchCatalogPage = useCallback(
    async ({
      cursorValue,
      append,
      signal,
    }: {
      cursorValue?: string | null;
      append?: boolean;
      signal?: AbortSignal;
    }) => {
      const params = buildCatalogParams(cursorValue);
      const response = await fetch(`/api/parts?${params.toString()}`, { signal });

      if (!response.ok) {
        throw new Error(`Greška pri učitavanju dijelova: ${response.status}`);
      }

      const payload = (await response.json()) as PartsApiResponse | PartData[];
      if (signal?.aborted) return;
      const items = Array.isArray(payload) ? payload : payload.items ?? [];
      const newNextCursor = Array.isArray(payload) ? null : payload.nextCursor ?? null;
      const newHasMore = Array.isArray(payload) ? false : Boolean(payload.hasMore);

      setPartsData((prev) => {
        const merged = append ? [...prev, ...items] : items;
        const seenIds = new Set<number>();
        return merged.filter((item) => {
          if (seenIds.has(item.id)) return false;
          seenIds.add(item.id);
          return true;
        });
      });
      setNextCursor(newNextCursor);
      setHasMore(newHasMore);
    },
    [buildCatalogParams]
  );

  useEffect(() => {
    const controller = new AbortController();

    catalogRequest.current = controller;
    if (firstPageReady.current) {
      firstPageReady.current = false;
      return () => controller.abort();
    }
    const fetchFirstPage = async () => {
      try {
        setLoading(true);
        setError(null);
        setLoadingMore(false);
        await fetchCatalogPage({ append: false, signal: controller.signal });
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        console.error('Error fetching catalog page:', error);
        setError(error instanceof Error ? error.message : 'Došlo je do greške pri učitavanju podataka');
        setPartsData([]);
        setNextCursor(null);
        setHasMore(false);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchFirstPage();

    return () => controller.abort();
  }, [fetchCatalogPage, retry]);

  const brandsFromCatalog = useBrands();
  const availableBrands = useMemo(() => {
    return uniqueBrands([...brandsFromCatalog, ...selectedBrands, ...partsData.map(part => part.brand || '')]);
  }, [partsData, selectedBrands, brandsFromCatalog]);

  const handleAddToCart = useCallback((part: PartData) => {
    const sparePart: SparePart = {
      id: part.id,
      name: part.title,
      brand: part.brand || '',
      model: part.model || '',
      catalogNumber: part.catalogNumber || part.sku,
      currency: part.currency,
      application: part.application || '',
      delivery: part.delivery === 'available' ? Availability.Available :
               part.delivery === '15_days' ? Availability.FifteenDays :
               Availability.OnRequest,
      priceWithoutVAT: parseFloat(part.priceWithoutVAT || part.price),
      priceWithVAT: parseFloat(part.priceWithVAT || part.price),
      discount: parseFloat(part.discount || '0'),
      imageUrl: part.imageUrl || '',
      thumbUrl: part.thumbUrl || undefined,
      blurData: part.blurData || undefined,
      technicalSpecs: {
        spec1: part.spec1 || '',
        spec2: part.spec2 || '',
        spec3: part.spec3 || '',
        spec4: part.spec4 || '',
        spec5: part.spec5 || '',
        spec6: part.spec6 || '',
        spec7: part.spec7 || '',
      },
      stock: part.stock,
    };

    addToCart(sparePart);
    setAddedToCart(prev => new Set(prev).add(part.id));
    setTimeout(() => {
      setAddedToCart(prev => {
        const newSet = new Set(prev);
        newSet.delete(part.id);
        return newSet;
      });
    }, 2000);
    toast.success('Dodano u košaricu', `${part.title} je dodan.`);
  }, [addToCart, toast]);

  const clearFilters = () => {
    setSearchQuery('');
    setSortOption('newest');
    setSelectedCategory(null);
    setSelectedBrands([]);
    setSelectedAvailability([]);
    setShowOnlyDiscount(false);
    setPriceRange([0, CATALOG_MAX_PRICE]);
  };

  const hasActiveFilters =
    searchQuery ||
    selectedCategory !== null ||
    selectedBrands.length > 0 ||
    selectedAvailability.length > 0 ||
    showOnlyDiscount ||
    priceRange[1] !== CATALOG_MAX_PRICE ||
    sortOption !== 'newest';

  const loadMore = useCallback(async () => {
    const signal = catalogRequest.current?.signal;
    if (loading || loadingMore || !hasMore || !nextCursor || !signal || signal.aborted) return;
    setLoadingMore(true);
    try {
      await fetchCatalogPage({ cursorValue: nextCursor, append: true, signal });
    } catch (error) {
      if (signal.aborted) return;
      console.error('Error loading next catalog page:', error);
      toast.error('Učitavanje nije uspjelo', 'Pokušajte ponovo.');
    } finally {
      if (!signal.aborted) setLoadingMore(false);
    }
  }, [loading, loadingMore, hasMore, nextCursor, fetchCatalogPage, toast]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading && !loadingMore) {
          void loadMore();
        }
      },
      { rootMargin: '450px 0px', threshold: 0.01 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, loading, loadingMore, loadMore]);

  const filterCount = selectedBrands.length + selectedAvailability.length + Number(selectedCategory !== null)
    + Number(showOnlyDiscount) + Number(priceRange[1] !== CATALOG_MAX_PRICE);
  const filters = (
    <FilterPanel
      categories={categories}
      selectedCategory={selectedCategory}
      setSelectedCategory={setSelectedCategory}
      availableBrands={availableBrands}
      selectedBrands={selectedBrands}
      setSelectedBrands={setSelectedBrands}
      selectedAvailability={selectedAvailability}
      setSelectedAvailability={setSelectedAvailability}
      priceRange={priceRange}
      setPriceRange={setPriceRange}
      priceSliderMax={CATALOG_MAX_PRICE}
      showOnlyDiscount={showOnlyDiscount}
      setShowOnlyDiscount={setShowOnlyDiscount}
      hasActiveFilters={Boolean(hasActiveFilters)}
      clearFilters={clearFilters}
    />
  );

  return (
    <div className="flex min-h-screen flex-col bg-shell text-neutral-100">
      <Header activePage={activePage} setActivePage={setActivePage} cartItemCount={cartItemCount} />
      <main className="wrap flex-1 pb-12 pt-6 sm:py-10">
        <div className="mb-6 flex flex-col gap-5 sm:mb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow mb-3">Katalog</p>
            <h1 data-testid="catalog-title" className="page-title">Rezervni dijelovi</h1>
          </div>
          <div className="lg:w-[49%]">
            <SearchBar results={loading || deferredSearchQuery !== searchQuery ? [] : partsData} searchQuery={searchQuery} setSearchQuery={setSearchQuery} />
          </div>
        </div>
        <ShopTools query={searchQuery} />
        <div className="flex items-start gap-6 xl:gap-8">
          <aside data-testid="catalog-filters-panel" aria-label="Filteri kataloga"
            className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] w-[24%] max-w-[285px] shrink-0 overflow-y-auto rounded-xl border border-white/10 bg-panel p-5 lg:block">
            {filters}
          </aside>
          <div className="min-w-0 flex-1">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <MobileFilters count={filterCount}>{filters}</MobileFilters>
              <p className="hidden text-sm text-neutral-300 sm:block" role="status">
                {loading ? 'Učitavanje…' : `Prikazano ${partsData.length}${hasMore ? '+' : ''} rezultata`}
              </p>
              <label className="flex items-center gap-3 text-sm text-neutral-300">
                <span className="max-lg:sr-only">Sortiranje</span>
                <select id="catalog-sort" value={sortOption}
                  onChange={(e) => setSortOption(e.target.value as CatalogSortOption)}
                  className="min-h-11 max-w-[46vw] rounded-lg border border-white/15 bg-panel px-2 text-[13px] font-semibold text-white hover:border-brand sm:px-4 sm:text-sm">
                  <option value="newest">{searchQuery.trim() ? 'Najrelevantnije' : 'Najnoviji'}</option>
                  <option value="price_asc">Cijena rastuće</option>
                  <option value="price_desc">Cijena opadajuće</option>
                  <option value="relevance" disabled={!searchQuery.trim()}>Relevantnost</option>
                </select>
              </label>
            </div>
            {hasActiveFilters && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {selectedBrands.map(brand => (
                  <button key={brand} onClick={() => setSelectedBrands(selectedBrands.filter(value => value !== brand))}
                    aria-label={`Ukloni brend ${brand}`} className="action action-outline min-h-10 max-w-full px-3 py-1.5 text-xs">
                    <span className="truncate">{brand}</span> <XIcon className="size-4" />
                  </button>
                ))}
                <button data-testid="catalog-clear-filters" onClick={clearFilters}
                  className="action min-h-10 px-1 py-1.5 text-[13px] text-orange-300 hover:text-brand">
                  <XIcon className="size-4" /> Poništi sve
                </button>
              </div>
            )}

            {error ? (
              <div className="rounded-xl border border-white/10 bg-panel px-4 py-16 text-center" role="alert">
                <h2 className="mb-2 text-xl font-bold">Greška pri učitavanju</h2>
                <p className="mb-6 text-sm text-neutral-300">Trenutno ne možemo prikazati dijelove.</p>
                <Button onClick={() => setRetry(value => value + 1)}>Pokušaj ponovo</Button>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-1 gap-3 min-[350px]:grid-cols-2 lg:grid-cols-3" role="status">
                <span className="sr-only">Učitavanje kataloga…</span>
                {Array.from({ length: 6 }, (_, index) => (
                  <div key={index} className="aspect-[2/3] animate-pulse rounded-xl bg-panel" />
                ))}
              </div>
            ) : partsData.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-panel px-4 py-14 text-center">
                <SearchIcon className="mx-auto mb-4 size-8 text-brand" />
                <h2 className="mb-2 text-xl font-bold">Nema rezultata</h2>
                <p className="mb-6 text-sm text-neutral-300">Promijenite pojam za pretragu ili uklonite neki od filtera.</p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Button onClick={clearFilters}>Prikaži sve dijelove</Button>
                  <AskSales query={searchQuery} />
                  <RequestButton description={searchQuery} />
                </div>
              </div>
            ) : (
              <>
                <div data-testid="catalog-grid" className="grid grid-cols-1 gap-2.5 min-[350px]:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                  {partsData.map((part, index) => (
                    <ProductCard key={part.id} part={part} onAddToCart={handleAddToCart}
                      quantity={cartItems.find(entry => entry.part.id === part.id)?.quantity ?? 0} ready={isLoaded}
                      isAdded={addedToCart.has(part.id)} cardIndex={index} />
                  ))}
                </div>
                {hasMore && (
                  <div ref={observerTarget} className="mt-6 text-center">
                    <Button variant="outline" disabled={loadingMore} onClick={() => void loadMore()}>
                      {loadingMore ? 'Učitavanje…' : 'Prikaži još dijelova'}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
