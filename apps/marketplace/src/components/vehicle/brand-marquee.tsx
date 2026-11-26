import Link from 'next/link';
import {
  siHonda,
  siHyundai,
  siKia,
  siMazda,
  siMg,
  siMitsubishi,
  siNissan,
  siSubaru,
  siSuzuki,
  siToyota,
} from 'simple-icons';

interface BrandLogoEntry {
  name: string;
  svgPath: string;
  href: string;
}

// Custom 24x24 geometric emblems for Sri Lankan brands not bundled in simple-icons
const ISUZU_PATH =
  'M2 6h20v12H2V6zm3 3v6h3.2V9H5zm5.2 0v6h3.2V9h-3.2zm5.2 0v6H19V9h-3.6z';
const DAIHATSU_PATH =
  'M12 2L3 7.5 7.5 19h9L21 7.5 12 2zm0 4.2l5.1 3.3-2.5 6.8H9.4L6.9 9.5 12 6.2z';

const SRI_LANKA_BRANDS: BrandLogoEntry[] = [
  { name: 'Toyota', svgPath: siToyota.path, href: '/shop?q=Toyota' },
  { name: 'Honda', svgPath: siHonda.path, href: '/shop?q=Honda' },
  { name: 'Suzuki', svgPath: siSuzuki.path, href: '/shop?q=Suzuki' },
  { name: 'Mitsubishi', svgPath: siMitsubishi.path, href: '/shop?q=Mitsubishi' },
  { name: 'Nissan', svgPath: siNissan.path, href: '/compatibility' },
  { name: 'Mazda', svgPath: siMazda.path, href: '/compatibility' },
  { name: 'Hyundai', svgPath: siHyundai.path, href: '/compatibility' },
  { name: 'Kia', svgPath: siKia.path, href: '/compatibility' },
  { name: 'Subaru', svgPath: siSubaru.path, href: '/compatibility' },
  { name: 'MG', svgPath: siMg.path, href: '/compatibility' },
  { name: 'Isuzu', svgPath: ISUZU_PATH, href: '/compatibility' },
  { name: 'Daihatsu', svgPath: DAIHATSU_PATH, href: '/compatibility' },
];

function BrandCard({ brand }: { brand: BrandLogoEntry }) {
  return (
    <Link
      href={brand.href}
      className="group shrink-0 rounded-2xl bg-white border border-gray-200/90 hover:border-[#08264B] shadow-xs hover:shadow-md px-5 py-3.5 flex items-center gap-3.5 transition"
    >
      <svg
        viewBox="0 0 24 24"
        className="w-7 h-7 fill-[#08264B] group-hover:fill-[#EF1717] transition-colors shrink-0"
        aria-hidden="true"
      >
        <path d={brand.svgPath} />
      </svg>
      <span className="font-heading font-bold text-sm sm:text-base text-[#08264B] whitespace-nowrap">
        {brand.name}
      </span>
    </Link>
  );
}

export function BrandMarquee() {
  return (
    <section
      aria-label="Popular Vehicle Brands in Sri Lanka"
      className="bg-[#F8FAFF] border-y border-gray-200/80 py-7 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-heading font-bold text-[11px] uppercase tracking-[0.16em] text-[#EF1717]">
            Sri Lanka Fleet Coverage
          </p>
          <h2 className="font-heading font-bold text-lg sm:text-xl text-[#08264B]">
            Trusted Parts for Sri Lanka&apos;s Popular Vehicle Brands
          </h2>
        </div>
        <Link
          href="/compatibility"
          className="text-xs font-heading font-bold text-[#08264B] hover:text-[#EF1717] transition"
        >
          Match Exact Vehicle →
        </Link>
      </div>

      {/* Continuous Right-to-Left Marquee Track */}
      <div className="relative overflow-hidden marquee-mask">
        <div className="animate-brand-marquee">
          <div className="flex items-center gap-4 pr-4 shrink-0">
            {SRI_LANKA_BRANDS.map((brand) => (
              <BrandCard key={brand.name} brand={brand} />
            ))}
          </div>
          <div className="flex items-center gap-4 pr-4 shrink-0" aria-hidden="true">
            {SRI_LANKA_BRANDS.map((brand) => (
              <BrandCard key={`dup-${brand.name}`} brand={brand} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
