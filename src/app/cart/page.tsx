'use client';

import React, { useState } from 'react';
import PartImage from '@/components/catalog/PartImage';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProformaInvoiceModal from '@/components/ProformaInvoiceModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { Page } from '@/types';
import { useCart } from '@/lib/hooks/useCart';
import { CONTACT_INFO } from '@/lib/constants';
import { MinusIcon, PlusIcon, TrashIcon, ShoppingBagIcon, ArrowLeftIcon, ViberIcon, WhatsAppIcon } from '@/lib/icons';

export default function CartPage() {
   const router = useRouter();
   const toast = useToast();
   const [activePage, setActivePage] = useState<Page>('cart');
   const { cartItems, cartItemCount, cartTotal, updateQuantity, removeFromCart, clearCart } = useCart();
   const [isOrdering, setIsOrdering] = useState(false);
   const [showClearConfirm, setShowClearConfirm] = useState(false);
   const [showProformaModal, setShowProformaModal] = useState(false);

  const handleOrder = async (channel: 'whatsapp' | 'viber') => {
    if (cartItems.length === 0) return;

    setIsOrdering(true);

    const orderItems = cartItems.map(item =>
      `${item.quantity}x ${item.part.name} (${item.part.brand} ${item.part.model}) - ${(item.part.priceWithVAT * item.quantity).toFixed(2)} BAM`
    ).join('\n');

    const totalMessage = `UKUPNO: ${cartTotal.toFixed(2)} BAM`;
    const fullMessage = `JapanStroj narudžba\n\n${orderItems}\n\n${totalMessage}\n\nKontaktirajte nas za potvrdu narudžbe.`;
    const encodedMessage = encodeURIComponent(fullMessage);
    const whatsappUrl = `https://wa.me/${CONTACT_INFO.phoneClean}?text=${encodedMessage}`;
    const viberUrl = `viber://chat?number=%2B${CONTACT_INFO.phoneClean}&text=${encodedMessage}`;

    window.open(channel === 'whatsapp' ? whatsappUrl : viberUrl, '_blank');
    setIsOrdering(false);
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
        <div className="mx-auto max-w-5xl">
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
              <div className="space-y-6 sm:space-y-8">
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
                              <h3 className="mb-2 line-clamp-2 font-bold text-white [overflow-wrap:anywhere] sm:text-xl">{item.part.name}</h3>
                              <div className="text-xs sm:text-sm text-neutral-400 space-y-0.5 sm:space-y-1">
                                {item.part.brand && <p className="truncate">Brend: {item.part.brand}</p>}
                                {item.part.model && <p className="truncate">Model: {item.part.model}</p>}
                                {item.part.catalogNumber && <p className="truncate">Kat. broj: {item.part.catalogNumber}</p>}
                              </div>
                            </div>
                            
                            {/* Remove Button - Mobile Top Right */}
                            <button
                              onClick={() => removeFromCart(item.part.id)}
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
                                onClick={() => updateQuantity(item.part.id, item.quantity - 1)}
                                disabled={item.quantity <= 1}
                                aria-label="Smanji količinu"
                                data-testid={`cart-decrease-${item.part.id}`}
                                className="action action-icon hover:enabled:bg-white/10 hover:enabled:text-brand disabled:text-neutral-500"
                              >
                                <MinusIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                              </button>
                              <span data-testid={`cart-qty-${item.part.id}`} className="w-10 sm:w-12 text-center font-semibold text-white text-base sm:text-lg min-w-[2.5rem]">{item.quantity}</span>
                              <button
                                onClick={() => updateQuantity(item.part.id, item.quantity + 1)}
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
                                {(item.part.priceWithVAT * item.quantity).toFixed(2)} BAM
                              </p>
                              {item.quantity > 1 && (
                                <p className="text-xs sm:text-sm text-neutral-400">
                                  {item.part.priceWithVAT.toFixed(2)} BAM × {item.quantity}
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
                <div className="rounded-xl border border-white/15 bg-panel p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-6">
                    <div>
                      <h3 className="text-xl sm:text-2xl font-bold text-white mb-1 sm:mb-2">Ukupno</h3>
                      <p className="text-sm sm:text-base text-neutral-400">
                        {cartItemCount} {cartItemCount === 1 ? 'artikl' : cartItemCount < 5 ? 'artikla' : 'artikala'}
                      </p>
                      {cartTotal >= 500 && (
                        <div data-testid="free-shipping-message" className="flex items-center gap-2 mt-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-xs text-green-400 font-medium">Besplatna dostava!</span>
                        </div>
                      )}
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="mb-1 text-3xl font-bold tracking-tight text-brand tabular-nums sm:text-4xl">
                        <span data-testid="cart-total">{cartTotal.toFixed(2)} BAM</span>
                      </p>
                      <p className="text-xs sm:text-sm text-neutral-400">PDV uključen</p>
                      {cartTotal < 500 && (
                        <p className="text-xs text-neutral-400 mt-1">
                          Još {(500 - cartTotal).toFixed(2)} BAM za besplatnu dostavu
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <button
                      onClick={() => setShowClearConfirm(true)}
                      className="action action-danger max-lg:order-last"
                    >
                      Isprazni košaricu
                    </button>
                    <button
                      onClick={() => setShowProformaModal(true)}
                      data-testid="open-proforma-modal"
                      className="action action-outline max-lg:order-3"
                    >
                      <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Predračun
                    </button>
                    <button
                      onClick={() => handleOrder('whatsapp')}
                      disabled={isOrdering}
                      className="action action-primary"
                    >
                      {isOrdering ? (
                        <>
                          <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-black/30 border-t-black rounded-full animate-spin"></div>
                          <span className="text-sm">Slanje narudžbe...</span>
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
                      disabled={isOrdering}
                      className="action action-outline"
                    >
                      <ViberIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span className="text-sm">Naruči putem Vibera</span>
                    </button>
                  </div>
                </div>

                {/* Order Info */}
                <div className="border-t border-white/10 py-6">
                  <h3 className="text-base sm:text-lg font-bold text-white mb-3 sm:mb-4 flex items-center gap-2">
                    <div className="w-2 h-2 bg-[#ff6b00] rounded-full"></div>
                    Informacije o narudžbi
                  </h3>
                  <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm text-neutral-300">
                    <div className="flex items-start gap-2">
                      <span className="text-green-400 mt-0.5">✓</span>
                      <p><strong className="text-white">Besplatna dostava</strong> za narudžbe preko 500 BAM</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-green-400 mt-0.5">✓</span>
                      <p><strong className="text-white">Garancija kvaliteta</strong> na sve dijelove</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-green-400 mt-0.5">✓</span>
                      <p><strong className="text-white">Brza obrada</strong> narudžbi u roku 24h</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-green-400 mt-0.5">✓</span>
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
