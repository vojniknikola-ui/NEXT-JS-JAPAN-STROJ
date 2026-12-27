import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FilterIcon, XIcon } from '@/lib/icons';
import Button from '@/components/ui/Button';

interface FilterPanelProps {
  categories: { id: number; name: string }[];
  selectedCategory: number | null;
  setSelectedCategory: (category: number | null) => void;
  availableBrands: string[];
  selectedBrands: string[];
  setSelectedBrands: (brands: string[]) => void;
  selectedAvailability: string[];
  setSelectedAvailability: (availability: string[]) => void;
  priceRange: [number, number];
  setPriceRange: (range: [number, number]) => void;
  priceSliderMax: number;
  showOnlyDiscount: boolean;
  setShowOnlyDiscount: (show: boolean) => void;
  hasActiveFilters: boolean;
  clearFilters: () => void;
}

const availability = [
  { value: 'available', label: 'Dostupno odmah' },
  { value: '15_days', label: 'Isporuka za 15 dana' },
  { value: 'on_request', label: 'Po dogovoru' },
];

function Checklist({ title, options, checked, onChange }: {
  title: string;
  options: { value: string; label: string }[];
  checked: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <fieldset className="py-4">
      <legend className="float-left mb-2 w-full font-bold">{title}</legend>
      <div className="clear-both max-h-56 overflow-auto">
        {options.map(({ value, label }) => (
          <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 px-1.5 text-neutral-300 hover:text-white lg:min-h-9">
            <input type="checkbox" checked={checked.includes(value)} className="size-4 shrink-0 accent-brand"
              onChange={e => onChange(e.target.checked ? [...checked, value] : checked.filter(item => item !== value))} />
            <span className="[overflow-wrap:anywhere]">{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function FilterPanel({
  categories, selectedCategory, setSelectedCategory, availableBrands, selectedBrands, setSelectedBrands,
  selectedAvailability, setSelectedAvailability, priceRange, setPriceRange, priceSliderMax,
  showOnlyDiscount, setShowOnlyDiscount, hasActiveFilters, clearFilters,
}: FilterPanelProps) {
  return (
    <div className="divide-y divide-white/10 text-sm text-white">
      <div className="space-y-1 pb-4">
        <h3 className="mb-3 font-bold">Kategorije</h3>
        {[{ id: null, name: 'Sve kategorije' }, ...categories].map(({ id, name }) => (
          <button key={id ?? 'all'} onClick={() => setSelectedCategory(id)} aria-pressed={selectedCategory === id}
            className="min-h-11 w-full rounded-lg px-3 py-2 text-left text-neutral-300 transition-colors hover:bg-white/5 aria-pressed:bg-brand/15 aria-pressed:font-bold aria-pressed:text-orange-300 lg:min-h-10">
            {name}
          </button>
        ))}
      </div>
      {availableBrands.length > 0 && (
        <Checklist title="Brend" options={availableBrands.map(value => ({ label: value, value }))}
          checked={selectedBrands} onChange={setSelectedBrands} />
      )}
      <Checklist title="Dostupnost" options={availability} checked={selectedAvailability} onChange={setSelectedAvailability} />
      <label className="block py-4">
        <span className="flex flex-wrap justify-between gap-1 font-bold">
          Cijena do <span className="tabular-nums text-brand">{priceRange[1]} BAM</span>
        </span>
        <input type="range" min="0" max={priceSliderMax} step="50" value={priceRange[1]}
          onChange={e => setPriceRange([priceRange[0], Number(e.target.value)])}
          className="mt-2 h-8 w-full cursor-pointer accent-brand" aria-label="Najviša cijena u BAM" />
      </label>
      <label className="flex min-h-12 cursor-pointer items-center gap-3 px-1.5 pt-2 font-semibold">
        <input type="checkbox" checked={showOnlyDiscount} onChange={e => setShowOnlyDiscount(e.target.checked)}
          className="size-4 accent-brand" />
        Samo s popustom
      </label>
      {hasActiveFilters && (
        <div className="pt-4">
          <Button variant="outline" className="w-full" onClick={clearFilters}>Poništi filtere</Button>
        </div>
      )}
    </div>
  );
}

export function MobileFilters({ children, count }: { children: ReactNode; count: number }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const panel = drawer.current!;
    const desktop = window.matchMedia('(min-width: 64rem)');
    const close = () => { if (desktop.matches) panel.close(); };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    desktop.addEventListener('change', close);
    return () => {
      desktop.removeEventListener('change', close);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <Button variant="outline" className="px-3 lg:hidden" data-testid="catalog-mobile-filters-open"
        onClick={() => { drawer.current?.showModal(); setOpen(true); }} aria-haspopup="dialog">
        <FilterIcon className="size-4" /> Filteri{count ? ` (${count})` : ''}
      </Button>
      <dialog ref={drawer} aria-labelledby="mobile-filter-title" onClose={() => setOpen(false)}
        onClick={e => { if (e.target === drawer.current) drawer.current?.close(); }}
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(24rem,94vw)] max-w-none bg-panel text-white backdrop:bg-black/70">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
            <h2 className="text-lg font-bold" id="mobile-filter-title">Filteri</h2>
            <button className="action action-outline action-icon" aria-label="Zatvori filtere"
              data-testid="catalog-mobile-filters-close" onClick={() => drawer.current?.close()}>
              <XIcon className="size-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{open && children}</div>
          <div className="border-t border-white/10 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <Button className="w-full" onClick={() => drawer.current?.close()}>Prikaži rezultate</Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
