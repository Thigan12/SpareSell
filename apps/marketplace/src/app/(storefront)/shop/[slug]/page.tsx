import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  CalendarClock,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import {
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
  calculateDiscountPercent,
  formatLkr,
  formatSlDate,
} from '@sparesell/shared';
import { Badge, Card } from '@sparesell/ui';
import {
  // Phase 2: Re-enable with Available Connected Shop & Warehouse Stock section
  // MerchantOffersList,
  PrimaryAddToCartButton,
} from '@/components/product/product-detail-actions';
import { JsonLdScript } from '@/components/seo/json-ld-script';
import { MARKETPLACE_PRODUCTS } from '@/lib/mock-data';

export async function generateStaticParams() {
  return MARKETPLACE_PRODUCTS.map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = MARKETPLACE_PRODUCTS.find((p) => p.slug === slug);
  if (!product) {
    return { title: 'Part Not Found' };
  }

  return {
    title: `${product.name} (${product.mpn}) — ${formatLkr(product.salePriceLkr)}`,
    description: `${product.shortDescription} Compatible with ${product.compatibleVehicles.join(', ')}. Buy genuine parts in Sri Lanka via Bank Slip or COD.`,
    openGraph: {
      title: `${product.name} | SpareSell Sri Lanka`,
      description: product.shortDescription,
      images: [product.imageWebp],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = MARKETPLACE_PRODUCTS.find((p) => p.slug === slug);
  if (!product) {
    notFound();
  }

  const discountPct = calculateDiscountPercent(
    product.regularPriceLkr,
    product.salePriceLkr
  );
  const isArrivingSoon = product.availability === 'ARRIVING_SOON';

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', url: 'https://sparesell.lk/' },
    { name: 'Shop', url: 'https://sparesell.lk/shop' },
    { name: product.name, url: `https://sparesell.lk/shop/${product.slug}` },
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <JsonLdScript
        id={`product-jsonld-${product.id}`}
        data={buildProductJsonLd(product)}
      />
      <JsonLdScript
        id={`breadcrumb-jsonld-${product.id}`}
        data={breadcrumbJsonLd}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#6B7280] flex items-center gap-2">
        <Link href="/" className="hover:text-[#08264B]">
          Home
        </Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[#08264B]">
          Shop
        </Link>
        <span>/</span>
        <Link
          href={`/shop?category=${encodeURIComponent(product.category)}`}
          className="hover:text-[#08264B]"
        >
          {product.category}
        </Link>
        <span>/</span>
        <span className="text-[#08264B] font-semibold truncate">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 bg-[#E6F0FF]/55 border border-blue-200 rounded-3xl p-4 sm:p-6">
          <Image
            src={product.imageWebp}
            alt={`${product.name} (${product.mpn})`}
            width={640}
            height={420}
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="w-full h-auto rounded-2xl object-cover"
          />
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="navy">{product.brand}</Badge>
            <Badge variant="lightBlue">MPN: {product.mpn}</Badge>
            {product.verifiedFitment ? (
              <Badge variant="verified">
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                Verified Fitment
              </Badge>
            ) : null}
            {discountPct > 0 ? (
              <Badge variant="red">{discountPct}% OFF (Admin Promo)</Badge>
            ) : null}
          </div>

          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-[#08264B]">
            {product.name}
          </h1>

          <p className="text-sm text-[#6B7280] leading-relaxed">
            {product.shortDescription}
          </p>

          {/* Curated Website Pricing Box */}
          <Card className="bg-[#E6F0FF]/45 border-blue-200 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-3">
                <span className="font-heading font-extrabold text-3xl text-[#08264B]">
                  {formatLkr(product.salePriceLkr)}
                </span>
                {product.regularPriceLkr ? (
                  <span className="text-sm text-[#6B7280] line-through">
                    {formatLkr(product.regularPriceLkr)}
                  </span>
                ) : null}
              </div>
              <span className="text-xs font-heading font-semibold text-[#08264B]">
                Curated SpareSell LKR Price
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-blue-200 text-xs">
              <div className="flex items-center gap-2 text-[#08264B]">
                <MapPin className="w-4 h-4 text-[#EF1717] shrink-0" aria-hidden="true" />
                <span>
                  Stocked at <strong>{product.primaryShopName}</strong> ({product.primaryCity}):{' '}
                  <strong>
                    {isArrivingSoon
                      ? 'Pre-Order'
                      : `${product.stockQty} units`}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-2 text-[#08264B]">
                <CalendarClock
                  className="w-4 h-4 text-[#EF1717] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {isArrivingSoon && product.expectedArrivalDate
                    ? `Arriving Date: ${formatSlDate(product.expectedArrivalDate)}`
                    : `Last Batch Arrived: ${formatSlDate(product.lastArrivalDate)}`}
                </span>
              </div>
            </div>

            <div className="pt-2">
              <PrimaryAddToCartButton product={product} />
            </div>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl border border-gray-200 flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#08264B] shrink-0" aria-hidden="true" />
              <span>
                <strong>100% Fitment Guarantee:</strong> {product.fitmentNote}
              </span>
            </div>
            <div className="p-3.5 rounded-xl border border-gray-200 flex items-center gap-2.5">
              <Truck className="w-5 h-5 text-[#EF1717] shrink-0" aria-hidden="true" />
              <span>
                <strong>Bank Slip &amp; COD:</strong> Islandwide Sri Lanka dispatch
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* GEO / AEO Structured Technical Specs + Compatible Vehicles + Multi-Merchant Offers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Phase 2: restore lg:col-span-6 when Available Connected Shop & Warehouse Stock is re-enabled */}
        <Card className="lg:col-span-12 space-y-4">
          <h2 className="font-heading font-semibold text-xl text-[#08264B]">
            Technical Specifications &amp; Fitment Reference
          </h2>
          <dl className="divide-y divide-gray-200 text-sm">
            {product.specifications.map((spec) => (
              <div
                key={spec.label}
                className="py-2.5 flex items-center justify-between gap-4"
              >
                <dt className="text-[#6B7280]">{spec.label}</dt>
                <dd className="font-heading font-semibold text-[#08264B] text-right">
                  {spec.value}
                </dd>
              </div>
            ))}
            <div className="py-2.5 flex items-start justify-between gap-4">
              <dt className="text-[#6B7280]">Compatible Vehicles</dt>
              <dd className="font-heading font-semibold text-[#08264B] text-right">
                {product.compatibleVehicles.join(', ')}
              </dd>
            </div>
            <div className="py-2.5 flex items-start justify-between gap-4">
              <dt className="text-[#6B7280]">Engine Codes</dt>
              <dd className="font-heading font-semibold text-[#08264B] text-right">
                {product.compatibleEngines.join(', ')}
              </dd>
            </div>
          </dl>

          {/* AEO Direct Answer Box */}
          <div className="p-4 rounded-xl bg-[#E6F0FF]/60 border border-blue-200 space-y-1">
            <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-[#08264B]">
              Does {product.name} ({product.mpn}) fit my vehicle?
            </h3>
            <p className="text-xs text-[#6B7280] leading-relaxed">
              Yes, for {product.compatibleVehicles.join(', ')} equipped with{' '}
              {product.compatibleEngines.join(' or ')}. {product.fitmentNote}
            </p>
          </div>
        </Card>

        {/* Phase 2: Available Connected Shop & Warehouse Stock
        <Card className="lg:col-span-6 space-y-4">
          <div>
            <h2 className="font-heading font-semibold text-xl text-[#08264B]">
              Available Connected Shop &amp; Warehouse Stock
            </h2>
            <p className="text-xs text-[#6B7280] mt-1">
              Inventory quantities sync automatically from partner shop POS systems
              and SpareSell Warehouse.
            </p>
          </div>
          <MerchantOffersList product={product} offers={product.otherOffers} />
        </Card>
        */}
      </div>
    </div>
  );
}
