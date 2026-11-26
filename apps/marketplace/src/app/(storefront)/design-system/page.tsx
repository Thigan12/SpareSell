import type { Metadata } from 'next';
import Image from 'next/image';
import {
  AdminPreviewFrame,
  AlertBanner,
  BRAND_APPLICATIONS,
  BRAND_COLORS,
  Badge,
  Button,
  Card,
  CategoryIcon,
  SectionHeading,
} from '@sparesell/ui';
import { ProductCard } from '@/components/product/product-card';
import { CATEGORY_DIRECTORY, MARKETPLACE_PRODUCTS } from '@/lib/mock-data';

export const metadata: Metadata = {
  title: 'SpareSell UI Design System & Admin Dashboard Preview',
  description:
    'Official @sparesell/ui brand tokens, Montserrat & Inter typography, Navy primary buttons, White product cards, and Navy/White/Red Admin console preview.',
};

const PALETTE_SWATCHES = [
  {
    name: 'Navy Blue',
    hex: BRAND_COLORS.navy,
    usage: 'Primary brand, primary buttons, nav bar, Admin sidebar',
  },
  {
    name: 'Racing Red',
    hex: BRAND_COLORS.racingRed,
    usage: 'Accent buttons, highlights, discount badges, Admin alerts',
  },
  {
    name: 'Light Blue',
    hex: BRAND_COLORS.lightBlue,
    usage: 'Backgrounds, vehicle fitment bar, table headers, badges',
  },
  {
    name: 'Grey',
    hex: BRAND_COLORS.grey,
    usage: 'Secondary text, MPN metadata, helper captions',
  },
  {
    name: 'White',
    hex: BRAND_COLORS.white,
    usage: 'Main background, product cards, Admin workspace',
  },
] as const;

