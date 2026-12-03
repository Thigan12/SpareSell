'use client';

import * as React from 'react';
import { checkPartFitment, readVehicleSelection } from '@sparesell/shared';
import type {
  CartItem,
  CustomerOrder,
  GarageVehicle,
  MarketplaceProduct,
  MerchantOffer,
} from '@sparesell/shared';
import {
  DELIVERY_FEE_LKR,
} from '@/lib/mock-data';
import { CheckCircle2 } from 'lucide-react';

interface ToastMessage {
  id: string;
  text: string;
}

interface PersistedState {
  version: number;
  activeVehicleFilter: string;
  cart: CartItem[];
  wishlistIds: string[];
  garageVehicles: GarageVehicle[];
  orders: CustomerOrder[];
}

const STORAGE_KEY = 'sparesell_marketplace_v1';

interface MarketplaceContextValue {
  activeVehicleFilter: string;
  setActiveVehicleFilter: (vehicle: string) => void;
  cart: CartItem[];
  cartCount: number;
  cartSubtotalLkr: number;
  cartTotalLkr: number;
  wishlistIds: string[];
  toggleWishlist: (productId: string, productName?: string) => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  compareProduct: MarketplaceProduct | null;
  setCompareProduct: (product: MarketplaceProduct | null) => void;
  garageVehicles: GarageVehicle[];
  orders: CustomerOrder[];
  addToCart: (product: MarketplaceProduct, selectedOffer?: MerchantOffer) => void;
  updateCartQty: (offerId: string, delta: number) => void;
  replaceCart: (items: CartItem[]) => void;
  clearCart: () => void;
  addGarageVehicle: (vehicle: Omit<GarageVehicle, 'id' | 'odometer' | 'dueAlert'>) => void;
  removeGarageVehicle: (id: string) => void;
  refreshOrders: () => Promise<void>;
  clearAccountOrders: () => void;
  recoverGuestOrder: (key: string) => Promise<void>;
  recordOrder: (order: CustomerOrder) => void;
  showToast: (text: string) => void;
}

