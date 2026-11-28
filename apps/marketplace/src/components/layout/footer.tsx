import Image from 'next/image';
import Link from 'next/link';
import { Facebook, Instagram, Youtube, Globe } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-[#08264B] text-white mt-10 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-0 lg:divide-x lg:divide-white/10">
        {/* Column 1: Brand */}
        <div className="lg:pr-8 space-y-3">
          <div className="flex items-center gap-3">
            <Image
              src="/brand/sparesell-emblem-navy.webp"
              alt="SpareSell Official Emblem"
              width={44}
              height={44}
              className="rounded-xl border border-white/15"
            />
            <div className="font-heading font-extrabold italic text-xl">
              <span className="text-white">Spare</span>
              <span className="text-[#EF1717]">Sell</span>
            </div>
          </div>
          <p className="text-xs text-blue-200 leading-relaxed">
            Genuine Parts. Smart Prices. Real-time spare parts inventory synced
            from verified Sri Lankan auto shops &amp; SpareSell Warehouse.
          </p>
        </div>

        {/* Column 2: Quick Links */}
        <div className="lg:px-8">
          <h4 className="font-heading font-bold text-sm mb-3">Quick Links</h4>
          <ul className="space-y-2 text-xs text-blue-200">
            <li>
              <Link href="/" className="hover:text-white transition">
                Home
              </Link>
            </li>
            <li>
              <Link href="/shop" className="hover:text-white transition">
                Shop Spare Parts
              </Link>
            </li>
            <li>
              <Link href="/categories" className="hover:text-white transition">
                Categories
              </Link>
            </li>
            <li>
              <Link href="/compatibility" className="hover:text-white transition">
                Vehicle Compatibility
              </Link>
            </li>
            {/* Phase 2: Connected Partner Shops directory
            <li>
              <Link href="/shops" className="hover:text-white transition">
                Verified Shops
              </Link>
            </li>
            */}
          </ul>
        </div>

        {/* Column 3: Customer Care */}
        <div className="lg:px-8">
          <h4 className="font-heading font-bold text-sm mb-3">Customer Care</h4>
          <ul className="space-y-2 text-xs text-blue-200">
            <li>
              <Link href="/support" className="hover:text-white transition">
                Contact Us
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-white transition">
                Track Order
              </Link>
            </li>
            <li>
              <Link href="/garage" className="hover:text-white transition">
                My Garage
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="hover:text-white transition">
                Checkout (LKR)
              </Link>
            </li>
            <li>
              <Link
                href="/design-system"
                className="text-[#EF1717] font-semibold hover:underline"
              >
                UI System &amp; Admin Preview
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 4: Policies */}
        <div className="lg:px-8">
          <h4 className="font-heading font-bold text-sm mb-3">Policies</h4>
          <ul className="space-y-2 text-xs text-blue-200">
            <li>
              <Link href="/terms" className="hover:text-white transition">
                Terms &amp; Conditions
              </Link>
            </li>
            <li>
              <Link
                href="/terms#refund-policy"
                className="hover:text-white transition"
              >
                Refund &amp; Return Policy
              </Link>
            </li>
            <li>
              <Link
                href="/terms#fitment-guarantee"
                className="hover:text-white transition"
              >
                100% Fitment Guarantee
              </Link>
            </li>
            <li>
              <Link
                href="/terms#cod-shipping"
                className="hover:text-white transition"
              >
                Shipping, Bank Slip &amp; COD
              </Link>
            </li>
            <li>
              <Link
                href="/login?tab=merchant"
                className="hover:text-white transition"
              >
                Partner Shop Onboarding
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 5: Follow Us */}
        <div className="lg:pl-8 space-y-3">
          <h4 className="font-heading font-bold text-sm">Follow Us</h4>
          <div className="flex items-center gap-2.5">
            <Link
              href="/support"
              aria-label="SpareSell YouTube"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#EF1717] flex items-center justify-center transition"
            >
              <Youtube className="w-4 h-4" />
            </Link>
            <Link
              href="/support"
              aria-label="SpareSell Instagram"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#EF1717] flex items-center justify-center transition"
            >
              <Instagram className="w-4 h-4" />
            </Link>
            <Link
              href="/support"
              aria-label="SpareSell Facebook"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#EF1717] flex items-center justify-center transition"
            >
              <Facebook className="w-4 h-4" />
            </Link>
            {/* Phase 2: restore href="/shops" when Connected Partner Shops launches */}
            <Link
              href="/"
              aria-label="SpareSell Sri Lanka"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#EF1717] flex items-center justify-center transition"
            >
              <Globe className="w-4 h-4" />
            </Link>
          </div>
          <p className="text-xs text-blue-200 pt-1">
            Hotline: <strong className="text-white">+94 11 2 884 900</strong>
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-blue-300 px-4">
        © 2026 SpareSell Sri Lanka (Pvt) Ltd. All prices in LKR. Multi-Tenant
        Ecosystem.
      </div>
    </footer>
  );
}
