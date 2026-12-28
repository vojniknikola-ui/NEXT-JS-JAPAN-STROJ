import { memo } from 'react';
import Link from 'next/link';
import { ArrowRightIcon, CartIcon, CheckIcon } from '@/lib/icons';
import { available, orderable, unitPrice } from '@/lib/pricing';
import Button from '@/components/ui/Button';
import PartImage from './PartImage';

export interface PartData {
  id: number;
  sku: string;
  title: string;
  originLabel?: string;
  brand: string | null;
  model: string | null;
  catalogNumber: string | null;
  application: string | null;
  delivery: string | null;
  price: string;
  priceWithoutVAT: string | null;
  priceWithVAT: string | null;
  discount: string | null;
  currency: string;
  stock: number;
  categoryId: number;
  imageUrl: string | null;
  thumbUrl?: string | null;
  blurData?: string | null;
  isActive: boolean;
  category: string;
  spec1?: string | null;
  spec2?: string | null;
  spec3?: string | null;
  spec4?: string | null;
  spec5?: string | null;
  spec6?: string | null;
  spec7?: string | null;
}

const deliveryLabels = {
  available: { label: 'Dostupno', color: 'bg-emerald-400' },
  '15_days': { label: '15 dana', color: 'bg-amber-400' },
  on_request: { label: 'Po dogovoru', color: 'bg-neutral-300' },
};

export function AvailabilityBadge({ delivery }: { delivery: string | null }) {
  const status = deliveryLabels[delivery as keyof typeof deliveryLabels] ?? deliveryLabels.on_request;
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-200 sm:text-xs">
      <span className={`size-2 rounded-full ${status.color}`} />
      {status.label}
    </span>
  );
}

interface ProductCardProps {
  part: PartData;
  cardIndex: number;
  onAddToCart?: (part: PartData) => void;
  isAdded?: boolean;
  quantity?: number;
  ready?: boolean;
}

const ProductCard = memo(function ProductCard({ part, onAddToCart, isAdded, cardIndex, quantity = 0, ready = true }: ProductCardProps) {
  const originalPrice = Number(part.priceWithVAT || part.price);
  const discount = Number(part.discount || 0);
  const price = unitPrice(part);
  const inStock = available(part) > 0;
  const atLimit = quantity >= available(part);
  const href = `/product/${part.id}`;
  const currency = part.currency || 'BAM';
  const identifier = part.catalogNumber || part.sku;

  return (
    <article data-testid={onAddToCart ? 'product-card' : undefined}
      className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-panel transition-colors hover:border-brand/70 focus-within:border-brand">
      <Link href={href} data-testid={onAddToCart ? 'product-card-open' : 'home-featured-card'}
        aria-label={`Pogledajte detalje za ${part.title}`}
        className="block focus-visible:outline-offset-[-3px]">
        <div className="relative aspect-[4/3] overflow-hidden bg-white">
          <PartImage
            src={part.thumbUrl} fallback={part.imageUrl} alt={part.title}
            blurData={part.blurData} priority={!!onAddToCart && cardIndex < 6}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 45vw, 320px"
            className="transition-transform duration-300 group-hover:scale-[1.04]"
          />
          {part.originLabel && <span className="absolute bottom-2 left-2 rounded bg-black/80 px-2 py-1 text-[10px] font-semibold text-white">{part.originLabel}</span>}
          {discount > 0 && <span className="absolute left-2 top-2 rounded-md bg-brand px-2 py-1 text-xs font-bold text-black">−{discount}%</span>}
        </div>
        <div className="space-y-1.5 p-3 pb-0 sm:p-5 sm:pb-0">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            {part.brand && <span className="truncate text-[11px] font-bold uppercase tracking-wide text-brand sm:text-xs">{part.brand}</span>}
            {inStock ? <AvailabilityBadge delivery={part.delivery} /> : <span className="text-[11px] text-orange-200">Nema na stanju</span>}
          </div>
          <h3 className="line-clamp-2 text-sm font-bold leading-snug text-white transition-colors [overflow-wrap:anywhere] group-hover:text-orange-300 sm:text-lg">{part.title}</h3>
          {part.model && <p className="truncate text-xs text-neutral-300 sm:text-sm">{part.model}</p>}
          {identifier && <p className="truncate text-xs text-neutral-400" title={identifier}>{part.catalogNumber ? 'Kat. br.' : 'Šifra'} {identifier}</p>}
        </div>
      </Link>
      <div className="mt-auto p-3 sm:p-5">
        <div className="mb-3 border-t border-white/10 pt-3 tabular-nums">
          <p className="text-base font-bold leading-snug tracking-tight text-white sm:text-xl">
            {price ? `${price.toFixed(2)} ${currency}` : 'Na upit'}
          </p>
          <p className="mt-1 min-h-4 text-[11px] text-neutral-400 sm:text-xs">
            {discount > 0
              ? <>Prije <del>{originalPrice.toFixed(2)} {currency}</del></>
              : Number(part.priceWithoutVAT) > 0 && price > 0 && <>Bez PDV-a {Number(part.priceWithoutVAT).toFixed(2)} {currency}</>}
          </p>
        </div>
        {onAddToCart && (!inStock || !orderable(part)) ? (
          <Link href={href} className="action action-outline w-full px-1 text-[13px] text-orange-200">
            {!inStock ? 'Obavijesti me' : 'Zatraži ponudu'}
          </Link>
        ) : onAddToCart ? (
          <Button data-testid={`add-to-cart-${part.id}`} variant={isAdded ? 'success' : 'primary'}
            className="w-full px-1.5 max-sm:text-[13px]" disabled={!ready || isAdded || atLimit} onClick={() => onAddToCart(part)}>
            {isAdded ? <><CheckIcon className="size-[18px]" />Dodano</> : atLimit ? 'Sve u košarici' :
              <><CartIcon className="size-[18px]" /><span>Dodaj<span className="max-sm:sr-only"> u košaricu</span></span></>}
          </Button>
        ) : (
          <Link href={href} className="action action-outline w-full px-2" aria-label={`Detalji za ${part.title}`}>
            Detalji <ArrowRightIcon className="size-4 text-brand" />
          </Link>
        )}
      </div>
    </article>
  );
});

export default ProductCard;
