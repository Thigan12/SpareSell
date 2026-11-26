'use client';

import { MapPin, X } from 'lucide-react';
import { formatLkr, formatSlDate } from '@sparesell/shared';
import { Badge, Button } from '@sparesell/ui';
import {
  PRODUCTS_BY_ID,
  useMarketplace,
} from '@/components/cart/marketplace-context';

export function CompareModal() {
  const { compareProductId, setCompareProductId, addToCart } = useMarketplace();
  if (!compareProductId) return null;

  const product = PRODUCTS_BY_ID.get(compareProductId);
  if (!product) return null;

  return (
    <div
      className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
    >
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-gray-200">
        <div className="p-5 bg-[#08264B] text-white flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-blue-200 font-heading font-semibold">
              Multi-Merchant Live Stock Comparison
            </span>
            <h3 id="compare-modal-title" className="font-heading font-bold text-lg">
              {product.name} ({product.mpn})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setCompareProductId(null)}
            aria-label="Close comparison modal"
            className="p-1.5 rounded-lg hover:bg-white/10 text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs text-[#6B7280]">
            Same verified part synced across connected partner shops &amp; SpareSell
            Central Warehouse. Website pricing is curated by SpareSell Admin:
          </p>

          <div className="space-y-3">
            {product.otherOffers.map((offer) => (
              <div
                key={offer.offerId}
                className="p-4 rounded-xl border border-gray-200 hover:border-[#08264B] flex flex-wrap items-center justify-between gap-4 transition"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-heading font-bold text-sm text-[#08264B]">
                      {offer.shopName}
                    </p>
                    {offer.fulfillmentChannel === 'SPARESELL_WAREHOUSE' ? (
                      <Badge variant="navy">Central Hub</Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-[#6B7280] flex items-center gap-1.5 mt-1">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {offer.city} •{' '}
                      {offer.stockQty > 0
                        ? `${offer.stockQty} units live stock`
                        : `Arriving ${formatSlDate(offer.expectedArrivalDate)}`}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-heading font-bold text-base text-[#08264B]">
                    {formatLkr(offer.salePriceLkr)}
                  </span>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      addToCart(product, offer);
                      setCompareProductId(null);
                    }}
                  >
                    Select &amp; Add
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
