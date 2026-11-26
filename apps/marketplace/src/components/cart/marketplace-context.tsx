'use client';

import * as React from 'react';
import type {
  CartItem,
  CustomerOrder,
  GarageVehicle,
  MarketplaceProduct,
  MerchantOffer,
  PaymentMethod,
} from '@sparesell/shared';
import { formatLkr } from '@sparesell/shared';
import {
  DELIVERY_FEE_LKR,
  INITIAL_GARAGE_VEHICLES,
  INITIAL_ORDERS,
  MARKETPLACE_PRODUCTS,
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

const DEFAULT_CART: CartItem[] = [
  {
    productId: 'PRD-001',
    offerId: 'OFR-001-A',
    shopName: 'Colombo Genuine Motors',
    unitPriceLkr: 3450,
    qty: 1,
  },
  {
    productId: 'PRD-002',
    offerId: 'OFR-002-A',
    shopName: 'Jaffna Auto Spares',
    unitPriceLkr: 14800,
    qty: 1,
  },
];

export const PRODUCTS_BY_ID = new Map<string, MarketplaceProduct>(
  MARKETPLACE_PRODUCTS.map((p) => [p.id, p])
);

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
  compareProductId: string | null;
  setCompareProductId: (id: string | null) => void;
  garageVehicles: GarageVehicle[];
  orders: CustomerOrder[];
  addToCart: (product: MarketplaceProduct, selectedOffer?: MerchantOffer) => void;
  updateCartQty: (offerId: string, delta: number) => void;
  clearCart: () => void;
  addGarageVehicle: (vehicle: Omit<GarageVehicle, 'id' | 'odometer' | 'dueAlert'>) => void;
  removeGarageVehicle: (id: string) => void;
  placeOrder: (input: {
    paymentMethod: PaymentMethod;
    deliveryDistrict: string;
    bankReference?: string;
    slipFileName?: string;
  }) => CustomerOrder | null;
  showToast: (text: string) => void;
}

const MarketplaceContext = React.createContext<MarketplaceContextValue | null>(null);

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [activeVehicleFilter, setActiveVehicleFilterState] = React.useState<string>('');
  const [cart, setCart] = React.useState<CartItem[]>(DEFAULT_CART);
  const [wishlistIds, setWishlistIds] = React.useState<string[]>([]);
  const [garageVehicles, setGarageVehicles] = React.useState<GarageVehicle[]>(
    INITIAL_GARAGE_VEHICLES
  );
  const [orders, setOrders] = React.useState<CustomerOrder[]>(INITIAL_ORDERS);
  const [isCartOpen, setIsCartOpen] = React.useState(false);
  const [compareProductId, setCompareProductId] = React.useState<string | null>(null);
  const [toasts, setToasts] = React.useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed.version === 1) {
          if (typeof parsed.activeVehicleFilter === 'string') {
            setActiveVehicleFilterState(parsed.activeVehicleFilter);
          }
          if (Array.isArray(parsed.cart)) setCart(parsed.cart);
          if (Array.isArray(parsed.wishlistIds)) setWishlistIds(parsed.wishlistIds);
          if (Array.isArray(parsed.garageVehicles)) setGarageVehicles(parsed.garageVehicles);
          if (Array.isArray(parsed.orders)) setOrders(parsed.orders);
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
        version: 1,
        activeVehicleFilter,
        cart,
        wishlistIds,
        garageVehicles,
        orders,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, activeVehicleFilter, cart, wishlistIds, garageVehicles, orders]);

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
      const offer = selectedOffer ?? product.otherOffers[0];
      const offerId = offer ? offer.offerId : `${product.id}-PRIMARY`;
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
            offerId,
            shopName,
            unitPriceLkr,
            qty: 1,
          },
        ];
      });
      showToast(`Added ${product.name} (${shopName}) to cart`);
    },
    [showToast]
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

  const placeOrder = React.useCallback(
    (input: {
      paymentMethod: PaymentMethod;
      deliveryDistrict: string;
      bankReference?: string;
      slipFileName?: string;
    }): CustomerOrder | null => {
      if (cart.length === 0) return null;

      const orderNumber = `ORD-2026-${Math.floor(8850 + Math.random() * 900)}`;
      const grouped = new Map<string, CartItem[]>();
      for (const item of cart) {
        const list = grouped.get(item.shopName) ?? [];
        list.push(item);
        grouped.set(item.shopName, list);
      }

      const subOrders = Array.from(grouped.entries()).map(([shopName, items], idx) => ({
        merchantOrderId: `MO-${9920 + idx}`,
        shopName,
        fulfillmentLabel: shopName.includes('Warehouse')
          ? 'SpareSell Central Warehouse Dispatch'
          : 'Partner Shop → SpareSell Courier',
        status: 'PROCESSING' as const,
        itemsSummary: items
          .map((item) => {
            const product = PRODUCTS_BY_ID.get(item.productId);
            const name = product ? product.name : item.productId;
            return `${item.qty}x ${name} (${formatLkr(item.unitPriceLkr * item.qty)})`;
          })
          .join(' • '),
      }));

      const newOrder: CustomerOrder = {
        orderNumber,
        date: new Date().toISOString().slice(0, 10),
        paymentMethod: input.paymentMethod,
        paymentStatus:
          input.paymentMethod === 'BANK_SLIP'
            ? 'AWAITING_SLIP_VERIFICATION'
            : 'COD_PENDING_CONFIRMATION',
        bankReference: input.bankReference,
        slipFileName: input.slipFileName,
        deliveryDistrict: input.deliveryDistrict,
        totalLkr: cartSubtotalLkr + DELIVERY_FEE_LKR,
        subOrders,
      };

      setOrders((prev) => [newOrder, ...prev]);
      setCart([]);
      setIsCartOpen(false);
      showToast(
        input.paymentMethod === 'BANK_SLIP'
          ? `Order ${orderNumber} placed — Bank Slip sent for Admin review`
          : `Order ${orderNumber} confirmed for Cash on Delivery`
      );
      return newOrder;
    },
    [cart, cartSubtotalLkr, showToast]
  );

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
      compareProductId,
      setCompareProductId,
      garageVehicles,
      orders,
      addToCart,
      updateCartQty,
      clearCart,
      addGarageVehicle,
      removeGarageVehicle,
      placeOrder,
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
      compareProductId,
      garageVehicles,
      orders,
      addToCart,
      updateCartQty,
      clearCart,
      addGarageVehicle,
      removeGarageVehicle,
      placeOrder,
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
