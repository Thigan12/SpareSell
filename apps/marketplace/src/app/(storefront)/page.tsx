import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Banknote,
  Headset,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react';
import {
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  formatLkr,
} from '@sparesell/shared';
import { CategoryCarousel } from '@/components/product/category-carousel';
import { ProductCard } from '@/components/product/product-card';
import { JsonLdScript } from '@/components/seo/json-ld-script';
import { BrandMarquee } from '@/components/vehicle/brand-marquee';
import { getMarketplaceCatalog } from '@/server/catalog';

export const dynamic = 'force-dynamic';

const SPECIAL_OFFER_DEALS = [
  {
    id: 'DEAL-01',
    badge: 'SAVE LKR 1,300',
    title: 'Toyota Hybrid & Sedan Periodic Service Pack',
    subtitle: 'Toyota Genuine Oil Filter (90915-YZZE1) + Denso Carbon Cabin Filter',
    saleLkr: 7700,
    regularLkr: 9000,
    imageWebp: '/images/products/oil-filter-90915.webp',
    href: '/shop?category=Filters',
  },
  {
    id: 'DEAL-02',
    badge: 'SAVE LKR 4,200',
    title: 'Brembo + KYB Front Axle Safety Upgrade',
    subtitle: 'Brembo Ceramic Brake Pad Set + KYB Excel-G Gas Front Strut',
    saleLkr: 34300,
    regularLkr: 38500,
    imageWebp: '/images/products/brembo-brake-pads.webp',
    href: '/shop?category=Brake%20Parts',
  },
  {
    id: 'DEAL-03',
    badge: 'SAVE LKR 3,200',
    title: 'Monsoon Visibility & Cabin Care Pack',
    subtitle: 'Osram Night Breaker H4 LED Bulbs + 3D All-Weather Floor Mat Set',
    saleLkr: 25300,
    regularLkr: 28500,
    imageWebp: '/images/products/osram-led-h4.webp',
    href: '/shop?category=Lighting',
  },
] as const;

const TYRE_SIZE_SHORTCUTS = [
  {
    label: '155/65 R14 • Wagon R / Alto',
    href: '/shop?category=Tyres%20%26%20Rims&q=155%2F65',
  },
  {
    label: '175/65 R15 • Aqua / Axio / Fit',
    href: '/shop?category=Tyres%20%26%20Rims&q=175%2F65',
  },
  {
    label: '215/60 R16 • Vezel / X-Trail',
    href: '/shop?category=Tyres%20%26%20Rims&q=215%2F60',
  },
  {
    label: '16" Performance Alloy Rims',
    href: '/shop?category=Tyres%20%26%20Rims&q=Enkei',
  },
] as const;

