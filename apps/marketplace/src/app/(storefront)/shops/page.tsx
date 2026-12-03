import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin, ShieldCheck } from 'lucide-react';
import { prisma } from '@sparesell/database';
import { Badge, Card, SectionHeading, getButtonClasses } from '@sparesell/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Verified Partner Shops & Fulfillment',
  description:
    'Discover active Sri Lankan spare parts shops connected to SpareSell with live inventory and curated pricing.',
};

export default async function ShopsPage() {
  const shops = await prisma.partnerShop.findMany({
    where: { activeStatus: 'ACTIVE', isVerified: true },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      name: true,
      city: true,
      district: true,
      address: true,
      _count: {
        select: {
          offers: {
            where: {
              product: { isPublished: true },
              stockQty: { gt: 0 },
            },
          },
        },
      },
    },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SectionHeading
        as="h1"
        title="Verified Participating Shops"
        subtitle="Partner shops manage real-time stock and counter POS billing while SpareSell guarantees genuine parts, curated LKR pricing, and islandwide courier fulfillment."
        action={
          <Link
            href="/login?tab=merchant"
            className={getButtonClasses({ variant: 'accent', size: 'md' })}
          >
            Apply as a Partner Shop
          </Link>
        }
      />

      {shops.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-sm text-[#6B7280]">
            No verified partner shops are currently published.
          </p>
          <Link
            href="/shop"
            className={getButtonClasses({ variant: 'primary', size: 'sm' })}
          >
            Browse Catalog Parts
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {shops.map((shop) => (
            <Card key={shop.id} interactive className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge variant="verified" className="mb-2">
                      <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                      Verified Launch Partner
                    </Badge>
                    <h2 className="font-heading font-bold text-xl text-[#08264B]">
                      {shop.name}
                    </h2>
                    <p className="text-xs text-[#6B7280] flex items-center gap-1.5 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-[#EF1717]" aria-hidden="true" />
                      {shop.address}, {shop.city} ({shop.district})
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between gap-4">
                <span className="text-xs font-semibold text-[#6B7280]">
                  {shop._count.offers} Curated In-Stock Listing
                  {shop._count.offers === 1 ? '' : 's'}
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
      )}
    </div>
  );
}
