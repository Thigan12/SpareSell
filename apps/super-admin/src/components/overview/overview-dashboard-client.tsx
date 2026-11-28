'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Clock,
  DollarSign,
  FileCheck2,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { formatLkr, type SuperAdminSessionUser } from '@sparesell/shared';
import type { OverviewSummaryData } from '@/server/services/overview-summary-service';

interface OverviewDashboardClientProps {
  user: SuperAdminSessionUser;
  initialData: OverviewSummaryData;
  forbiddenTarget?: string;
  forbiddenRole?: string;
}

export function OverviewDashboardClient({
  user,
  initialData,
  forbiddenTarget,
  forbiddenRole,
}: OverviewDashboardClientProps) {
  const [data, setData] = React.useState<OverviewSummaryData>(initialData);
  const [refreshing, setRefreshing] = React.useState(false);
  const [lastRefreshedText, setLastRefreshedText] = React.useState<string>('Just now');

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const res = await fetch('/api/v1/overview/summary');
      if (res.ok) {
        const json: OverviewSummaryData = await res.json();
        setData(json);
        setLastRefreshedText(new Date().toLocaleTimeString('en-LK', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      }
    } catch {
      // transient network error
    } finally {
      setRefreshing(false);
    }
  }

  const { metrics, recentWatchdogAlerts, recentPendingSlips, courierAllocation, warehouseStatus } = data;

  return (
    <div className="space-y-6">
      {/* Role-Based Forbidden Redirect Warning */}
      {forbiddenTarget && (
        <div
          role="alert"
          className="p-4 bg-racingRedLight border-l-4 border-racingRed rounded-xl flex items-start gap-3 shadow-alert"
        >
          <ShieldAlert className="w-5 h-5 text-racingRed shrink-0 mt-0.5" />
          <div className="text-xs">
            <h4 className="font-heading font-bold text-red-900 text-sm">
              Role Access Restricted
            </h4>
            <p className="text-red-800 mt-0.5">
              Your role <strong className="font-mono font-bold uppercase">{forbiddenRole}</strong>{' '}
              does not have administrative clearance to access{' '}
              <code className="bg-red-200/60 px-1 py-0.5 rounded font-mono text-[11px] text-red-950 font-bold">
                {forbiddenTarget}
              </code>
              . This event has been recorded in the central audit sequence.
            </p>
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slateBorder">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-brandNavy tracking-tight">
              Platform Overview
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Live Telemetry &bull; {lastRefreshedText}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Logged in as <strong className="text-slateText">{user.name}</strong> ({user.role.replace('_', ' ')}) &bull; Consolidated catalog pricing, margin watchdog &amp; dispatch operations
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slateBorder bg-white text-slate-700 text-xs font-heading font-semibold hover:bg-slate-50 transition-all shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-brandNavy' : ''}`} />
            <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>

          {metrics.marginAlertsCount > 0 && (
            <Link
              href="/pricing-discounts?tab=watchdog"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-racingRed text-white text-xs font-heading font-bold hover:bg-racingRedHover transition-all shadow-sm"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{metrics.marginAlertsCount} Margin Alert{metrics.marginAlertsCount > 1 ? 's' : ''}</span>
            </Link>
          )}
        </div>
      </div>

      {/* 6 Real-Time Primary Executive KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* KPI 1: Total Platform GMV */}
        <div className="bg-white p-5 rounded-2xl border border-slateBorder shadow-card hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-heading font-bold uppercase tracking-wider text-slate-600">
              Total Platform GMV
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-heading font-black text-brandNavy">
            {formatLkr(metrics.totalGmvLkr)}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-emerald-600 font-bold flex items-center gap-1">
              <span>{metrics.totalOrdersCount} master orders</span>
            </span>
            <span className="text-slate-400 font-medium">Bank Wire &bull; COD</span>
          </div>
        </div>

        {/* KPI 2: Margin Protection Alerts */}
        <div className={`bg-white p-5 rounded-2xl shadow-card relative overflow-hidden group border-2 ${
          metrics.marginAlertsCount > 0 ? 'border-racingRed' : 'border-slateBorder'
        }`}>
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className={`text-xs font-heading font-bold uppercase tracking-wider flex items-center gap-1.5 ${
              metrics.marginAlertsCount > 0 ? 'text-racingRed' : 'text-slate-600'
            }`}>
              {metrics.marginAlertsCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-racingRed" />
              )}
              Margin Protection Alerts
            </span>
            <div className="w-8 h-8 rounded-lg bg-racingRedLight text-racingRed flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-2xl sm:text-3xl font-heading font-black ${
            metrics.marginAlertsCount > 0 ? 'text-racingRed' : 'text-brandNavy'
          }`}>
            {metrics.marginAlertsCount} {metrics.marginAlertsCount === 1 ? 'Item' : 'Items'} Breached
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className={metrics.criticalLossCount > 0 ? 'text-red-700 font-semibold' : 'text-slate-500'}>
              {metrics.criticalLossCount} Negative Loss &bull; {metrics.warningCount} Low Margin
            </span>
            <Link
              href="/pricing-discounts"
              className="text-racingRed font-bold hover:underline inline-flex items-center gap-0.5"
            >
              <span>Resolve</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* KPI 3: Pending Bank Slips Queue */}
        <div className="bg-white p-5 rounded-2xl border border-slateBorder shadow-card hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-heading font-bold uppercase tracking-wider text-slate-600">
              Pending Bank Slips
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-heading font-black text-brandNavy">
            {metrics.pendingSlipsCount} Orders Awaiting
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-amber-700 font-semibold">
              {metrics.suspectedFraudCount > 0 ? `${metrics.suspectedFraudCount} Fraud Suspicion Flag` : 'All references valid'}
            </span>
            <Link
              href="/payments"
              className="text-brandNavy font-bold hover:underline inline-flex items-center gap-0.5"
            >
              <span>Audit Queue</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* KPI 4: Active Orders in Dispatch */}
        <div className="bg-white p-5 rounded-2xl border border-slateBorder shadow-card hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-heading font-bold uppercase tracking-wider text-slate-600">
              Orders in Dispatch
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-heading font-black text-brandNavy">
            {metrics.activeOrdersCount} Sub-Orders
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">
              {warehouseStatus.directPartnerPickupCount} Partner Shops &bull; {warehouseStatus.crossDockPackagesCount} Central WH
            </span>
            <span className="text-emerald-600 font-bold">In Progress</span>
          </div>
        </div>

        {/* KPI 5: Warehouse Central Stock Valuation */}
        <div className="bg-white p-5 rounded-2xl border border-slateBorder shadow-card hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-heading font-bold uppercase tracking-wider text-slate-600">
              Central Warehouse Stock
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-heading font-black text-brandNavy">
            {formatLkr(metrics.warehouseStockValuationLkr)}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Orugodawatta Logistics Hub</span>
            <span className="text-slate-600 font-medium">{metrics.warehouseAvailableUnits} units available</span>
          </div>
        </div>

        {/* KPI 6: Partner Shop Payouts Due */}
        <div className="bg-white p-5 rounded-2xl border border-slateBorder shadow-card hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-heading font-bold uppercase tracking-wider text-slate-600">
              Partner Payouts Due
            </span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-heading font-black text-brandNavy">
            {formatLkr(metrics.pendingPayoutsDueLkr)}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">{metrics.pendingPayoutShopsCount} Verified Partner Shops</span>
            <Link href="/shops" className="text-brandNavy font-semibold hover:underline">
              View Ledger &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* URGENT ACTION SECTION: Margin Protection Watchdog Table */}
      <div className="bg-white rounded-2xl border border-slateBorder p-5 sm:p-6 shadow-card">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slateBorder">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-racingRedLight text-racingRed flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-heading font-bold text-brandNavy">
                Critical Margin Protection Watchdog
              </h3>
              <p className="text-xs text-slate-500">
                Partner shop restock arrivals that compromise marketplace retail profitability
              </p>
            </div>
          </div>

          <Link
            href="/pricing-discounts"
            className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-brandNavy hover:text-racingRed transition-colors"
          >
            <span>Manage All Pricing &amp; Discounts</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {recentWatchdogAlerts.length === 0 ? (
          <div className="py-8 text-center text-slate-400">
            <p className="font-semibold text-slate-600">No active margin breaches</p>
            <p className="text-xs text-slate-400 mt-1">All catalog listings are maintaining healthy margins (&gt;8%).</p>
          </div>
        ) : (
          <div className="overflow-x-auto min-w-full">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slateBorder text-slate-400 font-heading font-bold text-[10px] uppercase tracking-wider">
                  <th className="py-2.5 px-3">Part Details</th>
                  <th className="py-2.5 px-3">Partner Shop</th>
                  <th className="py-2.5 px-3">New Base Cost</th>
                  <th className="py-2.5 px-3">Current Retail</th>
                  <th className="py-2.5 px-3">Gross Margin</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentWatchdogAlerts.map((alert) => {
                  const isLoss = alert.grossMarginLkr < 0;
                  return (
                    <tr
                      key={alert.id}
                      className={`transition-colors ${isLoss ? 'hover:bg-red-50/40 bg-red-50/20' : 'hover:bg-amber-50/30'}`}
                    >
                      <td className="py-3 px-3">
                        <div className="font-heading font-bold text-brandNavy">
                          {alert.productName}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          SKU: {alert.sku}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-700">{alert.shopName}</span>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-red-600">
                        {formatLkr(alert.shopBasePriceLkr)}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-700">
                        {formatLkr(alert.salePriceLkr)}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`font-mono font-bold ${isLoss ? 'text-racingRed' : 'text-amber-600'}`}>
                          {isLoss ? '-' : '+'}{formatLkr(Math.abs(alert.grossMarginLkr))} ({alert.marginPercent.toFixed(1)}%)
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          isLoss ? 'bg-racingRed text-white' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {isLoss ? 'CRITICAL: LOSS' : 'LOW MARGIN (<8%)'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Link
                          href={`/pricing-discounts?highlight=${alert.productId}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brandNavy text-white font-heading font-bold text-[11px] hover:bg-brandNavyDark transition-all shadow-sm"
                        >
                          <span>Fix Price</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* DUAL COLUMN SECTION: Bank Slips & Logistics Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Bank Slip Verification Queue Preview */}
        <div className="bg-white rounded-2xl border border-slateBorder p-5 sm:p-6 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <FileCheck2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-heading font-bold text-brandNavy">
                    High-Risk Bank Transfer Verification
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Verify customer deposit slips before stock release
                  </p>
                </div>
              </div>
              <Link
                href="/payments"
                className="text-xs font-heading font-semibold text-brandNavy hover:text-racingRed transition-colors"
              >
                View all ({metrics.pendingSlipsCount})
              </Link>
            </div>

            {recentPendingSlips.length === 0 ? (
              <div className="py-8 text-center text-slate-400">
                <p className="font-semibold text-slate-600">Verification queue is clear</p>
                <p className="text-xs text-slate-400 mt-1">No customer deposit slips awaiting review.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentPendingSlips.map((slip) => (
                  <div
                    key={slip.id}
                    className="p-3.5 rounded-xl border border-slateBorder bg-slateCanvas hover:border-brandNavy transition-all flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-xs text-brandNavy">
                          #{slip.orderNumber}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">
                          {slip.bankName.split(' ')[0] || 'Bank Wire'}
                        </span>
                        {slip.isDuplicateReference && (
                          <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-racingRed text-white">
                            DUPLICATE REF
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {slip.customerName} &bull; Ref: <code className="font-mono text-slate-800">{slip.bankReferenceNumber}</code>
                      </p>
                      <p className="text-[10px] text-slate-400">District: {slip.customerDistrict}</p>
                    </div>

                    <div className="text-right">
                      <div className="font-mono font-black text-sm text-brandNavy">
                        {formatLkr(slip.depositedAmountLkr)}
                      </div>
                      <Link
                        href={`/payments?order=${slip.orderNumber}`}
                        className="inline-flex items-center gap-1 text-[11px] font-heading font-bold text-racingRed hover:underline mt-1"
                      >
                        <span>Audit Slip</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Automated duplicate reference index: <strong className="text-emerald-600">Active</strong></span>
            <Link
              href="/payments"
              className="font-heading font-bold text-brandNavy hover:text-racingRed"
            >
              Enter Verification Queue &rarr;
            </Link>
          </div>
        </div>

        {/* Right Column: Multi-Merchant Order Splitting & Hub Dispatch */}
        <div className="bg-white rounded-2xl border border-slateBorder p-5 sm:p-6 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-heading font-bold text-brandNavy">
                    Multi-Merchant Splitting &amp; Dispatch
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Orugodawatta Logistics Hub cross-docking telemetry
                  </p>
                </div>
              </div>
              <Link
                href="/orders"
                className="text-xs font-heading font-semibold text-brandNavy hover:text-racingRed transition-colors"
              >
                All Orders ({metrics.totalOrdersCount})
              </Link>
            </div>

            {/* Courier Dispatch Distribution */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-1.5">
                  <span>Courier Partner Allocation (Active Orders)</span>
                  <span className="font-mono text-brandNavy font-bold">{courierAllocation.totalParcelsToday} Parcels</span>
                </div>
                <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden flex">
                  {courierAllocation.partners.map((p) => (
                    <div
                      key={p.name}
                      style={{ width: `${Math.max(p.percentage, 5)}%`, backgroundColor: p.color }}
                      className="h-full"
                      title={`${p.name} (${p.percentage}%)`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between text-[10px] text-slate-400 mt-1 gap-2">
                  {courierAllocation.partners.map((p) => (
                    <span key={p.name} className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                      {p.name.replace(' Delivery', '').replace(' Courier', '')} ({p.percentage}%)
                    </span>
                  ))}
                </div>
              </div>

              {/* Warehouse Dispatch Status Box */}
              <div className="p-3.5 bg-slateCanvas rounded-xl border border-slateBorder text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Cross-Dock Consolidation Queue:</span>
                  <strong className="text-brandNavy font-mono font-bold">{warehouseStatus.crossDockPackagesCount} packages</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Direct Partner Pickup Waybills:</span>
                  <strong className="text-brandNavy font-mono font-bold">{warehouseStatus.directPartnerPickupCount} sub-orders active</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Scheduled Handover:</span>
                  <strong className="text-emerald-700 font-bold">{warehouseStatus.nextScheduledHandover}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Warehouse location addressing: <strong className="font-mono text-brandNavy">{warehouseStatus.primaryBinZone}</strong></span>
            <Link
              href="/warehouse"
              className="font-heading font-bold text-brandNavy hover:text-racingRed"
            >
              Open Warehouse &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