export default async function HomePage() {
  const products = await getMarketplaceCatalog();
  const featuredProducts = products.slice(0, 4);
  const newArrivalIds = new Set(['PRD-005', 'PRD-006', 'PRD-009', 'PRD-010']);
  const newArrivalProducts = products.filter((p) =>
    newArrivalIds.has(p.id)
  );
  const tyreSectionIds = new Set(['PRD-011', 'PRD-012', 'PRD-013', 'PRD-010']);
  const tyreProducts = products.filter((p) =>
    tyreSectionIds.has(p.id)
  );

  return (
    <>
      <JsonLdScript id="sparesell-org-jsonld" data={buildOrganizationJsonLd()} />
      <JsonLdScript id="sparesell-website-jsonld" data={buildWebSiteJsonLd()} />

      {/* 1. Full-Viewport Hero Banner */}
      <section className="relative w-full min-h-[calc(100svh-64px)] sm:min-h-[calc(100svh-72px)] flex flex-col justify-between bg-[#041024] overflow-hidden">
        <Image
          src="/images/banners/hero-bg.webp"
          alt="SpareSell Genuine Auto Spare Parts Sri Lanka"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_center] sm:object-right"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#041024] via-[#041024]/80 to-[#041024]/35 sm:bg-gradient-to-r sm:from-[#041024]/95 sm:via-[#061A38]/75 lg:via-[#041024]/30 sm:to-transparent"
          aria-hidden="true"
        />

        <div className="flex-1 flex items-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10 py-10 sm:py-14">
          <div className="max-w-xl space-y-5">
            <p className="font-heading font-bold text-xs uppercase tracking-[0.2em] text-blue-200">
              GENUINE AUTO SPARE PARTS
            </p>

            <h1 className="font-heading font-extrabold text-3xl sm:text-5xl lg:text-[56px] leading-[1.08] tracking-tight text-white">
              Genuine Parts.
              <br />
              <span className="text-[#EF1717]">Smart Prices.</span>
            </h1>

            <p className="font-sans text-sm sm:text-base text-blue-100 leading-relaxed max-w-md">
              Discover verified OEM, aftermarket, and durable spare parts synced
              live from trusted Sri Lankan shops and SpareSell Warehouse.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2.5 px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-[#EF1717] hover:bg-[#d41111] text-white font-heading font-bold text-sm sm:text-base shadow-lg transition hover:-translate-y-0.5"
              >
                <span>Shop Now</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <Link
                href="/compatibility"
                className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/30 backdrop-blur-sm font-heading font-semibold text-xs sm:text-sm transition"
              >
                Check Fitment
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Glass Marketplace Strip inside Full-Screen Hero */}
        <div className="relative z-10 border-t border-white/10 bg-[#041024]/70 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-xs text-blue-100">
            <div className="flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-[#EF1717] shrink-0" aria-hidden="true" />
              <span className="font-heading font-semibold text-white truncate">
                1,850+ Genuine &amp; OEM Parts
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-[#EF1717] shrink-0" aria-hidden="true" />
              <span className="font-heading font-semibold text-white truncate">
                Connected Shops + Warehouse
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Banknote className="w-4 h-4 text-[#EF1717] shrink-0" aria-hidden="true" />
              <span className="font-heading font-semibold text-white truncate">
                Bank Slip &amp; COD (LKR 50k)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#EF1717] shrink-0" aria-hidden="true" />
              <span className="font-heading font-semibold text-white truncate">
                Vehicle fitment checks
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Browse All Categories Carousel with Left < / Right > Arrows */}
      <CategoryCarousel />

      {/* 3. Moving Sri Lanka Vehicle Brand Logos Marquee */}
      <BrandMarquee />

      {/* 4. Featured Spare Parts (4-Column Grid) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#08264B] tracking-tight">
              Featured Spare Parts
            </h2>
            <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
              Best-selling OEM &amp; performance components curated in LKR
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 font-heading font-bold text-xs sm:text-sm text-[#08264B] hover:text-[#EF1717] transition shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 5. Special Offers & Service Combos + Wide Promo Banner */}
      <section className="bg-[#F8FAFF] border-y border-gray-200/80 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-heading font-bold text-[11px] uppercase tracking-[0.18em] text-[#EF1717]">
                Special Offers &amp; Service Deals
              </p>
              <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#08264B] tracking-tight mt-0.5">
                Curated LKR Value Combos
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 font-heading font-bold text-xs sm:text-sm text-[#08264B] hover:text-[#EF1717] transition"
            >
              <span>Shop All Deals</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SPECIAL_OFFER_DEALS.map((deal) => (
              <Link
                key={deal.id}
                href={deal.href}
                className="group bg-white border border-gray-200 hover:border-[#08264B] rounded-2xl p-4 shadow-sm hover:shadow-md transition flex items-center gap-4"
              >
                <div className="relative w-24 h-24 rounded-xl bg-[#F4F7FC] overflow-hidden shrink-0">
                  <Image
                    src={deal.imageWebp}
                    alt={deal.title}
                    fill
                    sizes="96px"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-[#EF1717] text-white font-heading font-bold text-[10px]">
                    {deal.badge}
                  </span>
                  <h3 className="font-heading font-bold text-sm text-[#08264B] group-hover:text-[#EF1717] transition line-clamp-1">
                    {deal.title}
                  </h3>
                  <p className="text-[11px] text-[#6B7280] line-clamp-2">
                    {deal.subtitle}
                  </p>
                  <div className="flex items-baseline gap-2 pt-0.5">
                    <span className="font-heading font-extrabold text-sm text-[#08264B]">
                      {formatLkr(deal.saleLkr)}
                    </span>
                    <span className="text-[11px] text-[#6B7280] line-through">
                      {formatLkr(deal.regularLkr)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Wide Promotional Split Banner */}
          <div className="rounded-3xl overflow-hidden border border-gray-200 shadow-sm grid grid-cols-1 lg:grid-cols-12 bg-[#EEF4FF]">
            <div className="lg:col-span-7 bg-gradient-to-r from-[#08264B] via-[#0d3568] to-[#154889] text-white p-6 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2">
                <p className="font-heading font-bold text-[11px] uppercase tracking-[0.18em] text-blue-200">
                  LIMITED TIME OFFER
                </p>
                <h3 className="font-heading font-extrabold text-3xl sm:text-4xl text-white">
                  Up to <span className="text-[#EF1717]">25% Off</span>
                </h3>
                <p className="text-xs sm:text-sm text-blue-100 max-w-sm">
                  On selected genuine filters, ceramic brake pads &amp; service kits
                </p>
              </div>

              <Link
                href="/shop"
                className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-white hover:bg-[#E6F0FF] text-[#08264B] font-heading font-bold text-xs sm:text-sm shrink-0 shadow-sm transition self-start sm:self-center"
              >
                Shop the Sale
              </Link>
            </div>

            <div className="lg:col-span-5 flex items-center justify-center p-4 sm:p-6 bg-[#EEF4FF]">
              <Image
                src="/images/banners/promo-parts-kit.webp"
                alt="Genuine Automotive Spare Parts Service Offer"
                width={840}
                height={480}
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="w-full h-44 sm:h-52 object-cover rounded-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 6. New Arrivals & Fresh Shipments (4-Column Grid) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="font-heading font-bold text-[11px] uppercase tracking-[0.18em] text-[#EF1717] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Fresh Shipments &amp; Scheduled Arrivals
            </p>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#08264B] tracking-tight mt-0.5">
              New Arrivals &amp; Incoming Stock
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 font-heading font-bold text-xs sm:text-sm text-[#08264B] hover:text-[#EF1717] transition shrink-0"
          >
            <span>Explore Catalogue</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {newArrivalProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 7. 4-Column Service / Trust Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="rounded-2xl bg-[#F6F9FF] border border-blue-100 py-6 px-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-gray-200">
          <div className="flex flex-col items-center text-center px-4 gap-2">
            <div className="w-10 h-10 rounded-full bg-white shadow-xs border border-blue-100 flex items-center justify-center text-[#08264B]">
              <Truck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-heading font-bold text-sm text-[#08264B]">
              Islandwide Delivery
            </h3>
            <p className="text-xs text-[#6B7280]">
              Fast courier across Sri Lanka
            </p>
          </div>

          <div className="flex flex-col items-center text-center px-4 gap-2">
            <div className="w-10 h-10 rounded-full bg-white shadow-xs border border-blue-100 flex items-center justify-center text-[#08264B]">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-heading font-bold text-sm text-[#08264B]">
              Secure Payment
            </h3>
            <p className="text-xs text-[#6B7280]">
              Bank Slip &amp; COD supported
            </p>
          </div>

          <Link
            href="/terms#refund-policy"
            className="flex flex-col items-center text-center px-4 gap-2 group"
          >
            <div className="w-10 h-10 rounded-full bg-white shadow-xs border border-blue-100 flex items-center justify-center text-[#08264B] group-hover:border-[#EF1717] transition">
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-heading font-bold text-sm text-[#08264B] group-hover:text-[#EF1717] transition">
              Easy Fitment Returns
            </h3>
            <p className="text-xs text-[#6B7280]">
              7-day refund &amp; return policy
            </p>
          </Link>

          <Link
            href="/support"
            className="flex flex-col items-center text-center px-4 gap-2 group"
          >
            <div className="w-10 h-10 rounded-full bg-white shadow-xs border border-blue-100 flex items-center justify-center text-[#08264B] group-hover:border-[#EF1717] transition">
              <Headset className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-heading font-bold text-sm text-[#08264B] group-hover:text-[#EF1717] transition">
              Customer Support
            </h3>
            <p className="text-xs text-[#6B7280]">
              Always here to help
            </p>
          </Link>
        </div>
      </section>

      {/* 8. Tyres & Alloy Wheels Section (Above Footer) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <p className="font-heading font-bold text-[11px] uppercase tracking-[0.18em] text-[#EF1717]">
              DOT 2026 Fresh Stock • Islandwide Fitment
            </p>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#08264B] tracking-tight mt-0.5">
              Tyres &amp; Alloy Wheels
            </h2>
          </div>
          <Link
            href="/shop?category=Tyres%20%26%20Rims"
            className="inline-flex items-center gap-1.5 font-heading font-bold text-xs sm:text-sm text-[#08264B] hover:text-[#EF1717] transition shrink-0"
          >
            <span>View All Tyres</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Popular Sri Lanka Tyre Size Quick Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-6">
          {TYRE_SIZE_SHORTCUTS.map((size) => (
            <Link
              key={size.label}
              href={size.href}
              className="px-3.5 py-2 rounded-full bg-[#E6F0FF] hover:bg-[#08264B] text-[#08264B] hover:text-white font-heading font-semibold text-xs transition"
            >
              {size.label}
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {tyreProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </>
  );
}