const MarketplaceContext = React.createContext<MarketplaceContextValue | null>(null);

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [activeVehicleFilter, setActiveVehicleFilterState] = React.useState<string>('');
  const [cart, setCart] = React.useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = React.useState<string[]>([]);
  const [garageVehicles, setGarageVehicles] = React.useState<GarageVehicle[]>([]);
  const [guestOrders, setGuestOrders] = React.useState<CustomerOrder[]>([]);
  const [accountOrders, setAccountOrders] = React.useState<CustomerOrder[]>([]);
  const accountGeneration = React.useRef(0);
  const orders = React.useMemo(() => [...accountOrders, ...guestOrders].sort((a, b) => b.date.localeCompare(a.date)),
    [accountOrders, guestOrders]);
  const [isCartOpen, setIsCartOpen] = React.useState(false);
  const [compareProduct, setCompareProduct] = React.useState<MarketplaceProduct | null>(null);
  const [toasts, setToasts] = React.useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed.version === 1 || parsed.version === 2) {
          if (typeof parsed.activeVehicleFilter === 'string') {
            setActiveVehicleFilterState(parsed.activeVehicleFilter);
          }
          if (parsed.version === 2 && Array.isArray(parsed.cart)) setCart(parsed.cart);
          if (Array.isArray(parsed.wishlistIds)) setWishlistIds(parsed.wishlistIds);
          if (Array.isArray(parsed.garageVehicles)) setGarageVehicles(parsed.garageVehicles);
          if (parsed.version === 2 && Array.isArray(parsed.orders)) setGuestOrders(parsed.orders.filter((order) => order.trackingKey));
        }
      }
    } catch {
      // Ignore corrupted local storage
    } finally {
      setHydrated(true);
    }
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = {
        version: 2,
        activeVehicleFilter,
        cart,
        wishlistIds,
        garageVehicles,
        orders: guestOrders,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, activeVehicleFilter, cart, wishlistIds, garageVehicles, guestOrders]);

  const showToast = React.useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const setActiveVehicleFilter = React.useCallback((vehicle: string) => {
    setActiveVehicleFilterState(vehicle);
  }, []);

  const toggleWishlist = React.useCallback(
    (productId: string, productName?: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists
          ? prev.filter((id) => id !== productId)
          : [...prev, productId];
        showToast(
          exists
            ? `Removed ${productName ?? 'part'} from saved items`
            : `Saved ${productName ?? 'part'} to wishlist`
        );
        return next;
      });
    },
    [showToast]
  );

  const addToCart = React.useCallback(
    (product: MarketplaceProduct, selectedOffer?: MerchantOffer) => {
      if (checkPartFitment(product.fitmentRules, readVehicleSelection(activeVehicleFilter)) === 'DOES_NOT_FIT') {
        showToast('This part does not fit your selected vehicle.');
        return;
      }
      const offer = selectedOffer ?? product.otherOffers[0];
      if (!offer || offer.stockQty <= 0) {
        showToast('This offer is out of stock.');
        return;
      }
      const offerId = offer.offerId;
      const shopName = offer ? offer.shopName : product.primaryShopName;
      const unitPriceLkr = offer ? offer.salePriceLkr : product.salePriceLkr;

      setCart((prev) => {
        const existing = prev.find((item) => item.offerId === offerId);
        if (existing) {
          return prev.map((item) =>
            item.offerId === offerId ? { ...item, qty: item.qty + 1 } : item
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            productName: product.name,
            fitmentRules: product.fitmentRules,
            offerId,
            shopName,
            unitPriceLkr,
            qty: 1,
          },
        ];
      });
      showToast(`Added ${product.name} (${shopName}) to cart`);
    },
    [activeVehicleFilter, showToast]
  );

  const updateCartQty = React.useCallback((offerId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.offerId === offerId ? { ...item, qty: item.qty + delta } : item
        )
        .filter((item) => item.qty > 0)
    );
  }, []);

  const clearCart = React.useCallback(() => {
    setCart([]);
  }, []);

  const addGarageVehicle = React.useCallback(
    (vehicle: Omit<GarageVehicle, 'id' | 'odometer' | 'dueAlert'>) => {
      const next: GarageVehicle = {
        ...vehicle,
        id: `VEH-${Date.now()}`,
        odometer: '42,000 km',
        dueAlert: 'Routine maintenance tracking active',
      };
      setGarageVehicles((prev) => [...prev, next]);
      showToast(`${vehicle.make} ${vehicle.model} (${vehicle.year}) saved to My Garage`);
    },
    [showToast]
  );

  const removeGarageVehicle = React.useCallback(
    (id: string) => {
      setGarageVehicles((prev) => prev.filter((v) => v.id !== id));
      showToast('Vehicle removed from My Garage');
    },
    [showToast]
  );

  const cartCount = React.useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const cartSubtotalLkr = React.useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPriceLkr * item.qty, 0),
    [cart]
  );

  const cartTotalLkr = cart.length > 0 ? cartSubtotalLkr + DELIVERY_FEE_LKR : 0;

  const recordOrder = React.useCallback((order: CustomerOrder) => {
    const storeOrder = order.trackingKey ? setGuestOrders : setAccountOrders;
    storeOrder((previous) => [order, ...previous.filter((entry) => entry.orderNumber !== order.orderNumber)]);
    setCart([]);
    setIsCartOpen(false);
    showToast(`Order ${order.orderNumber} received.`);
  }, [showToast]);

  const clearAccountOrders = React.useCallback(() => {
    accountGeneration.current += 1;
    setAccountOrders([]);
  }, []);

  const fetchGuestOrders = React.useCallback(async (keys: string[]) => {
    const response = await fetch('/api/v1/order-tracking', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys }),
    });
    if (!response.ok) throw new Error('Could not check guest orders');
    return (await response.json() as { orders: CustomerOrder[] }).orders;
  }, []);

  const recoverGuestOrder = React.useCallback(async (key: string) => {
    const [order] = await fetchGuestOrders([key.trim()]);
    if (!order) throw new Error('Order not found');
    setGuestOrders((current) => [order, ...current.filter((entry) => entry.orderNumber !== order.orderNumber)]);
  }, [fetchGuestOrders]);

  const refreshOrders = React.useCallback(async () => {
    const generation = accountGeneration.current;
    const keys = guestOrders.flatMap((order) => order.trackingKey ?? []).slice(0, 50);
    const loadAccount = async () => {
      const response = await fetch('/api/v1/order-tracking', { cache: 'no-store' });
      if (!response.ok) throw new Error('Could not load account orders');
      const data = await response.json() as { orders: CustomerOrder[] };
      if (generation === accountGeneration.current) setAccountOrders(data.orders);
    };
    const loadGuest = async () => {
      if (!keys.length) return;
      const refreshed = await fetchGuestOrders(keys);
      const byNumber = new Map(refreshed.map((order) => [order.orderNumber, order]));
      setGuestOrders((previous) => previous.map((order) => byNumber.get(order.orderNumber) ?? order));
    };
    await Promise.all([loadAccount(), loadGuest()]);
  }, [fetchGuestOrders, guestOrders]);

  const value = React.useMemo<MarketplaceContextValue>(
    () => ({
      activeVehicleFilter,
      setActiveVehicleFilter,
      cart,
      cartCount,
      cartSubtotalLkr,
      cartTotalLkr,
      wishlistIds,
      toggleWishlist,
      isCartOpen,
      setIsCartOpen,
      compareProduct,
      setCompareProduct,
      garageVehicles,
      orders,
      addToCart,
      updateCartQty,
      replaceCart: setCart,
      clearCart,
      addGarageVehicle,
      removeGarageVehicle,
      refreshOrders,
      clearAccountOrders,
      recoverGuestOrder,
      recordOrder,
      showToast,
    }),
    [
      activeVehicleFilter,
      setActiveVehicleFilter,
      cart,
      cartCount,
      cartSubtotalLkr,
      cartTotalLkr,
      wishlistIds,
      toggleWishlist,
      isCartOpen,
      compareProduct,
      garageVehicles,
      orders,
      addToCart,
      updateCartQty,
      clearCart,
      addGarageVehicle,
      removeGarageVehicle,
      refreshOrders,
      clearAccountOrders,
      recoverGuestOrder,
      recordOrder,
      showToast,
    ]
  );

  return (
    <MarketplaceContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none max-w-sm"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto bg-[#08264B] text-white px-4 py-3 rounded-xl shadow-xl border-l-4 border-[#EF1717] text-xs font-heading font-semibold flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4 text-[#EF1717] shrink-0" aria-hidden="true" />
            <span>{toast.text}</span>
          </div>
        ))}
      </div>
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = React.useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error('useMarketplace must be used inside MarketplaceProvider');
  }
  return ctx;
}
