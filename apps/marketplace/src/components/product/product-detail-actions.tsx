'use client';

import { ShoppingCart } from 'lucide-react';
import type { MarketplaceProduct, MerchantOffer } from '@sparesell/shared';
import { formatLkr, formatSlDate } from '@sparesell/shared';
import { Badge, Button } from '@sparesell/ui';
import { useMarketplace } from '@/components/cart/marketplace-context';

export function PrimaryAddToCartButton({
  product,
}: {
  product: MarketplaceProduct;
}) {
  const { addToCart } = useMarketplace();
  const isArrivingSoon = product.availability === 'ARRIVING_SOON';

  return (
    <Button
      variant="primary"
      size="lg"
      fullWidth
      disabled={isArrivingSoon}
      onClick={() => addToCart(product)}
    >
      <ShoppingCart className="w-5 h-5" aria-hidden="true" />
      <span>{isArrivingSoon ? 'Out of Stock' : 'Add to Cart'}</span>
    </Button>
  );
}

export function MerchantOffersList({
  product,
  offers,
}: {
  product: MarketplaceProduct;
  offers: MerchantOffer[];
}) {
  const { addToCart } = useMarketplace();

  return (
    <div className="space-y-3">
      {offers.map((offer) => (
        <div
          key={offer.offerId}
          className="p-4 rounded-xl border border-gray-200 hover:border-[#08264B] bg-white flex flex-wrap items-center justify-between gap-4 transition"
        >
          <div>
            <div className="flex items-center gap-2">
              <p className="font-heading font-bold text-sm text-[#08264B]">
                {offer.shopName}
              </p>
              {offer.fulfillmentChannel === 'SPARESELL_WAREHOUSE' ? (
                <Badge variant="navy">Central Warehouse</Badge>
              ) : null}
            </div>
            <p className="text-xs text-[#6B7280] mt-1">
              {offer.city} •{' '}
              {offer.stockQty > 0
                ? `${offer.stockQty} units synced live`
                : `Expected arrival: ${formatSlDate(offer.expectedArrivalDate)}`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-heading font-bold text-base text-[#08264B]">
              {formatLkr(offer.salePriceLkr)}
            </span>
            <Button
              variant="primary"
              size="sm"
              disabled={offer.stockQty <= 0}
              onClick={() => addToCart(product, offer)}
            >
              Add Offer
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
