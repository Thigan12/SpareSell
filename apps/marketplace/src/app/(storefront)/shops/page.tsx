import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin, Star, Warehouse } from 'lucide-react';
import { Badge, Card, SectionHeading, getButtonClasses } from '@sparesell/ui';
import { PARTNER_SHOPS } from '@/lib/mock-data';

export const metadata: Metadata = {
  title: 'Verified Partner Shops & SpareSell Warehouse',
  description:
    'Discover connected Sri Lankan spare parts shops running SpareSell Business POS and SpareSell Central Warehouse.',
};

export default function ShopsPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SectionHeading
        as="h1"
        title="Verified Participating Shops & Warehouse"
        subtitle="Partner shops manage real-time stock & counter POS billing while SpareSell Admin guarantees genuine quality & LKR pricing."
        action={
          <Link
            href="/login?tab=merchant"
            className={getButtonClasses({ variant: 'accent', size: 'md' })}
          >
            Register Your Spare Parts Shop
          </Link>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {PARTNER_SHOPS.map((shop) => (
          <Card key={shop.id} interactive className="flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Badge
                    variant={shop.isCentralWarehouse ? 'navy' : 'lightBlue'}
                    className="mb-2"
                  >
                    {shop.isCentralWarehouse ? (
                      <Warehouse className="w-3 h-3" aria-hidden="true" />
                    ) : null}
                    {shop.badge}
                  </Badge>
                  <h2 className="font-heading font-bold text-xl text-[#08264B]">
                    {shop.name}
                  </h2>
                  <p className="text-xs text-[#6B7280] flex items-center gap-1.5 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#EF1717]" aria-hidden="true" />
                    {shop.address}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="font-heading font-bold text-base text-[#08264B] inline-flex items-center gap-1">
                    <Star
                      className="w-4 h-4 text-[#EF1717] fill-[#EF1717]"
                      aria-hidden="true"
                    />
                    {shop.rating}
                  </span>
                  <span className="block text-[11px] text-[#6B7280]">
                    ({shop.reviewsCount} reviews)
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {shop.specialties.map((specialty) => (
                  <span
                    key={specialty}
                    className="px-2.5 py-1 rounded-lg bg-gray-100 text-[#08264B] text-xs font-medium"
                  >
                    {specialty}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between gap-4">
              <span className="text-xs font-semibold text-[#6B7280]">
                {shop.listingsCount} Curated Live Listings
              </span>
              <Link
                href={`/shop?shop=${encodeURIComponent(shop.name)}`}
                className={getButtonClasses({ variant: 'primary', size: 'sm' })}
              >
                Browse Shop Parts
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
