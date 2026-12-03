'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { OrderIssues } from './order-issues';
import { useRouter } from 'next/navigation';
import { CheckCircle2, FileText, Package, Printer, Truck, X } from 'lucide-react';
import {
  formatLkr,
  type OnlineSubOrderStatus,
  type ShopOnlineSubOrder,
  type ShopRole,
} from '@sparesell/shared';
import {
  Badge,
  Button,
  Card,
  Input,
  SectionHeading,
} from '@sparesell/ui';

interface OnlineOrdersClientProps {
  shopId: string;
  shopName: string;
  userRole?: ShopRole;
  initialOrders: ShopOnlineSubOrder[];
}

const STATUS_TABS: Array<{ key: 'ALL' | OnlineSubOrderStatus; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'NEW_ORDER', label: 'New' },
  { key: 'PACKING', label: 'Packing' },
  { key: 'READY_FOR_COURIER', label: 'Ready' },
  { key: 'HANDED_OVER', label: 'Handed Over' },
];

const STATUS_BADGE: Record<
  OnlineSubOrderStatus,
  { label: string; variant: 'red' | 'warning' | 'lightBlue' | 'verified' }
> = {
  NEW_ORDER: { label: 'New Order', variant: 'red' },
  PACKING: { label: 'Packing', variant: 'warning' },
  READY_FOR_COURIER: { label: 'Ready for Courier', variant: 'lightBlue' },
  HANDED_OVER: { label: 'Handed Over', variant: 'verified' },
};

