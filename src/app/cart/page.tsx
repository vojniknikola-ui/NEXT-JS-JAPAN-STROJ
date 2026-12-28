'use client';

import React, { useState } from 'react';
import RequestButton from '@/components/shop/RequestButton';
import PartImage from '@/components/catalog/PartImage';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProformaInvoiceModal from '@/components/ProformaInvoiceModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { available, FREE_SHIPPING, linePrice, orderable, savings, unitPrice } from '@/lib/pricing';
import { CartItem, Page } from '@/types';
import { useCart } from '@/lib/hooks/useCart';
import { CONTACT_INFO } from '@/lib/constants';
import { MinusIcon, PlusIcon, TrashIcon, ShoppingBagIcon, ArrowLeftIcon, ViberIcon, WhatsAppIcon, CheckIcon } from '@/lib/icons';

export default function CartPage() {
   const router = useRouter();
   const toast = useToast();
   const [activePage, setActivePage] = useState<Page>('cart');
   const { cartItems, cartItemCount, cartTotal, refreshItems, updateQuantity, removeFromCart, clearCart } = useCart();
   const [isOrdering, setIsOrdering] = useState(false);
   const [showClearConfirm, setShowClearConfirm] = useState(false);
   const [showProformaModal, setShowProformaModal] = useState(false);

  const blocked = cartItems.some(({part, quantity}) => quantity > available(part) || !orderable(part));
  const saved = savings(cartItems);
  const handleOrder = async (channel: 'whatsapp' | 'viber') => {
    if (blocked || isOrdering || !cartItems.length) return;
    setIsOrdering(true);
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cartItems.map(({part, quantity}) => ({part: {id: part.id}, quantity}))),
      });
      const data: {cartItems: CartItem[]; cartTotal: number; error?: string} = await response.json();
      if (!response.ok) throw new Error(data.error || 'Pokušajte ponovo.');
      if (data.cartTotal !== cartTotal || data.cartItems.some((item, i) => linePrice(item) !== linePrice(cartItems[i]))) {
        refreshItems(data.cartItems);
        toast.warning('Cijene su ažurirane', 'Provjerite novi iznos i potvrdite narudžbu.');
        return;
      }
      const lines = data.cartItems.map(item =>
        `${item.quantity} × ${item.part.name} (${[item.part.brand, item.part.model, item.part.catalogNumber].filter(Boolean).join(' ')}) — ${linePrice(item).toFixed(2)} BAM`
      );
      const message = encodeURIComponent(['JapanStroj narudžba', ...lines,
        `Ukupno ${data.cartTotal.toFixed(2)} BAM`, 'Kontaktirajte me za potvrdu narudžbe.'].join('\n'));
      window.location.assign(channel === 'whatsapp'
        ? `https://wa.me/${CONTACT_INFO.phoneClean}?text=${message}`
        : `viber://chat?number=%2B${CONTACT_INFO.phoneClean}&text=${message}`);
    } catch (error) {
      toast.error('Provjerite košaricu', error instanceof Error ? error.message : 'Pokušajte ponovo.');
    } finally { setIsOrdering(false); }
  };

  const confirmClearCart = () => {
    clearCart();
    setShowClearConfirm(false);
    toast.info('Košarica je ispražnjena.');
  };

  return (
    <div className="bg-shell text-neutral-100 min-h-screen flex flex-col">
      <Header activePage={activePage} setActivePage={setActivePage} cartItemCount={cartItemCount} />

      <main className="wrap flex-grow py-7 sm:py-10">
        <div>
          <div className="mb-6 sm:mb-8">
            <button onClick={() => router.push('/catalog')} className="action action-outline mb-5 px-3">
              <ArrowLeftIcon className="size-4 text-brand" /> Nastavi kupovinu
            </button>
            <h1 data-testid="cart-title" className="page-title">Košarica</h1>
          </div>

          <div>
            {cartItems.length === 0 ? (
              /* Empty Cart */
              <div className="rounded-xl border border-white/10 bg-panel px-4 py-14 text-center sm:py-20">
                <ShoppingBagIcon className="mx-auto mb-5 size-14 text-brand" />
                <h2 className="text-xl sm:text-2xl font-bold text-white mb-3 sm:mb-4">Košarica je prazna</h2>
                <p className="text-sm sm:text-base text-neutral-400 mb-6 sm:mb-8 max-w-md mx-auto px-4">
                  Dodajte rezervne dijelove u košaricu i započnite svoju narudžbu.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    onClick={() => router.push('/catalog')}
                    className="action action-primary"
                  >
                    Pregledaj katalog
                  </button>
                  <button
                    onClick={() => router.push('/contact')}
                    className="action action-outline"
                  >
                    Kontakt
                  </button>
                </div>
              </div>
            ) : (
              /* Cart Items */
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-x-8 xl:grid-cols-[minmax(0,1fr)_400px]">
                {/* Cart Items List */}
                <div className="space-y-3 sm:space-y-4">
                  {cartItems.map((item) => (
                    <div
                      key={item.part.id}
                      data-testid="cart-item"
                      className="rounded-xl border border-white/10 bg-panel p-3.5 sm:p-5"
                    >
                      <div className="flex gap-3 sm:gap-6">
                        <div className="relative size-[66px] shrink-0 overflow-hidden rounded-lg bg-white sm:size-28">
                          <PartImage src={item.part.thumbUrl} fallback={item.part.imageUrl} alt={item.part.name} sizes="112px" />
                        </div>

                        {/* Product Details and Controls */}
                        <div className="flex-grow min-w-0">
                          <div className="mb-3 flex items-start justify-between gap-1">
                            <div className="flex-grow min-w-0">
                              <h2 className="mb-2 line-clamp-3 font-bold text-white [overflow-wrap:anywhere] sm:text-xl">{item.part.name}</h2>
                              <div className="text-xs sm:text-sm text-neutral-400 space-y-0.5 sm:space-y-1">
                                {item.part.brand && <p className="truncate">Brend: {item.part.brand}</p>}
                                {item.part.model && <p className="truncate">Model: {item.part.model}</p>}
                                <p className={item.quantity >= available(item.part) ? 'text-orange-300' : ''}>Na stanju {available(item.part)} kom.</p>
                                {item.part.discount > 0 && <p className="text-emerald-300">Popust {item.part.discount}%</p>}
                                {item.part.catalogNumber && <p className="truncate">Kat. broj: {item.part.catalogNumber}</p>}
                              </div>
                            </div>
                            
                            {/* Remove Button - Mobile Top Right */}
                            <button
                              disabled={isOrdering} onClick={() => removeFromCart(item.part.id)}
                              data-testid={`cart-remove-${item.part.id}`}
                              aria-label={`Ukloni ${item.part.name}`}
                              className="action action-icon shrink-0 text-neutral-400 hover:bg-red-400/10 hover:text-red-300"
                            >
                              <TrashIcon className="w-5 h-5" />
                            </button>
                          </div>

                          {/* Quantity and Price Row */}
                          <div className="flex flex-wrap items-center justify-between gap-3 max-sm:-ml-[78px] max-sm:pt-2">
                            {/* Quantity Controls */}
                            <div className="flex items-center bg-shell border border-white/10 rounded-lg">
                              <button
                                onClick={() => updateQuantity(item.part.id, Math.min(item.quantity - 1, available(item.part)))}
                                disabled={isOrdering || item.quantity <= 1 || available(item.part) === 0}
                                aria-label="Smanji količinu"
                                data-testid={`cart-decrease-${item.part.id}`}
                                className="action action-icon hover:enabled:bg-white/10 hover:enabled:text-brand disabled:text-neutral-500"
                              >
                                <MinusIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                              </button>
                              <span data-testid={`cart-qty-${item.part.id}`} className="w-10 sm:w-12 text-center font-semibold text-white text-base sm:text-lg min-w-[2.5rem]">{item.quantity}</span>
                              <button
                                onClick={() => updateQuantity(item.part.id, item.quantity + 1)}
                                disabled={isOrdering || item.quantity >= available(item.part)}
                                aria-label="Povećaj količinu"
                                data-testid={`cart-increase-${item.part.id}`}
                                className="action action-icon hover:enabled:bg-white/10 hover:enabled:text-brand disabled:text-neutral-500"
                              >
                                <PlusIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                              </button>
                            </div>

                            {/* Price */}
                            <div className="text-right">
                              <p className="text-base font-bold tabular-nums text-white sm:text-xl">
                                {linePrice(item).toFixed(2)} {item.part.currency || 'BAM'}
                              </p>
                              {item.quantity > 1 && (
                                <p className="text-xs sm:text-sm text-neutral-400">
                                  {unitPrice(item.part).toFixed(2)} {item.part.currency || 'BAM'} × {item.quantity}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Cart Summary */}
                <div className="rounded-xl border border-white/15 bg-panel p-5 sm:p-6 lg:sticky lg:top-24 lg:row-span-2">
                  <div className="flex flex-col gap-3 sm:max-lg:flex-row sm:max-lg:items-center sm:max-lg:justify-between sm:max-lg:gap-6">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mb-1 sm:mb-2">Ukupno</h2>
                      <p className="text-sm sm:text-base text-neutral-400">
                        {cartItemCount} {cartItemCount === 1 ? 'artikl' : cartItemCount < 5 ? 'artikla' : 'artikala'}
                      </p>
                      {cartTotal >= FREE_SHIPPING && (
                        <div data-testid="free-shipping-message" className="flex items-center gap-2 mt-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-xs text-green-400 font-medium">Besplatna dostava!</span>
                        </div>
                      )}
                    </div>
                    <div className="sm:max-lg:text-right">
                      <p className="mb-1 text-3xl font-bold tracking-tight text-brand tabular-nums sm:text-4xl">
                        <span data-testid="cart-total">{cartTotal.toFixed(2)} BAM</span>
                      </p>
                      <p className="text-xs sm:text-sm text-neutral-400">PDV uključen</p>
                      {saved > 0 && <p className="mt-1 text-sm font-semibold text-emerald-300">Ušteda {saved.toFixed(2)} BAM</p>}
                      <progress aria-label="Do besplatne dostave" max={FREE_SHIPPING} value={Math.min(FREE_SHIPPING, cartTotal)}
                        className="mt-3 block h-2 w-full overflow-hidden rounded-full accent-brand [&::-webkit-progress-bar]:bg-black/35 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-brand" />
                      {cartTotal < FREE_SHIPPING && (
                        <p className="text-xs text-neutral-400 mt-1">
                          Još {(FREE_SHIPPING - cartTotal).toFixed(2)} BAM za besplatnu dostavu
                        </p>
                      )}
                    </div>
                  </div>

                  {blocked && <RequestButton className="mt-3" description={cartItems.map(({part,quantity}) =>
                    `${quantity} × ${part.name} ${part.catalogNumber}`).join('\n')} />}
                  {blocked && <p role="alert" className="mt-4 text-sm text-orange-300">Provjerite raspoložive količine. Za stavke bez zaliha ili cijene u BAM zatražite ponudu.</p>}
                  <div className="mt-6 grid gap-3 sm:max-lg:grid-cols-2">
                    <button
                      disabled={isOrdering} onClick={() => setShowClearConfirm(true)}
                      className="action action-danger order-last"
                    >
                      Isprazni košaricu
                    </button>
                    <button
                      disabled={isOrdering || blocked} onClick={() => setShowProformaModal(true)}
                      data-testid="open-proforma-modal"
                      className="action action-outline order-3"
                    >
                      <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Predračun
                    </button>
                    <button
                      onClick={() => handleOrder('whatsapp')}
                      disabled={isOrdering || blocked}
                      className="action action-primary"
                    >
                      {isOrdering ? (
                        <>
                          <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-black/30 border-t-black rounded-full animate-spin"></div>
                          <span className="text-sm">Provjera…</span>
                        </>
                      ) : (
                        <>
                          <WhatsAppIcon className="w-4 h-4 sm:w-5 sm:h-5 relative z-10" />
                          <span className="text-sm">Naruči putem WhatsAppa</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => handleOrder('viber')}
                      disabled={isOrdering || blocked}
                      className="action action-outline"
                    >
                      <ViberIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span className="text-sm">Naruči putem Vibera</span>
                    </button>
                  </div>
                </div>

                {/* Order Info */}
                <div className="border-t border-white/10 pt-6">
                  <h2 className="mb-3 text-base font-bold text-white sm:mb-4 sm:text-lg">Informacije o narudžbi</h2>
                  <div className="grid gap-2.5 text-sm text-neutral-300 sm:grid-cols-2">
                    <div className="flex items-start gap-2">
                      <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                      <p><strong className="text-white">Besplatna dostava</strong> za narudžbe od {FREE_SHIPPING} BAM</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                      <p><strong className="text-white">Garancija kvaliteta</strong> na sve dijelove</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                      <p><strong className="text-white">Brza obrada</strong> narudžbi u roku 24h</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                      <p><strong className="text-white">24/7 podrška</strong> za sva pitanja</p>
                    </div>
                  </div>
                </div>

                {/* Proforma Invoice Modal */}
                <ProformaInvoiceModal
                  isOpen={showProformaModal}
                  onClose={() => setShowProformaModal(false)}
                  cartItems={cartItems}
                  cartTotal={cartTotal}
                />
                <ConfirmDialog
                  isOpen={showClearConfirm}
                  title="Isprazniti košaricu?"
                  description="Ova akcija će ukloniti sve artikle iz košarice."
                  confirmLabel="Isprazni"
                  cancelLabel="Odustani"
                  onConfirm={confirmClearCart}
                  onCancel={() => setShowClearConfirm(false)}
                  variant="danger"
                />
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
