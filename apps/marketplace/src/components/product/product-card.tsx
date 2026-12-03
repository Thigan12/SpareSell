'use client';

import { FitmentStatus } from '@/components/product/fitment-status';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import type { MarketplaceProduct } from '@sparesell/shared';
import { formatLkr } from '@sparesell/shared';
import { useMarketplace } from '@/components/cart/marketplace-context';

export interface ProductCardProps {
  product: MarketplaceProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, setCompareProduct, wishlistIds, toggleWishlist } =
    useMarketplace();

  const isWishlisted = wishlistIds.includes(product.id);
  const isArrivingSoon = product.availability === 'ARRIVING_SOON';
  const hasMultipleOffers = product.otherOffers.length > 1;

  return (
    <article className="bg-white border border-gray-100 rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(8,38,75,0.05)] hover:shadow-[0_10px_28px_rgba(8,38,75,0.11)] hover:border-[#08264B]/25 transition-all flex flex-col justify-between group">
      <div>
        {/* Soft Rounded Studio Image Container */}
        <div className="relative aspect-[4/3] rounded-xl bg-[#F4F7FC] overflow-hidden">
          <Link href={`/shop/${product.slug}`} className="block w-full h-full">
            <Image
              src={product.imageWebp}
              alt={`${product.name} (${product.mpn})`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          </Link>

          {/* Top-Left Compact Promo / Stock Badge */}
          {isArrivingSoon ? (
            <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#08264B] text-white font-heading font-bold text-[10px] shadow-sm pointer-events-none">
              Out of Stock
            </span>
          ) : product.discountBadge ? (
            <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#EF1717] text-white font-heading font-bold text-[10px] shadow-sm pointer-events-none">
              {product.discountBadge}
            </span>
          ) : null}

          {/* Top-Right Circular Wishlist Heart Button */}
          <button
            type="button"
            onClick={() => toggleWishlist(product.id, product.name)}
            aria-label={isWishlisted ? 'Remove from saved parts' : 'Save part'}
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 hover:bg-white shadow-sm flex items-center justify-center text-[#08264B] transition"
          >
            <Heart
              className={`w-4 h-4 transition ${
                isWishlisted ? 'text-[#EF1717] fill-[#EF1717]' : 'text-[#08264B]'
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Clean Title + Rating Row */}
        <div className="pt-3 px-0.5">
          <Link
            href={`/shop/${product.slug}`}
            className="font-heading font-semibold text-sm sm:text-[15px] text-[#08264B] group-hover:text-[#EF1717] transition line-clamp-1 block"
            title={product.name}
          >
            {product.name}
          </Link>

          <p className="text-[11px] text-[#6B7280] truncate mt-0.5">
            {product.brand} • {product.mpn}
          </p>

          <div className="mt-2 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1">
              <Star
                className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0"
                aria-hidden="true"
              />
              <span className="font-heading font-semibold text-[#08264B]">
                {product.rating.toFixed(1)}
              </span>
              <span className="text-[#6B7280]">({product.reviewsCount})</span>
            </div>

            {hasMultipleOffers ? (
              <button
                type="button"
                onClick={() => setCompareProduct(product)}
                className="text-[11px] font-heading font-semibold text-[#EF1717] hover:underline"
              >
                {product.otherOffers.length} Shops
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-2"><FitmentStatus product={product} /></div>

      {/* Bottom Row: Bold LKR Price + Compact Rounded-Square Cart Button */}
      <div className="pt-3 px-0.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="font-heading font-extrabold text-base sm:text-lg text-[#08264B] block leading-tight">
            {formatLkr(product.salePriceLkr)}
          </span>
          {product.regularPriceLkr ? (
            <span className="text-[11px] text-[#6B7280] line-through block">
              {formatLkr(product.regularPriceLkr)}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          disabled={isArrivingSoon}
          onClick={() => addToCart(product)}
          aria-label={`Add ${product.name} to cart`}
          title={isArrivingSoon ? 'Out of Stock' : 'Add to Cart'}
          className="w-10 h-10 rounded-xl bg-[#08264B] hover:bg-[#EF1717] text-white flex items-center justify-center shadow-sm transition shrink-0 disabled:opacity-50"
        >
          <ShoppingCart className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
