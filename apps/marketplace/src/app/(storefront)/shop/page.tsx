import { Suspense } from 'react';
import type { Metadata } from 'next';
import { buildItemListJsonLd } from '@sparesell/shared';
import { ShopCatalogClient } from '@/components/product/shop-catalog-client';
import { JsonLdScript } from '@/components/seo/json-ld-script';
import { getMarketplaceCatalog } from '@/server/catalog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shop All Spare Parts in Sri Lanka',
  description:
    'Browse verified OEM, aftermarket, and Japan reconditioned spare parts in LKR. Real-time stock synced from Colombo, Jaffna, Kandy, Galle & SpareSell Warehouse.',
};

export default async function ShopPage() {
  const products = await getMarketplaceCatalog();
  return (
    <>
      <JsonLdScript
        id="shop-itemlist-jsonld"
        data={buildItemListJsonLd(products)}
      />
      <Suspense
        fallback={
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-sm text-[#6B7280]">
            Loading spare parts catalogue...
          </div>
        }
      >
        <ShopCatalogClient products={products} />
      </Suspense>
    </>
  );
}
