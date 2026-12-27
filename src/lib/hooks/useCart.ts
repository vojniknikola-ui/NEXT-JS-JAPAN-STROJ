'use client';

import { createContext, createElement, useContext, type ReactNode, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { available, totalPrice, orderable } from '@/lib/pricing';
import { SparePart, CartItem } from '@/types';

function useCartState() {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const lastSyncedCartRef = useRef<string>(JSON.stringify([]));

  // Load cart from API on mount
  useEffect(() => {
    let isActive = true;
    const controller = new AbortController();

    const loadCart = async () => {
      let localCartItems: CartItem[] | null = null;
      if (typeof window !== 'undefined') {
        let savedCart: string | null = null;
        try { savedCart = localStorage.getItem('japanStrojCart'); } catch { /* Use API storage. */ }
        if (savedCart) {
          try {
            const parsed = JSON.parse(savedCart) as CartItem[];
            if (Array.isArray(parsed) && isActive) {
              localCartItems = parsed;
              setCartItems(parsed);
              lastSyncedCartRef.current = savedCart;
            }
          } catch (error) {
            console.error('Error parsing cart from localStorage:', error);
          }
        }
      }

      try {
        const response = await fetch('/api/cart', { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`API returned status ${response.status}`);
        }

        const data = await response.json();
        if (isActive) {
          if (!Array.isArray(data)) {
            throw new Error('Invalid cart payload');
          }

          let pending = false;
          try { pending = localStorage.getItem('japanStrojCartPending') === '1'; } catch { /* Storage unavailable */ }
          const shouldKeepLocalCart =
            Array.isArray(localCartItems) &&
            (pending || (localCartItems.length > 0 && data.length === 0));

          if (shouldKeepLocalCart) {
            // Keep the local cart as source of truth when the API falls back to empty.
            // This also lets the save effect sync local state back to the server later.
            lastSyncedCartRef.current = JSON.stringify(data);
          } else {
            setCartItems(data);
            lastSyncedCartRef.current = JSON.stringify(data);
          }
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        console.error('Error loading cart from API:', error);
      } finally {
        if (isActive) {
          setIsLoaded(true);
        }
      }
    };

    loadCart();

    return () => {
      isActive = false;
      controller.abort();
    };
  }, []);

  // Save cart to API whenever it changes (but only after initial load)
  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    const serialized = JSON.stringify(cartItems);

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('japanStrojCart', serialized);
        if (lastSyncedCartRef.current === serialized) localStorage.removeItem('japanStrojCartPending');
        else localStorage.setItem('japanStrojCartPending', '1');
      } catch { /* Keep operating in memory if storage is full. */ }
    }

    if (lastSyncedCartRef.current === serialized) {
      return;
    }

    const controller = new AbortController();
    let hasStarted = false;

    const saveCart = async () => {
      hasStarted = true;
      try {
        const response = await fetch('/api/cart', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: serialized,
          signal: controller.signal,
        });
        if (response.ok) {
          if (controller.signal.aborted) return;
          lastSyncedCartRef.current = serialized;
          try { localStorage.removeItem('japanStrojCartPending'); } catch { /* Optional cache */ }
        } else {
          console.warn('Cart save failed with status:', response.status);
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        console.error('Error saving cart to API:', error);
      }
    };

    const timeoutId = window.setTimeout(saveCart, 150);

    return () => {
      clearTimeout(timeoutId);
      if (hasStarted) {
        controller.abort();
      }
    };
  }, [cartItems, isLoaded]);

  const addToCart = useCallback((sparePart: SparePart, quantity = 1) => {
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > available(sparePart)) return;
    if (!available(sparePart) || !orderable(sparePart)) return;
    setCartItems(prevItems => {
      const existingItem = prevItems.find(item => item.part.id === sparePart.id);
      if (existingItem) {
        // Increase quantity if item already exists
        return prevItems.map(item =>
          item.part.id === sparePart.id
            ? { part: sparePart, quantity: Math.min(item.quantity + quantity, available(sparePart)) }
            : item
        );
      } else {
        // Add new item
        return [...prevItems, { part: sparePart, quantity }];
      }
    });
  }, []);

  const removeFromCart = useCallback((partId: number) => {
    setCartItems(prevItems => prevItems.filter(item => item.part.id !== partId));
  }, []);

  const updateQuantity = useCallback((partId: number, quantity: number) => {
    if (!Number.isSafeInteger(quantity)) return;
    if (quantity <= 0) {
      removeFromCart(partId);
      return;
    }
    setCartItems(prevItems =>
      prevItems.map(item =>
        item.part.id === partId && quantity <= available(item.part) ? { ...item, quantity } : item
      )
    );
  }, [removeFromCart]);

  const clearCart = useCallback(async () => {
    setCartItems([]);
    try {
      await fetch('/api/cart', { method: 'DELETE' });
    } catch (error) {
      console.error('Error clearing cart from API:', error);
    }
  }, []);

  const cartItemCount = useMemo(
    () => cartItems.reduce((total, item) => total + item.quantity, 0),
    [cartItems]
  );
  const cartTotal = useMemo(
    () => totalPrice(cartItems),
    [cartItems]
  );

  return {
    cartItems,
    refreshItems: setCartItems,
    cartItemCount,
    cartTotal,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    isLoaded,
  };
}

const CartContext = createContext<ReturnType<typeof useCartState> | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const value = useCartState();
  return createElement(CartContext.Provider, { value }, children);
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('CartProvider is missing');
  return cart;
}
