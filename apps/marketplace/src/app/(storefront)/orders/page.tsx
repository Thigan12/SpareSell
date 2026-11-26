'use client';

import Link from 'next/link';
import { Banknote, Building2, FileCheck2, MapPin } from 'lucide-react';
import { formatLkr } from '@sparesell/shared';
import { Badge, Card, SectionHeading, getButtonClasses } from '@sparesell/ui';
import { useMarketplace } from '@/components/cart/marketplace-context';

const PAYMENT_STATUS_BADGE: Record<
  string,
  { label: string; variant: 'verified' | 'red' | 'lightBlue' }
> = {
  PAYMENT_CONFIRMED: { label: 'Payment Confirmed', variant: 'verified' },
  AWAITING_SLIP_VERIFICATION: {
    label: 'Bank Slip — Awaiting Admin Verification',
    variant: 'red',
  },
  COD_PENDING_CONFIRMATION: {
    label: 'Cash on Delivery — Pending Dispatch',
    variant: 'lightBlue',
  },
  COD_SETTLED: { label: 'COD Settled', variant: 'verified' },
};

export default function OrdersPage() {
  const { orders } = useMarketplace();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SectionHeading
        as="h1"
        title="My Orders & Multi-Merchant Tracking"
        subtitle="Track unified LKR orders, Bank Slip verification status, COD collections, and split merchant shipments."
        action={
          <Link
            href="/shop"
            className={getButtonClasses({ variant: 'primary', size: 'sm' })}
          >
            Continue Shopping
          </Link>
        }
      />

      <div className="space-y-6">
        {orders.map((order) => {
          const badge = PAYMENT_STATUS_BADGE[order.paymentStatus] ?? {
            label: order.paymentStatus,
            variant: 'lightBlue' as const,
          };

          return (
            <Card key={order.orderNumber} padding="none" className="overflow-hidden">
              <div className="bg-[#E6F0FF] px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-blue-200">
                <div>
                  <span className="text-xs text-[#6B7280]">
                    Customer Order Reference
                  </span>
                  <h2 className="font-heading font-extrabold text-lg text-[#08264B]">
                    {order.orderNumber}
                  </h2>
                </div>

                <div className="text-xs space-y-1">
                  <div className="flex items-center gap-2">
                    {order.paymentMethod === 'BANK_SLIP' ? (
                      <Building2 className="w-4 h-4 text-[#08264B]" aria-hidden="true" />
                    ) : (
                      <Banknote className="w-4 h-4 text-[#EF1717]" aria-hidden="true" />
                    )}
                    <strong className="text-[#08264B]">{order.date}</strong>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </div>
                  <p className="text-[#6B7280] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    Delivery District: {order.deliveryDistrict}
                    {order.bankReference ? ` • Ref: ${order.bankReference}` : ''}
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-xs text-[#6B7280] block">Total Payable</span>
                  <strong className="font-heading font-extrabold text-base text-[#08264B]">
                    {formatLkr(order.totalLkr, 2)}
                  </strong>
                </div>
              </div>

              <div className="p-6 space-y-4">
                {order.slipFileName ? (
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-xs flex items-center gap-2.5 text-[#08264B]">
                    <FileCheck2 className="w-4 h-4 text-[#EF1717]" aria-hidden="true" />
                    <span>
                      Uploaded Bank Slip:{' '}
                      <strong className="font-mono">{order.slipFileName}</strong>
                    </span>
                  </div>
                ) : null}

                <p className="text-xs font-heading font-bold uppercase tracking-wider text-[#6B7280]">
                  Split Merchant &amp; Warehouse Fulfillment ({order.subOrders.length})
                </p>

                <div className="space-y-3">
                  {order.subOrders.map((sub) => (
                    <div
                      key={sub.merchantOrderId}
                      className="p-4 rounded-xl border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-bold text-sm text-[#08264B]">
                            {sub.shopName}
                          </span>
                          <span className="text-[11px] text-[#6B7280]">
                            ({sub.merchantOrderId})
                          </span>
                        </div>
                        <p className="text-xs text-[#08264B] mt-1">
                          {sub.itemsSummary}
                        </p>
                        <p className="text-[11px] text-[#6B7280] mt-0.5">
                          Channel: {sub.fulfillmentLabel}
                        </p>
                      </div>

                      <Badge
                        variant={sub.status === 'DELIVERED' ? 'verified' : 'red'}
                        className="self-start sm:self-center"
                      >
                        {sub.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
