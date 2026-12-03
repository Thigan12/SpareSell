import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Banknote,
  Building2,
  FileText,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { AlertBanner, Card, SectionHeading, getButtonClasses } from '@sparesell/ui';

export const metadata: Metadata = {
  title: 'Terms & Conditions and Refund Policy',
  description:
    'SpareSell Sri Lanka marketplace Terms & Conditions, 7-day Refund & Return Policy, 100% Vehicle Fitment Guarantee, Bank Slip Verification, and COD Delivery Terms.',
};

const POLICY_SECTIONS = [
  { id: 'general-terms', label: '1. Marketplace Terms' },
  { id: 'refund-policy', label: '2. Refund & Return Policy' },
  { id: 'fitment-guarantee', label: '3. Fitment Guarantee' },
  { id: 'bank-slip-terms', label: '4. Bank Slip Rules' },
  { id: 'cod-shipping', label: '5. COD & Delivery' },
] as const;

export default function TermsPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <SectionHeading
        as="h1"
        eyebrow="Legal & Customer Protection"
        title="Terms & Conditions and Refund Policy"
        subtitle="Clear Sri Lankan marketplace policies covering curated LKR pricing, Bank Slip verification, Cash on Delivery, and 7-day fitment refunds."
      />

      {/* Quick Anchor Navigation Pills */}
      <nav
        aria-label="Policy Sections"
        className="flex flex-wrap gap-2 pb-2 border-b border-gray-200"
      >
        {POLICY_SECTIONS.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className="px-3.5 py-1.5 rounded-full bg-[#E6F0FF] hover:bg-[#08264B] text-[#08264B] hover:text-white font-heading font-semibold text-xs transition"
          >
            {sec.label}
          </a>
        ))}
      </nav>

      {/* Section 1: General Marketplace Terms */}
      <Card id="general-terms" className="scroll-mt-24 space-y-3">
        <div className="flex items-center gap-2.5">
          <FileText className="w-5 h-5 text-[#08264B]" aria-hidden="true" />
          <h2 className="font-heading font-bold text-lg sm:text-xl text-[#08264B]">
            1. General Marketplace Terms &amp; Curated LKR Pricing
          </h2>
        </div>
        <div className="text-xs sm:text-sm text-[#6B7280] space-y-2.5 leading-relaxed">
          <p>
            SpareSell Marketplace (<strong className="text-[#08264B]">sparesell.lk</strong>)
            operates as a multi-merchant automotive spare parts platform connecting
            Sri Lankan partner auto shops and SpareSell Central Warehouse.
          </p>
          <p>
            All product titles, brands, condition classifications (Genuine OEM,
            Aftermarket, or Japan Reconditioned), promotional discounts, and final
            selling prices displayed in Sri Lankan Rupees (LKR) are curated and
            approved by SpareSell Administration.
          </p>
          <p>
            Live inventory quantities and scheduled arriving dates reflect synced
            updates from connected shop POS counters and central warehouse stock;
            orders are confirmed once payment or COD verification succeeds.
          </p>
        </div>
      </Card>

      {/* Section 2: Refund & Return Policy */}
      <Card
        id="refund-policy"
        className="scroll-mt-24 border-l-4 border-l-[#EF1717] space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <RotateCcw className="w-5 h-5 text-[#EF1717]" aria-hidden="true" />
          <h2 className="font-heading font-bold text-lg sm:text-xl text-[#08264B]">
            2. Warranty, Returns &amp; Refund Policy
          </h2>
        </div>

        <AlertBanner
          variant="critical"
          badgeLabel="7-DAY RETURN WINDOW & MANUFACTURER WARRANTY"
          message="Eligible unused parts in sealed original packaging may be returned within 7 calendar days of delivery across Sri Lanka. Approved manufacturer warranty claims are handled per item warranty terms shown at checkout."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-[#6B7280] leading-relaxed">
          <div className="p-4 rounded-xl bg-[#F4F7FC] space-y-1.5">
            <h3 className="font-heading font-bold text-sm text-[#08264B]">
              Eligibility &amp; Inspection Conditions
            </h3>
            <ul className="space-y-1.5 list-disc pl-4">
              <li>
                Part must be uninstalled, unmounted, free of grease/oil marks, and
                in original manufacturer packaging with intact seals/labels.
              </li>
              <li>
                Customer Order Reference (e.g., <code className="font-mono">ORD-2026-...</code>)
                must be submitted via the{' '}
                <Link href="/support" className="text-[#EF1717] font-semibold hover:underline">
                  Support &amp; Returns Center
                </Link>
                {' '}with a private case tracking key.
              </li>
              <li>
                Returned items undergo physical inspection at the fulfilling partner
                shop or SpareSell Central Hub before refund approval or restocking.
              </li>
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-[#F4F7FC] space-y-1.5">
            <h3 className="font-heading font-bold text-sm text-[#08264B]">
              Refund Timelines &amp; Warranty Coverage
            </h3>
            <ul className="space-y-1.5 list-disc pl-4">
              <li>
                <strong className="text-[#08264B]">LKR Bank Refund:</strong>{' '}
                Processed within 3–5 business days after return inspection passes
                (for verified Bank Transfer and settled COD orders).
              </li>
              <li>
                <strong className="text-[#08264B]">Wrong Fitment / Damaged:</strong>{' '}
                Complimentary return pickup and full LKR refund including district
                courier fee when caused by SpareSell fitment or packing error.
              </li>
              <li>
                <strong className="text-[#08264B]">Manufacturer Warranty &amp; Non-Returnable Items:</strong>{' '}
                Batteries and covered OEM parts carry their listed warranty term with
                invoice/serial inspection. Opened electrical sensors, test-fitted
                spark plugs, or unsealed bulbs are non-returnable unless defective on
                arrival.
              </li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Section 3: 100% Vehicle Fitment Guarantee */}
      <Card id="fitment-guarantee" className="scroll-mt-24 space-y-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#08264B]" aria-hidden="true" />
          <h2 className="font-heading font-bold text-lg sm:text-xl text-[#08264B]">
            3. 100% Vehicle Fitment Guarantee
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
          When you match your exact Make, Model, Generation Year, Trim, and Engine
          Code in our{' '}
          <Link href="/compatibility" className="text-[#08264B] font-semibold underline">
            Vehicle Compatibility Selector
          </Link>{' '}
          (or confirm your chassis number via WhatsApp Support prior to dispatch),
          any part badged <strong className="text-[#08264B]">Verified Fitment</strong> is
          guaranteed to match your vehicle specification. If it does not fit, SpareSell
          arranges complimentary courier collection and either dispatches the exact
          replacement or issues a full LKR refund.
        </p>
      </Card>

      {/* Section 4: Bank Transfer Slip Verification */}
      <Card id="bank-slip-terms" className="scroll-mt-24 space-y-3">
        <div className="flex items-center gap-2.5">
          <Building2 className="w-5 h-5 text-[#08264B]" aria-hidden="true" />
          <h2 className="font-heading font-bold text-lg sm:text-xl text-[#08264B]">
            4. Bank Transfer Slip Upload &amp; Replacement
          </h2>
        </div>
        <div className="text-xs sm:text-sm text-[#6B7280] space-y-2 leading-relaxed">
          <p>
            Bank slip uploads accept WebP, PNG, JPG, or PDF files up to 5 MB and are
            stored in private encrypted storage accessible strictly to SpareSell
            Super Admin for verification against the verified receiving account.
          </p>
          <p>
            Stock is reserved for 48 hours when you submit a Bank Slip order. If a
            slip is rejected (due to an unclear image, amount mismatch, or duplicate
            reference), reserved stock is released and you will see the rejection
            reason in My Orders along with a secure option to upload a replacement
            bank slip if the parts remain in stock.
          </p>
        </div>
      </Card>

      {/* Section 5: Cash on Delivery & Islandwide Shipping */}
      <Card id="cod-shipping" className="scroll-mt-24 space-y-3">
        <div className="flex items-center gap-2.5">
          <Banknote className="w-5 h-5 text-[#EF1717]" aria-hidden="true" />
          <h2 className="font-heading font-bold text-lg sm:text-xl text-[#08264B]">
            5. Cash on Delivery (COD) &amp; District Delivery Terms
          </h2>
        </div>
        <div className="text-xs sm:text-sm text-[#6B7280] space-y-2 leading-relaxed">
          <p>
            Cash on Delivery (COD) is supported across all listed Sri Lankan delivery
            districts for orders up to <strong className="text-[#08264B]">LKR 50,000</strong>.
            Orders exceeding LKR 50,000 require Bank Transfer + Slip Upload.
          </p>
          <p>
            Unconfirmed COD orders reserve inventory for 48 hours and may be
            self-cancelled from My Orders before confirmation or expire automatically
            after 48 hours. Delivery fees and estimated arrival dates are quoted per
            district and parcel split at checkout before payment.
          </p>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <p className="text-xs text-[#6B7280]">
          Questions about a return or bank refund? Our Colombo fitment &amp; billing
          desk responds within 4 business hours.
        </p>
        <Link
          href="/support"
          className={getButtonClasses({ variant: 'primary', size: 'md' })}
        >
          Open Support &amp; Returns Form
        </Link>
      </div>
    </div>
  );
}
