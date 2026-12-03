'use client';

import Link from 'next/link';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { formatLkr, getDistrictDeliveryQuote } from '@sparesell/shared';
import { Badge, getButtonClasses } from '@sparesell/ui';
import {
  useMarketplace,
} from '@/components/cart/marketplace-context';

export function CartDrawer() {
  const {
    cart,
    cartSubtotalLkr,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
  } = useMarketplace();

  if (!isCartOpen) return null;

  // Group cart items by fulfilling merchant / warehouse
  const grouped = new Map<string, typeof cart>();
  for (const item of cart) {
    const existing = grouped.get(item.shopName) ?? [];
    existing.push(item);
    grouped.set(item.shopName, existing);
  }

  return (
    <>
      <div
        onClick={() => setIsCartOpen(false)}
        className="fixed inset-0 bg-black/50 z-50 backdrop-blur-[1px]"
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Multi-Merchant Shopping Cart"
        className="fixed top-0 right-0 h-full w-full max-w-md bg-white z-50 shadow-2xl flex flex-col"
      >
        <div className="p-5 bg-[#08264B] text-white flex items-center justify-between">
          <div>
            <h3 className="font-heading font-bold text-lg">Multi-Merchant Cart</h3>
            <p className="text-xs text-blue-200">
              Automatically split into merchant &amp; warehouse sub-orders
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="p-2 rounded-lg hover:bg-white/10 text-white"
            aria-label="Close Shopping Cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {cart.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <ShoppingBag
                className="w-10 h-10 text-[#6B7280] mx-auto"
                aria-hidden="true"
              />
              <p className="text-sm text-[#6B7280]">Your SpareSell cart is empty.</p>
              <Link
                href="/shop"
                onClick={() => setIsCartOpen(false)}
                className={getButtonClasses({ variant: 'primary', size: 'sm' })}
              >
                Browse Spare Parts
              </Link>
            </div>
          ) : (
            Array.from(grouped.entries()).map(([shopName, items]) => (
              <div
                key={shopName}
                className="border border-gray-200 rounded-2xl overflow-hidden"
              >
                <div className="bg-[#E6F0FF] px-4 py-2.5 text-xs font-heading font-bold text-[#08264B] flex items-center justify-between">
                  <span>Fulfilled by: {shopName}</span>
                  <Badge variant="red">Sub-Order</Badge>
                </div>
                <div className="p-3.5 space-y-3 divide-y divide-gray-100">
                  {items.map((item) => {
                    return (
                      <div
                        key={item.offerId}
                        className="pt-2.5 first:pt-0 flex items-center justify-between gap-3"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-heading font-semibold text-xs text-[#08264B] truncate">
                            {item.productName ?? item.productId}
                          </p>
                          <p className="text-[11px] text-[#6B7280]">
                            {formatLkr(item.unitPriceLkr)} each
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.offerId, -1)}
                            aria-label="Decrease quantity"
                            className="w-6 h-6 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-[#08264B]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-heading font-bold w-4 text-center">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.offerId, 1)}
                            aria-label="Increase quantity"
                            className="w-6 h-6 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-[#08264B]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-5 border-t border-gray-200 bg-gray-50 space-y-3">
          <div className="flex justify-between text-xs text-[#6B7280]">
            <span>Delivery Estimate (from Colombo)</span>
            <span>
              {cart.length > 0
                ? formatLkr(
                    getDistrictDeliveryQuote('Colombo', grouped.size)?.totalDeliveryFeeLkr ??
                      450,
                    2
                  )
                : 'LKR 0.00'}
            </span>
          </div>
          <div className="flex justify-between font-heading font-bold text-base text-[#08264B]">
            <span>Parts Subtotal</span>
            <span>{formatLkr(cartSubtotalLkr, 2)}</span>
          </div>
          <p className="text-[11px] text-[#6B7280]">
            Exact district courier fee and delivery dates are calculated at checkout.
          </p>
          {cart.length > 0 ? (
            <Link
              href="/checkout"
              onClick={() => setIsCartOpen(false)}
              className={getButtonClasses({
                variant: 'accent',
                size: 'md',
                fullWidth: true,
              })}
            >
              Proceed to Bank Slip / COD Checkout
            </Link>
          ) : null}
        </div>
      </aside>
    </>
  );
}
