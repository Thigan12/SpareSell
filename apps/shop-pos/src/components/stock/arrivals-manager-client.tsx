'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarCheck2, Plus, Truck, X } from 'lucide-react';
import {
  formatLkr,
  type ShopRole,
  type ShopStockItem,
  type StockArrivalBatch,
} from '@sparesell/shared';
import {
  Badge,
  Button,
  Card,
  Input,
  SectionHeading,
  Select,
} from '@sparesell/ui';

interface ArrivalsManagerClientProps {
  shopId: string;
  shopName: string;
  userRole: ShopRole;
  initialBatches: StockArrivalBatch[];
  stockItems: ShopStockItem[];
}

export function ArrivalsManagerClient({
  shopId,
  shopName,
  userRole,
  initialBatches,
  stockItems,
}: ArrivalsManagerClientProps) {
  const router = useRouter();
  const isOwner = userRole === 'SHOP_OWNER';

  const [batches, setBatches] = useState<StockArrivalBatch[]>(initialBatches);
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'SCHEDULED' | 'ARRIVED'>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyBatchId, setBusyBatchId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const firstItem = stockItems[0];
  const [form, setForm] = useState({
    stockItemId: firstItem?.id ?? '',
    supplierName: '',
    qty: '10',
    unitBasePriceLkr: firstItem ? String(firstItem.shopBasePriceLkr) : '',
    arrivalDate: new Date().toISOString().slice(0, 10),
    status: 'SCHEDULED' as 'SCHEDULED' | 'ARRIVED',
    notes: '',
  });

  const filteredBatches = useMemo(() => {
    if (filterStatus === 'ALL') return batches;
    return batches.filter((b) => b.status === filterStatus);
  }, [batches, filterStatus]);

  function handleSelectPart(stockItemId: string) {
    const matched = stockItems.find((item) => item.id === stockItemId);
    setForm((prev) => ({
      ...prev,
      stockItemId,
      unitBasePriceLkr: matched ? String(matched.shopBasePriceLkr) : prev.unitBasePriceLkr,
    }));
  }

  async function handleCreateBatch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch('/api/v1/arrivals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stockItemId: form.stockItemId,
          supplierName: form.supplierName,
          qty: Number(form.qty),
          unitBasePriceLkr: Number(form.unitBasePriceLkr),
          arrivalDate: form.arrivalDate,
          status: form.status,
          notes: form.notes || undefined,
        }),
      });

      const payload = (await response.json()) as {
        batch?: StockArrivalBatch;
        error?: string;
      };
      if (!response.ok || !payload.batch) {
        setFeedback({
          type: 'error',
          message: payload.error ?? 'Failed to record stock arrival batch',
        });
        return;
      }

      setBatches((prev) => [payload.batch!, ...prev]);
      setShowCreateModal(false);
      setFeedback({
        type: 'success',
        message:
          payload.batch.status === 'ARRIVED'
            ? `${payload.batch.batchCode} received immediately: +${payload.batch.qty} units added to ${shopName} stock.`
            : `${payload.batch.batchCode} scheduled for ${payload.batch.arrivalDate}.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error while recording arrival batch',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMarkArrived(batchId: string) {
    setBusyBatchId(batchId);
    setFeedback(null);
    try {
      const response = await fetch(`/api/v1/arrivals/${batchId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'ARRIVED',
          arrivalDate: new Date().toISOString().slice(0, 10),
        }),
      });
      const payload = (await response.json()) as {
        batch?: StockArrivalBatch;
        error?: string;
      };
      if (!response.ok || !payload.batch) {
        setFeedback({
          type: 'error',
          message: payload.error ?? 'Failed to receive scheduled batch',
        });
        return;
      }

      setBatches((prev) =>
        prev.map((row) => (row.id === payload.batch!.id ? payload.batch! : row))
      );
      setFeedback({
        type: 'success',
        message: `Received ${payload.batch.batchCode} (+${payload.batch.qty} pcs) into shelf stock.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error while updating batch status',
      });
    } finally {
      setBusyBatchId(null);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow={`RESTOCK & ARRIVING DATES · ${shopId}`}
        title="Stock Intake & Scheduled Arrivals"
        subtitle="Schedule upcoming supplier shipments with exact arrival dates or receive incoming stock directly onto shelves."
        action={
          <Button
            variant="accent"
            size="md"
            onClick={() => {
              setFeedback(null);
              setShowCreateModal(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>Log Arrival / Schedule ETA</span>
          </Button>
        }
      />

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-[#EF1717]/30 bg-red-50 text-[#EF1717]'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: 'ALL', label: `All Batches (${batches.length})` },
            {
              key: 'SCHEDULED',
              label: `Incoming Scheduled (${batches.filter((b) => b.status === 'SCHEDULED').length})`,
            },
            {
              key: 'ARRIVED',
              label: `Received GRNs (${batches.filter((b) => b.status === 'ARRIVED').length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterStatus(tab.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              filterStatus === tab.key
                ? 'bg-[#08264B] text-white'
                : 'border border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#08264B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Batches Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#E6F0FF]/70 text-[11px] font-bold uppercase tracking-wider text-[#08264B]">
                <th className="py-3.5 px-4">GRN Batch</th>
                <th className="py-3.5 px-3">Part / SKU</th>
                <th className="py-3.5 px-3">Supplier</th>
                <th className="py-3.5 px-3 text-right">Qty</th>
                <th className="py-3.5 px-3 text-right">Unit Base Price</th>
                <th className="py-3.5 px-3">Arrival Date</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filteredBatches.map((batch) => (
                <tr key={batch.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-mono font-bold text-[#08264B]">
                    {batch.batchCode}
                  </td>
                  <td className="py-3.5 px-3">
                    <p className="font-heading font-bold text-[#08264B]">
                      {batch.partName}
                    </p>
                    <p className="font-mono text-[11px] text-[#6B7280]">
                      {batch.sku}
                    </p>
                  </td>
                  <td className="py-3.5 px-3 text-[#6B7280]">
                    <p className="font-medium text-[#08264B]">
                      {batch.supplierName}
                    </p>
                    {batch.notes && (
                      <p className="text-[11px] text-[#6B7280]">{batch.notes}</p>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right font-heading font-extrabold text-[#08264B]">
                    +{batch.qty}
                  </td>
                  <td className="py-3.5 px-3 text-right font-semibold text-[#08264B]">
                    {formatLkr(batch.unitBasePriceLkr)}
                  </td>
                  <td className="py-3.5 px-3 font-medium text-[#08264B]">
                    {batch.arrivalDate}
                  </td>
                  <td className="py-3.5 px-3">
                    <Badge
                      variant={
                        batch.status === 'ARRIVED'
                          ? 'verified'
                          : batch.status === 'SCHEDULED'
                          ? 'lightBlue'
                          : 'neutral'
                      }
                    >
                      {batch.status}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {batch.status === 'SCHEDULED' ? (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={busyBatchId === batch.id}
                        onClick={() => handleMarkArrived(batch.id)}
                      >
                        <CalendarCheck2 className="h-3.5 w-3.5" />
                        <span>
                          {busyBatchId === batch.id
                            ? 'Receiving...'
                            : 'Mark Arrived'}
                        </span>
                      </Button>
                    ) : (
                      <span className="text-[11px] text-[#6B7280]">
                        Received {batch.receivedAt ?? batch.arrivalDate}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Log Arrival Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08264B]/60 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl my-auto">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-[#EF1717]" />
                <h3 className="font-heading text-lg font-bold text-[#08264B]">
                  Record Stock Intake / ETA
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBatch} className="mt-4 space-y-4">
              <Select
                label="Spare Part SKU"
                value={form.stockItemId}
                onChange={(e) => handleSelectPart(e.target.value)}
              >
                {stockItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.sku} — {item.name} (Stock: {item.stockQty})
                  </option>
                ))}
              </Select>

              <Input
                label="Supplier / Importer Name"
                required
                value={form.supplierName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, supplierName: e.target.value }))
                }
                placeholder="Nippon Direct Imports"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Batch Qty"
                  type="number"
                  min={1}
                  required
                  value={form.qty}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, qty: e.target.value }))
                  }
                />
                <Input
                  label={
                    isOwner
                      ? 'Unit Base Price (LKR)'
                      : 'Base Price (Owner locked)'
                  }
                  type="number"
                  min={1}
                  required
                  disabled={!isOwner}
                  value={form.unitBasePriceLkr}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, unitBasePriceLkr: e.target.value }))
                  }
                />
                <Input
                  label="Arrival / ETA Date"
                  type="date"
                  required
                  value={form.arrivalDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, arrivalDate: e.target.value }))
                  }
                />
              </div>

              <Select
                label="Arrival State"
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    status: e.target.value as 'SCHEDULED' | 'ARRIVED',
                  }))
                }
              >
                <option value="SCHEDULED">
                  Schedule Incoming Shipment (Updates ETA Date)
                </option>
                <option value="ARRIVED">
                  Already Arrived Now (Adds Directly to Shelf Stock)
                </option>
              </Select>

              <Input
                label="Delivery / Container Notes (Optional)"
                value={form.notes}
                onChange={(e) =>
                  setForm((f) => ({ ...f, notes: e.target.value }))
                }
                placeholder="Container clearance ref or courier GRN note"
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
                <Button
                  variant="ghost"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="accent" disabled={submitting}>
                  {submitting ? 'Recording...' : 'Save Arrival Batch'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