export default function DesignSystemPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      <SectionHeading
        as="h1"
        eyebrow="@sparesell/ui Design System"
        title="Official SpareSell Brand Identity & UI Direction"
        subtitle="Shared UI package powering SpareSell Marketplace, SpareSell Business (Shop POS), Warehouse, Admin, and Mobile."
      />

      {/* 1. Official Colour Palette */}
      <section className="space-y-4">
        <h2 className="font-heading font-semibold text-xl text-[#08264B]">
          1. Official Colour Palette
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {PALETTE_SWATCHES.map((swatch) => (
            <Card key={swatch.hex} padding="none" className="overflow-hidden">
              <div
                className="h-24 border-b border-gray-200"
                style={{ backgroundColor: swatch.hex }}
              />
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <span className="font-heading font-bold text-sm text-[#08264B]">
                    {swatch.name}
                  </span>
                  <code className="font-mono text-xs text-[#EF1717] font-semibold">
                    {swatch.hex}
                  </code>
                </div>
                <p className="text-xs text-[#6B7280] mt-1">{swatch.usage}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 2. Typography & Logo Assets */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 space-y-4">
          <h2 className="font-heading font-semibold text-xl text-[#08264B]">
            2. Typography Hierarchy (Montserrat &amp; Inter)
          </h2>
          <div className="space-y-3 divide-y divide-gray-100">
            <div className="pt-2 first:pt-0">
              <span className="text-[11px] uppercase tracking-wider text-[#6B7280] font-semibold">
                Primary Display — Montserrat Bold (700/800)
              </span>
              <p className="font-heading font-bold text-3xl text-[#08264B] mt-1">
                Genuine Parts. Smart Prices.
              </p>
            </div>
            <div className="pt-3">
              <span className="text-[11px] uppercase tracking-wider text-[#6B7280] font-semibold">
                Section Headings — Montserrat SemiBold (600)
              </span>
              <p className="font-heading font-semibold text-xl text-[#08264B] mt-1">
                Verified Compatible Spare Parts in Sri Lanka
              </p>
            </div>
            <div className="pt-3">
              <span className="text-[11px] uppercase tracking-wider text-[#6B7280] font-semibold">
                Body Copy — Inter Regular (400)
              </span>
              <p className="font-sans text-sm text-[#6B7280] mt-1">
                Shop stock quantities and arriving dates sync live from partner POS
                counters, while SpareSell Admin curates website pricing and
                verifies Bank Slips.
              </p>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <h2 className="font-heading font-semibold text-xl text-[#08264B]">
            Brand Assets (WebP &amp; PNG)
          </h2>
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center">
              <Image
                src="/brand/sparesell-logo.webp"
                alt="SpareSell Wordmark WebP"
                width={260}
                height={70}
                className="h-14 w-auto object-contain"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#E6F0FF]/55 border border-blue-200 flex flex-col items-center gap-2">
                <Image
                  src="/brand/sparesell-icon-light.webp"
                  alt="SpareSell Light App Icon"
                  width={80}
                  height={80}
                  className="rounded-xl"
                />
                <span className="text-[11px] font-heading font-semibold text-[#08264B]">
                  Light App Icon (.webp)
                </span>
              </div>
              <div className="p-4 rounded-xl bg-[#08264B] flex flex-col items-center gap-2">
                <Image
                  src="/brand/sparesell-emblem-navy.webp"
                  alt="SpareSell Navy Emblem"
                  width={80}
                  height={80}
                  className="rounded-xl"
                />
                <span className="text-[11px] font-heading font-semibold text-white">
                  Navy Emblem (.webp)
                </span>
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* 3. Buttons, Category Icons & Product Card Spec */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7 space-y-6">
          <h2 className="font-heading font-semibold text-xl text-[#08264B]">
            3. Buttons, Badges &amp; Red Alerts
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" size="lg">
              Shop Now
            </Button>
            <Button variant="accent" size="md">
              Verify Bank Slip
            </Button>
            <Button variant="outline" size="md">
              Check Fitment
            </Button>
            <Button variant="soft" size="sm">
              Light Blue Soft
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="navy">Verified Fitment</Badge>
            <Badge variant="red">SAVE LKR 1,700</Badge>
            <Badge variant="lightBlue">Arriving Dec 05</Badge>
            <Badge variant="verified">Payment Confirmed</Badge>
          </div>

          <AlertBanner
            variant="critical"
            badgeLabel="STOCK & MARGIN ALERT"
            message="Partner shop updated arriving stock batch price — Super Admin review required before website discount applies."
          />

          <div>
            <p className="font-heading font-semibold text-xs text-[#6B7280] uppercase tracking-wider mb-3">
              8 Automotive Category Icons (Lucide)
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {CATEGORY_DIRECTORY.map((c) => (
                <div
                  key={c.slug}
                  className="p-2.5 rounded-xl bg-[#E6F0FF] text-[#08264B] flex flex-col items-center gap-1 text-center"
                >
                  <CategoryIcon category={c.name} className="w-5 h-5" />
                  <span className="text-[10px] font-heading font-semibold leading-tight">
                    {c.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <div className="lg:col-span-5 space-y-3">
          <h2 className="font-heading font-semibold text-xl text-[#08264B]">
            Product Card Direction
          </h2>
          {MARKETPLACE_PRODUCTS[0] ? (
            <ProductCard product={MARKETPLACE_PRODUCTS[0]} />
          ) : null}
        </div>
      </section>

      {/* 4. Admin Dashboard Preview (Navy Sidebar, White Workspace, Red Alerts) */}
      <section className="space-y-4">
        <SectionHeading
          title="4. SpareSell Admin Dashboard Direction"
          subtitle="Navy sidebar (#08264B), white workspace (#FFFFFF), racing red alerts (#EF1717) — showing Shop Stock + Arriving Date + Shop Base Price curated into Website Sale Price."
        />
        <AdminPreviewFrame />
      </section>

      {/* 5. Brand Applications */}
      <section className="space-y-4">
        <h2 className="font-heading font-semibold text-xl text-[#08264B]">
          5. Brand Applications Across the SpareSell Monorepo
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {BRAND_APPLICATIONS.map((app) => (
            <Card key={app.id} padding="sm">
              <p className="font-heading font-bold text-sm text-[#08264B]">
                {app.name}
              </p>
              <p className="text-[11px] font-semibold text-[#EF1717] mt-0.5">
                {app.role}
              </p>
              <p className="text-xs text-[#6B7280] mt-2">{app.summary}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
