import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Card, SectionHeading, getButtonClasses } from '@sparesell/ui';
import { CATEGORY_DIRECTORY } from '@/lib/mock-data';

export const metadata: Metadata = {
  title: 'Automotive Spare Parts Categories',
  description:
    'Explore standardized automotive categories across Engine Parts, Brakes, Filters, Batteries, Suspension, Lighting, Tyres & Rims, and Accessories.',
};

export default function CategoriesPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SectionHeading
        as="h1"
        title="Automotive Spare Parts Categories"
        subtitle="Standardized taxonomy curated by SpareSell Super Admin across connected Sri Lankan shops & Central Warehouse."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {CATEGORY_DIRECTORY.map((cat) => (
          <Card
            key={cat.slug}
            interactive
            padding="sm"
            className="flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="relative aspect-[4/3] rounded-xl bg-[#F4F7FC] overflow-hidden mb-4">
                <Image
                  src={cat.imageWebp}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
                <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-[#08264B] text-white text-[11px] font-heading font-bold">
                  {cat.count} parts
                </span>
              </div>

              <h2 className="font-heading font-bold text-lg text-[#08264B]">
                {cat.name}
              </h2>
              <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
                {cat.description}
              </p>

              <ul className="mt-3 space-y-1.5 text-xs text-[#6B7280]">
                {cat.subcategories.map((sub) => (
                  <li key={sub} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#EF1717] shrink-0" />
                    <span>{sub}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href={`/shop?category=${encodeURIComponent(cat.name)}`}
              className={getButtonClasses({
                variant: 'primary',
                size: 'sm',
                fullWidth: true,
              })}
            >
              Explore {cat.name}
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