export function OnlineOrdersClient({
  shopName,
  userRole,
  initialOrders,
}: OnlineOrdersClientProps) {
  const isOwner = userRole !== 'SHOP_CASHIER';
  const router = useRouter();
  const [orders, setOrders] = useState<ShopOnlineSubOrder[]>(initialOrders);
  const [statusFilter, setStatusFilter] = useState<'ALL' | OnlineSubOrderStatus>('ALL');
  const [waybills, setWaybills] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialOrders.map((o) => [o.id, o.waybillCode ?? '']))
  );
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [pickingSlipOrder, setPickingSlipOrder] = useState<ShopOnlineSubOrder | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && pickingSlipOrder) {
        setPickingSlipOrder(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pickingSlipOrder]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'ALL') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  async function advanceOrder(
    orderId: string,
    nextStatus: 'PACKING' | 'READY_FOR_COURIER' | 'HANDED_OVER'
  ) {
    setBusyOrderId(orderId);
    setFeedback(null);
    const waybillValue = (waybills[orderId] ?? '').trim();

    try {
      const response = await fetch(`/api/v1/online-orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          ...(waybillValue ? { waybillCode: waybillValue } : {}),
        }),
      });
      const payload = (await response.json()) as {
        order?: ShopOnlineSubOrder;
        error?: string;
      };
      if (!response.ok || !payload.order) {
        setFeedback({
          type: 'error',
          message: payload.error ?? 'Failed to update order status',
        });
        return;
      }

      setOrders((prev) =>
        prev.map((row) => (row.id === payload.order!.id ? payload.order! : row))
      );
      setFeedback({
        type: 'success',
        message:
          nextStatus === 'HANDED_OVER'
            ? `${payload.order.subOrderNumber} handed over to courier.`
            : `${payload.order.subOrderNumber} status updated to ${nextStatus.replace(/_/g, ' ')}.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error while updating order',
      });
    } finally {
      setBusyOrderId(null);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Online Orders"
        subtitle={`Dispatch queue for ${shopName}`}
      />

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-[#EF1717]/30 bg-red-50 text-[#EF1717]'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const count =
            tab.key === 'ALL'
              ? orders.length
              : orders.filter((o) => o.status === tab.key).length;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                statusFilter === tab.key
                  ? 'bg-[#08264B] text-white'
                  : 'border border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#08264B]'
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Order Cards */}
      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <Card>
            <p className="py-8 text-center text-xs text-[#6B7280]">
              No orders in this queue.
            </p>
          </Card>
        ) : (
          filteredOrders.map((order) => {
            const statusMeta = STATUS_BADGE[order.status];
            const isBusy = busyOrderId === order.id;

            return (
              <Card key={order.id} className="space-y-3.5">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-heading text-sm font-extrabold text-[#08264B]">
                      {order.subOrderNumber}
                    </span>
                    <Badge variant={statusMeta.variant}>
                      {statusMeta.label}
                    </Badge>
                    <Badge variant="verified">
                      {order.paymentBadge === 'ADMIN_VERIFIED_SLIP'
                        ? 'Slip Verified'
                        : 'COD Approved'}
                    </Badge>
                    <span className="text-xs text-[#6B7280]">
                      {order.customerCity} · Due {order.dispatchDeadline}
                    </span>
                  </div>

                  {isOwner && order.shopBasePayoutLkr !== undefined && (
                    <div className="text-right">
                      <span className="text-xs text-[#6B7280] mr-1">Payout:</span>
                      <span className="font-heading text-base font-extrabold text-[#08264B]">
                        {formatLkr(order.shopBasePayoutLkr)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Items Pick List */}
                <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E7EB] bg-[#E6F0FF]/60 text-[11px] font-bold uppercase tracking-wider text-[#08264B]">
                        <th className="py-2 px-3">Rack</th>
                        <th className="py-2 px-3">SKU</th>
                        <th className="py-2 px-3">Part Name</th>
                        <th className="py-2 px-3 text-right">Qty</th>
                        {isOwner && order.shopBasePayoutLkr !== undefined && (
                          <th className="py-2 px-3 text-right">Payout</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {order.lines.map((line) => (
                        <tr key={line.stockItemId}>
                          <td className="py-2 px-3">
                            <span className="rounded bg-[#08264B] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                              {line.rackLocation}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-mono font-semibold text-[#08264B]">
                            {line.sku}
                          </td>
                          <td className="py-2 px-3 font-medium text-[#08264B]">
                            {line.partName}
                            {(line.brand || line.manufacturerPartNumber) && <span className="block text-[11px] text-slate-600">
                              {[line.brand, line.manufacturerPartNumber].filter(Boolean).join(' · ')}
                            </span>}
                            {line.unitsPerPack !== undefined && <span className="block text-[11px] text-slate-600">
                              {line.unitsPerPack} {line.unitsPerPack === 1 ? 'unit' : 'units'} per pack
                            </span>}
                          </td>
                          <td className="py-2 px-3 text-right font-heading font-extrabold text-[#EF1717]">
                            x{line.qty}
                          </td>
                          {isOwner && line.lineBasePayoutLkr !== undefined && (
                            <td className="py-2 px-3 text-right font-bold text-[#08264B]">
                              {formatLkr(line.lineBasePayoutLkr)}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <OrderIssues orderId={order.id} />

                {/* Status Advancement */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {order.status === 'HANDED_OVER' ? (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        Handed over to courier (Waybill:{' '}
                        <strong className="font-mono">{order.waybillCode}</strong>)
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="w-full sm:w-60">
                        <Input
                          label="Waybill Number"
                          value={waybills[order.id] ?? ''}
                          onChange={(e) =>
                            setWaybills((prev) => ({
                              ...prev,
                              [order.id]: e.target.value.toUpperCase(),
                            }))
                          }
                          placeholder="e.g. WB-88410"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPickingSlipOrder(order)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 hover:text-orange-600"
                        >
                          <FileText className="h-3.5 w-3.5 text-orange-600" />
                          <span>Picking Slip</span>
                        </button>

                        {order.status === 'NEW_ORDER' && (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => advanceOrder(order.id, 'PACKING')}
                          >
                            <Package className="h-3.5 w-3.5" />
                            <span>{isBusy ? '...' : 'Start Packing'}</span>
                          </Button>
                        )}

                        {order.status === 'PACKING' && (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={isBusy}
                            onClick={() =>
                              advanceOrder(order.id, 'READY_FOR_COURIER')
                            }
                          >
                            <Truck className="h-3.5 w-3.5" />
                            <span>{isBusy ? '...' : 'Mark Ready'}</span>
                          </Button>
                        )}

                        {order.status === 'READY_FOR_COURIER' && (
                          <Button
                            variant="accent"
                            size="sm"
                            disabled={isBusy}
                            onClick={() =>
                              advanceOrder(order.id, 'HANDED_OVER')
                            }
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{isBusy ? '...' : 'Confirm Handover'}</span>
                          </Button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Picking Slip & Courier Dispatch Modal */}
      {pickingSlipOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="picking-slip-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPickingSlipOrder(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-3xl bg-white shadow-2xl">
            {/* Modal Toolbar */}
            <div className="no-print flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 id="picking-slip-modal-title" className="text-base font-bold text-slate-900">
                  Picking Slip: {pickingSlipOrder.subOrderNumber}
                </h2>
                <p className="text-xs text-slate-500">
                  Master Order: {pickingSlipOrder.parentOrderNumber} · Shop Warehouse Pick List
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-orange-500"
                >
                  <Printer className="h-4 w-4" />
                  Print Slip
                </button>
                <button
                  type="button"
                  aria-label="Close picking slip modal"
                  onClick={() => setPickingSlipOrder(null)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Printable Picking Document */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 font-sans">
              <div className="border-b-2 border-slate-900 pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h1 className="text-xl font-black tracking-tight text-slate-900">
                      SPARESELL COURIER DISPATCH & PICKING SLIP
                    </h1>
                    <p className="text-xs font-semibold text-slate-600">
                      Partner Fulfillment: {shopName}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-xs font-bold bg-slate-100 px-2.5 py-1 rounded border border-slate-300">
                      {pickingSlipOrder.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Order Meta */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <div>
                  <span className="text-slate-400 font-semibold uppercase text-[10px]">
                    Sub-Order Code
                  </span>
                  <div className="font-bold font-mono text-slate-900 text-sm">
                    {pickingSlipOrder.subOrderNumber}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold uppercase text-[10px]">
                    Courier &amp; Waybill
                  </span>
                  <div className="font-bold font-mono text-slate-900 text-sm">
                    {pickingSlipOrder.courierPartner} · {pickingSlipOrder.waybillCode || 'PENDING'}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold uppercase text-[10px]">
                    Delivery Destination
                  </span>
                  <div className="font-bold text-slate-900">
                    {pickingSlipOrder.customerCity}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold uppercase text-[10px]">
                    Order Assigned
                  </span>
                  <div className="font-semibold text-slate-800">
                    {new Date(pickingSlipOrder.assignedAt).toLocaleString('en-LK', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold uppercase text-[10px]">
                    Dispatch SLA Deadline
                  </span>
                  <div className="font-bold text-red-600">
                    {new Date(pickingSlipOrder.dispatchDeadline).toLocaleString('en-LK', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold uppercase text-[10px]">
                    Total Items
                  </span>
                  <div className="font-bold text-slate-900">
                    {pickingSlipOrder.lines.reduce((s, l) => s + l.qty, 0)} packs or individual sale units
                  </div>
                </div>
              </div>

              {/* Pick Table */}
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                  Parts Pick List (By Rack Location)
                </h3>
                <div className="overflow-hidden rounded-xl border-2 border-slate-300">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b-2 border-slate-300 bg-slate-100 font-bold uppercase text-slate-700">
                      <tr>
                        <th className="py-2.5 px-3">Rack</th>
                        <th className="py-2.5 px-3">SKU</th>
                        <th className="py-2.5 px-3">Part Description</th>
                        <th className="py-2.5 px-3 text-center">Qty to Pick</th>
                        <th className="py-2.5 px-3 text-center">Picked [✓]</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {pickingSlipOrder.lines.map((line) => (
                        <tr key={line.stockItemId}>
                          <td className="py-3 px-3">
                            <span className="rounded-md bg-slate-900 px-2 py-1 font-mono text-xs font-black text-white">
                              {line.rackLocation}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-slate-900">
                            {line.sku}
                          </td>
                          <td className="py-3 px-3 font-semibold text-slate-800">
                            {line.partName}
                            {(line.brand || line.manufacturerPartNumber) && <span className="block text-xs">
                              {[line.brand, line.manufacturerPartNumber].filter(Boolean).join(' · ')}
                            </span>}
                            {line.unitsPerPack !== undefined && <span className="block text-xs">
                              {line.unitsPerPack} {line.unitsPerPack === 1 ? 'unit' : 'units'} per pack
                            </span>}
                          </td>
                          <td className="py-3 px-3 text-center font-black text-sm text-red-600">
                            x{line.qty}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="mx-auto h-5 w-5 rounded border-2 border-slate-400" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Courier Handover Signatures */}
              <div className="mt-6 pt-4 border-t-2 border-slate-200 grid grid-cols-2 gap-8 text-xs">
                <div className="space-y-6">
                  <span className="font-bold text-slate-700 uppercase">
                    Partner Shop Staff Signature
                  </span>
                  <div className="border-b border-slate-400 h-8" />
                  <div className="text-slate-500">Name: ______________________  Date: ________</div>
                </div>
                <div className="space-y-6">
                  <span className="font-bold text-slate-700 uppercase">
                    SpareSell Courier Driver Signature
                  </span>
                  <div className="border-b border-slate-400 h-8" />
                  <div className="text-slate-500">Name: ______________________  NIC: _________</div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="no-print border-t border-slate-200 px-6 py-4 flex justify-end">
              <button
                type="button"
                onClick={() => setPickingSlipOrder(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
