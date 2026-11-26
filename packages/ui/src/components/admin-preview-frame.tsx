import * as React from 'react';
import {
  BellRing,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  LayoutDashboard,
  ShieldCheck,
  Store,
  Tag,
  Warehouse,
} from 'lucide-react';
import { AlertBanner } from './alert-banner';
import { Badge } from './badge';
import { Button } from './button';

export interface AdminPreviewFrameProps {
  className?: string;
}

/**
 * Reusable Admin Console Shell Preview implementing the official SpareSell direction:
 * Navy sidebar (#08264B), White workspace (#FFFFFF), Racing Red alerts (#EF1717).
 * Demonstrates how Shop Stock / Base Price / Arriving Date flow into Super Admin E-Commerce Pricing.
 */
export function AdminPreviewFrame({ className = '' }: AdminPreviewFrameProps) {
  return (
    <div
      className={`rounded-3xl border border-gray-200 overflow-hidden shadow-xl bg-white flex flex-col md:flex-row ${className}`}
    >
      {/* Navy Sidebar (#08264B) */}
      <aside className="w-full md:w-64 bg-[#08264B] text-white p-5 flex flex-col justify-between shrink-0">
        <div>
          <div className="pb-4 border-b border-white/10">
            <div className="font-heading font-extrabold italic text-xl">
              <span className="text-white">Spare</span>
              <span className="text-[#EF1717]">Sell</span>
            </div>
            <p className="text-[11px] text-blue-200 mt-0.5">
              SpareSell Admin &amp; Catalog Control
            </p>
          </div>

          <nav className="mt-4 space-y-1.5 text-xs font-heading font-semibold">
            <div className="px-3 py-2.5 rounded-xl bg-white/15 text-white flex items-center justify-between">
              <span className="flex items-center gap-2">
                <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                Catalog &amp; Pricing
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#EF1717] text-[10px]">
                3 Alerts
              </span>
            </div>
            <div className="px-3 py-2.5 rounded-xl text-blue-100 flex items-center gap-2">
              <Boxes className="w-4 h-4" aria-hidden="true" />
              Shop Stock &amp; Arrivals
            </div>
            <div className="px-3 py-2.5 rounded-xl text-blue-100 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                Bank Slip Verification
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#EF1717] text-[10px]">
                2
              </span>
            </div>
            <div className="px-3 py-2.5 rounded-xl text-blue-100 flex items-center gap-2">
              <Store className="w-4 h-4" aria-hidden="true" />
              Connected Shops (POS)
            </div>
            <div className="px-3 py-2.5 rounded-xl text-blue-100 flex items-center gap-2">
              <Warehouse className="w-4 h-4" aria-hidden="true" />
              Central Warehouse
            </div>
            <div className="px-3 py-2.5 rounded-xl text-blue-100 flex items-center gap-2">
              <Tag className="w-4 h-4" aria-hidden="true" />
              Discounts &amp; Promos
            </div>
          </nav>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 text-[11px] text-blue-200 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#EF1717] shrink-0" aria-hidden="true" />
          <span>Shop cost hidden from buyers. Super Admin sets final LKR price.</span>
        </div>
      </aside>

      {/* White Workspace (#FFFFFF) */}
      <div className="flex-1 bg-white p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200">
          <div>
            <h3 className="font-heading font-bold text-lg sm:text-xl text-[#08264B]">
              Super Admin Pricing, Stock Intake &amp; Slip Queue
            </h3>
            <p className="text-xs text-[#6B7280]">
              Navy Sidebar (#08264B) • White Workspace (#FFFFFF) • Racing Red Alerts (#EF1717)
            </p>
          </div>
          <Badge variant="lightBlue">
            <BellRing className="w-3 h-3" aria-hidden="true" />
            Live Shop Sync Ready
          </Badge>
        </div>

        {/* Racing Red Alerts (#EF1717) */}
        <div className="space-y-3">
          <AlertBanner
            variant="critical"
            badgeLabel="MARGIN ALERT"
            message={
              <>
                <strong>Colombo Genuine Motors</strong> updated shop base price on arriving batch (
                <strong>2026-12-03</strong>) for <em>Brembo P83106N</em> — review E-Commerce Sale Price.
              </>
            }
            action={
              <Button size="sm" variant="primary">
                Adjust Website Price
              </Button>
            }
          />
          <AlertBanner
            variant="critical"
            badgeLabel="BANK SLIP PENDING"
            message={
              <>
                Order <strong>ORD-2026-8849</strong> (LKR 18,900) uploaded Bank Slip{' '}
                <code className="font-mono text-xs">BOC-88241.webp</code> — awaiting Super Admin approval.
              </>
            }
            action={
              <Button size="sm" variant="accent">
                Verify Slip
              </Button>
            }
          />
        </div>

        {/* Curated Catalog Pricing Preview Table */}
        <div className="border border-gray-200 rounded-2xl overflow-hidden">
          <div className="bg-[#E6F0FF] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-heading font-bold text-xs text-[#08264B] flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              Shop Feed → Super Admin Website Listing Control
            </span>
            <span className="text-[11px] font-medium text-[#6B7280]">
              Only published items &amp; Admin LKR prices appear on sparesell.lk
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-[#6B7280] font-heading font-semibold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Part &amp; Brand</th>
                  <th className="px-4 py-3">Shop Stock &amp; Arriving Date</th>
                  <th className="px-4 py-3">Shop Base Price</th>
                  <th className="px-4 py-3">Website Sale Price</th>
                  <th className="px-4 py-3">Show on Site</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 text-[#08264B]">
                <tr>
                  <td className="px-4 py-3">
                    <p className="font-heading font-bold">Toyota Oil Filter (90915-YZZE1)</p>
                    <p className="text-[11px] text-[#6B7280]">Brand: Toyota Genuine • Type: OEM</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">42 units in Colombo</p>
                    <p className="text-[11px] text-[#6B7280]">Arrived: 2026-11-20</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-[#6B7280]">LKR 2,750</td>
                  <td className="px-4 py-3">
                    <p className="font-heading font-bold text-[#08264B]">LKR 3,450</p>
                    <p className="text-[11px] text-[#EF1717] font-semibold">Discount from LKR 4,100</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="verified">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      Published
                    </Badge>
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3">
                    <p className="font-heading font-bold">Enkei PF01 16&quot; Alloy Rim Set</p>
                    <p className="text-[11px] text-[#6B7280]">Brand: Enkei • Type: Performance</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#EF1717]">0 units (Restocking)</p>
                    <p className="text-[11px] text-[#08264B]">Arriving: 2026-12-05</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-[#6B7280]">LKR 48,000</td>
                  <td className="px-4 py-3">
                    <p className="font-heading font-bold text-[#08264B]">LKR 56,500</p>
                    <p className="text-[11px] text-[#6B7280]">Pre-order enabled</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="lightBlue">Arriving Badge</Badge>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
