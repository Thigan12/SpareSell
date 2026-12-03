import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  PackageCheck,
  ReceiptText,
  ScanBarcode,
} from 'lucide-react';
import { formatLkr } from '@sparesell/shared';
import { AlertBanner, Badge, Card, SectionHeading } from '@sparesell/ui';
import { getServerShopSession } from '@/server/auth/session';
import { getDashboardSummary } from '@/server/services/persistent-pos';

export const dynamic = 'force-dynamic';

export default async function OverviewPage() {
  const session = await getServerShopSession();
  if (!session) {
    redirect('/login');
  }

  const summary = await getDashboardSummary(session.shopId);
  if (!summary) {
    redirect('/login');
  }

  const totalAlerts = summary.lowStockCount + summary.outOfStockCount;

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Overview"
        subtitle={`Branch dashboard for ${summary.shop.name}`}
        action={
          <Link
            href="/pos-billing"
            className="inline-flex items-center gap-2 rounded-xl bg-[#EF1717] px-4 py-2.5 font-heading text-xs font-bold text-white hover:bg-[#D61212] transition-colors shadow-sm"
          >
            <ScanBarcode className="h-4 w-4" />
            <span>New Walk-In Bill</span>
          </Link>
        }
      />

      {totalAlerts > 0 && (
        <AlertBanner
          variant="critical"
          badgeLabel="LOW STOCK"
          message={`${totalAlerts} spare part item(s) are running low or out of stock.`}
          action={
            <Link
              href="/stock"
              className="font-heading text-xs font-bold text-[#EF1717] underline"
            >
              View Stock
            </Link>
          }
        />
      )}

      {/* 4 Actionable KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="border-[#E5E7EB]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Today&apos;s Counter Sales
              </p>
              <p className="mt-1.5 font-heading text-2xl font-extrabold text-[#08264B]">
                {formatLkr(summary.todayWalkInSalesLkr)}
              </p>
              <p className="mt-1 text-xs text-[#6B7280]">
                {summary.todayWalkInInvoicesCount} bill(s) issued
              </p>
            </div>
            <div className="rounded-xl bg-[#E6F0FF] p-2.5 text-[#08264B]">
              <ReceiptText className="h-5 w-5" />
            </div>
          </div>
        </Card>

        <Card className="border-[#E5E7EB]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Online Orders to Pack
              </p>
              <p className="mt-1.5 font-heading text-2xl font-extrabold text-[#EF1717]">
                {summary.pendingOnlineSubOrdersCount}
              </p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Awaiting packing &amp; handover
              </p>
            </div>
            <div className="rounded-xl bg-red-50 p-2.5 text-[#EF1717]">
              <PackageCheck className="h-5 w-5" />
            </div>
          </div>
        </Card>

        <Card className="border-[#E5E7EB]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Low Stock Items
              </p>
              <p className="mt-1.5 font-heading text-2xl font-extrabold text-[#08264B]">
                {totalAlerts}
              </p>
              <p className="mt-1 text-xs text-[#6B7280]">
                {summary.outOfStockCount} out of stock
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
        </Card>

        <Card className="border-[#E5E7EB]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Incoming Restocks
              </p>
              <p className="mt-1.5 font-heading text-2xl font-extrabold text-[#08264B]">
                {summary.scheduledArrivalsCount}
              </p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Batches scheduled
              </p>
            </div>
            <div className="rounded-xl bg-[#E6F0FF] p-2.5 text-[#08264B]">
              <CalendarClock className="h-5 w-5" />
            </div>
          </div>
        </Card>
      </div>

      {/* Main Queues Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Urgent Online Sub-Orders */}
        <Card>
          <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[#E5E7EB]">
            <div>
              <h2 className="font-heading text-sm font-bold text-[#08264B]">
                Online Sub-Orders
              </h2>
              <p className="text-xs text-[#6B7280]">
                Pick parts by rack location
              </p>
            </div>
            <Link
              href="/online-orders"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#08264B] hover:text-[#EF1717] transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-3.5 space-y-2.5">
            {summary.urgentOnlineOrders.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6B7280]">
                No pending online orders right now.
              </p>
            ) : (
              summary.urgentOnlineOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] p-3 hover:border-[#08264B]/30 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-heading text-xs font-bold text-[#08264B]">
                        {order.subOrderNumber}
                      </span>
                      <Badge variant="verified">
                        {order.paymentBadge === 'ADMIN_VERIFIED_SLIP'
                          ? 'Slip Verified'
                          : 'COD Approved'}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-[#6B7280] truncate">
                      {order.customerCity} · {order.lines.length} item(s) · Due {order.dispatchDeadline}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    {session.role === 'SHOP_OWNER' && order.shopBasePayoutLkr !== undefined && (
                      <p className="font-heading text-xs font-bold text-[#08264B]">
                        {formatLkr(order.shopBasePayoutLkr)}
                      </p>
                    )}
                    <span className="text-[10px] font-semibold text-[#EF1717]">
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Low Stock Items */}
        <Card>
          <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[#E5E7EB]">
            <div>
              <h2 className="font-heading text-sm font-bold text-[#08264B]">
                Low Stock Alert
              </h2>
              <p className="text-xs text-[#6B7280]">
                Parts below reorder threshold
              </p>
            </div>
            <Link
              href="/stock"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#08264B] hover:text-[#EF1717] transition-colors"
            >
              <span>Manage Stock</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-3.5 space-y-2.5">
            {summary.lowStockItems.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6B7280]">
                All items have sufficient stock.
              </p>
            ) : (
              summary.lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-heading text-xs font-bold text-[#08264B]">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#6B7280]">
                      SKU: {item.sku} · Rack {item.rackLocation}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <Badge
                      variant={item.stockQty <= 0 ? 'red' : 'warning'}
                    >
                      {item.stockQty} left
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Recent Counter Invoices */}
      <Card>
        <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[#E5E7EB]">
          <div>
            <h2 className="font-heading text-sm font-bold text-[#08264B]">
              Recent Walk-In Invoices
            </h2>
            <p className="text-xs text-[#6B7280]">
              Latest counter sales issued
            </p>
          </div>
          <Link
            href="/invoices"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#08264B] hover:text-[#EF1717] transition-colors"
          >
            <span>All Invoices</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                <th className="py-2.5 pr-4">Invoice #</th>
                <th className="py-2.5 pr-4">Customer</th>
                <th className="py-2.5 pr-4">Cashier</th>
                <th className="py-2.5 pr-4">Payment</th>
                <th className="py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {summary.recentInvoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-2.5 pr-4 font-mono font-bold text-[#08264B]">
                    {inv.invoiceNumber}
                  </td>
                  <td className="py-2.5 pr-4">
                    <span className="font-semibold text-[#08264B]">
                      {inv.customerName}
                    </span>
                    {inv.vehicleReg && (
                      <span className="ml-2 rounded bg-[#E6F0FF] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#08264B]">
                        {inv.vehicleReg}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-4 text-[#6B7280]">{inv.cashierName}</td>
                  <td className="py-2.5 pr-4">
                    <Badge variant="lightBlue">{inv.paymentMode}</Badge>
                  </td>
                  <td className="py-2.5 text-right font-heading font-bold text-[#08264B]">
                    {formatLkr(inv.grandTotalLkr)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
