'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Banknote,
  Building2,
  Clock,
  FileCheck2,
  MapPin,
  Truck,
  UploadCloud,
} from 'lucide-react';
import {
  formatLkr,
  validateBankSlipFile,
  type CustomerOrder,
} from '@sparesell/shared';
import {
  Badge,
  Button,
  Card,
  Input,
  SectionHeading,
  getButtonClasses,
} from '@sparesell/ui';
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
    label: 'Cash on Delivery — Pending Confirmation',
    variant: 'lightBlue',
  },
  COD_CONFIRMED: { label: 'COD Confirmed', variant: 'verified' },
  SLIP_REJECTED: { label: 'Bank Slip Rejected', variant: 'red' },
  CANCELLED: { label: 'Cancelled', variant: 'red' },
  COD_SETTLED: { label: 'COD Settled', variant: 'verified' },
};

const REJECTION_REASON_LABEL: Record<string, string> = {
  AMOUNT_MISMATCH: 'Transferred amount did not match the order total',
  UNCLEAR_IMAGE: 'Uploaded bank slip image or PDF was unclear or unreadable',
  DUPLICATE_REFERENCE: 'Bank reference number was already used on another order',
  UNVERIFIED_SENDER: 'Deposit could not be verified on our receiving bank statement',
  EXPIRED_SLIP: 'Bank slip expired before verification',
};

function ReplacementSlipForm({
  order,
  onReplaced,
}: {
  order: CustomerOrder;
  onReplaced: () => Promise<void>;
}) {
  const { showToast } = useMarketplace();
  const [bankReference, setBankReference] = useState('');
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!slipFile) {
      setError('Select your new bank transfer slip file first');
      return;
    }
    const validFile = validateBankSlipFile({
      name: slipFile.name,
      type: slipFile.type,
      size: slipFile.size,
    });
    if (!validFile.ok) {
      setError(validFile.error);
      return;
    }

    setError('');
    setBusy(true);
    try {
      const form = new FormData();
      form.append('orderNumber', order.orderNumber);
      if (order.trackingKey) form.append('trackingKey', order.trackingKey);
      form.append('bankReference', bankReference.trim());
      form.append('slip', slipFile);

      const res = await fetch('/api/v1/orders/replace-slip', {
        method: 'POST',
        body: form,
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? 'Could not upload replacement slip');

      setBankReference('');
      setSlipFile(null);
      showToast(`Replacement slip uploaded for ${order.orderNumber}`);
      await onReplaced();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-3 text-xs">
      <div className="flex items-start gap-2.5 text-red-900">
        <AlertTriangle className="w-4 h-4 text-[#EF1717] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-heading font-bold">
            Your previous bank slip was rejected
          </p>
          {order.rejectionReason && (
            <p>
              Reason:{' '}
              <strong>
                {REJECTION_REASON_LABEL[order.rejectionReason] ??
                  order.rejectionReason}
              </strong>
            </p>
          )}
          {order.rejectionNotes && (
            <p className="text-red-800">Note: {order.rejectionNotes}</p>
          )}
          <p className="text-red-800">
            Upload a corrected bank transfer slip and reference below to re-reserve
            stock and resume verification.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <Input
          label="New Bank Reference"
          placeholder="e.g., COMB-994120"
          value={bankReference}
          onChange={(e) => setBankReference(e.target.value)}
          required
        />
        <label className="block space-y-1">
          <span className="block font-heading font-semibold text-xs text-[#08264B]">
            Replacement Slip (WebP/PNG/JPG/PDF)
          </span>
          <span className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-300 bg-white cursor-pointer text-xs text-[#08264B] truncate">
            <UploadCloud className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {slipFile ? slipFile.name : 'Choose receipt file'}
            </span>
            <input
              type="file"
              accept=".webp,.png,.jpg,.jpeg,.pdf"
              className="sr-only"
              onChange={(e) => setSlipFile(e.target.files?.[0] ?? null)}
            />
          </span>
        </label>
        <Button type="submit" disabled={busy} variant="primary" size="sm">
          {busy ? 'Uploading...' : 'Upload Replacement Slip'}
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-red-700 font-medium">
          {error}
        </p>
      )}
    </div>
  );
}

export default function OrdersPage() {
  const { orders, refreshOrders, recoverGuestOrder, showToast } = useMarketplace();
  const refresh = useRef(refreshOrders);
  useEffect(() => {
    refresh.current = refreshOrders;
  }, [refreshOrders]);
  const [guestKey, setGuestKey] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [cancellingOrder, setCancellingOrder] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const trackedCount = orders.length;

  useEffect(() => {
    const check = () => {
      void refresh.current().catch(() => {});
    };
    check();
    const timer = window.setInterval(check, 30_000);
    return () => window.clearInterval(timer);
  }, [trackedCount]);

  async function handleCancelCod(order: CustomerOrder) {
    setCancellingOrder(order.orderNumber);
    setActionError('');
    try {
      const res = await fetch('/api/v1/orders/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: order.orderNumber,
          trackingKey: order.trackingKey,
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? 'Could not cancel order');
      showToast(`COD order ${order.orderNumber} cancelled and stock released`);
      await refreshOrders();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Cancellation failed');
    } finally {
      setCancellingOrder(null);
    }
  }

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

      <form
        className="flex flex-wrap items-end gap-2 rounded border bg-white p-3"
        onSubmit={async (event) => {
          event.preventDefault();
          setRecoveryError('');
          try {
            await recoverGuestOrder(guestKey);
            setGuestKey('');
          } catch (error) {
            setRecoveryError(
              error instanceof Error ? error.message : 'Could not restore order'
            );
          }
        }}
      >
        <label className="text-sm">
          Private guest order key
          <input
            className="block rounded border p-2"
            value={guestKey}
            onChange={(event) => setGuestKey(event.target.value)}
            maxLength={36}
            autoComplete="off"
            required
          />
        </label>
        <button className="rounded bg-[#08264B] px-3 py-2 text-sm text-white">
          Recover guest order
        </button>
        {recoveryError && (
          <p role="alert" className="text-sm text-red-700">
            {recoveryError}
          </p>
        )}
      </form>

      {actionError && (
        <p role="alert" className="text-sm text-red-700 font-medium">
          {actionError}
        </p>
      )}

      <div className="space-y-6">
        {orders.map((order) => {
          const badge = PAYMENT_STATUS_BADGE[order.paymentStatus] ?? {
            label: order.paymentStatus,
            variant: 'lightBlue' as const,
          };

          return (
            <Card
              key={order.orderNumber}
              padding="none"
              className="overflow-hidden"
            >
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
                  <div className="flex flex-wrap items-center gap-2">
                    {order.paymentMethod === 'BANK_SLIP' ? (
                      <Building2
                        className="w-4 h-4 text-[#08264B]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Banknote
                        className="w-4 h-4 text-[#EF1717]"
                        aria-hidden="true"
                      />
                    )}
                    <strong className="text-[#08264B]">{order.date}</strong>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </div>
                  <p className="text-[#6B7280] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    Delivery District: {order.deliveryDistrict}
                    {order.estimatedDeliveryLabel
                      ? ` • Est. ${order.estimatedDeliveryLabel}`
                      : ''}
                    {order.bankReference ? ` • Ref: ${order.bankReference}` : ''}
                  </p>
                </div>

                {order.trackingKey && (
                  <details className="text-xs">
                    <summary className="cursor-pointer">
                      Private guest tracking key
                    </summary>
                    <p className="break-all font-mono">{order.trackingKey}</p>
                  </details>
                )}

                <div className="flex items-center gap-3">
                  {order.paymentMethod === 'COD' &&
                    order.paymentStatus === 'COD_PENDING_CONFIRMATION' && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={cancellingOrder === order.orderNumber}
                        onClick={() => void handleCancelCod(order)}
                      >
                        {cancellingOrder === order.orderNumber
                          ? 'Cancelling...'
                          : 'Cancel COD Order'}
                      </Button>
                    )}

                  <Link
                    className="text-sm font-semibold underline"
                    href={`/support?order=${encodeURIComponent(
                      order.orderNumber
                    )}#support-request`}
                  >
                    Get help with this order
                  </Link>
                </div>

                <div className="text-right">
                  <span className="text-xs text-[#6B7280] block">
                    Total Payable
                    {order.deliveryFeeLkr !== undefined
                      ? ` (incl. ${formatLkr(order.deliveryFeeLkr)} delivery)`
                      : ''}
                  </span>
                  <strong className="font-heading font-extrabold text-base text-[#08264B]">
                    {formatLkr(order.totalLkr, 2)}
                  </strong>
                </div>
              </div>

              <div className="p-6 space-y-4">
                {order.paymentStatus === 'COD_PENDING_CONFIRMATION' &&
                  order.expiresAt && (
                    <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs flex items-center gap-2.5 text-[#08264B]">
                      <Clock className="w-4 h-4 text-[#08264B] shrink-0" />
                      <span>
                        Stock is reserved until{' '}
                        <strong>
                          {new Date(order.expiresAt).toLocaleString()}
                        </strong>
                        . Unconfirmed COD orders expire automatically after 48 hours.
                      </span>
                    </div>
                  )}

                {order.paymentStatus === 'CANCELLED' && order.cancelledReason && (
                  <div className="p-3 rounded-xl bg-gray-100 border border-gray-200 text-xs text-[#6B7280]">
                    Cancellation reason:{' '}
                    <strong className="text-[#08264B]">
                      {order.cancelledReason === 'RESERVATION_EXPIRED'
                        ? 'Pending 48-hour reservation expired'
                        : order.cancelledReason === 'CUSTOMER_CANCELLED'
                        ? 'Cancelled by customer'
                        : order.cancelledReason}
                    </strong>
                  </div>
                )}

                {order.paymentStatus === 'SLIP_REJECTED' && (
                  <ReplacementSlipForm
                    order={order}
                    onReplaced={refreshOrders}
                  />
                )}

                {order.slipFileName ? (
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-xs flex items-center gap-2.5 text-[#08264B]">
                    <FileCheck2
                      className="w-4 h-4 text-[#EF1717]"
                      aria-hidden="true"
                    />
                    <span>
                      Uploaded Bank Slip:{' '}
                      <strong className="font-mono">{order.slipFileName}</strong>
                    </span>
                  </div>
                ) : null}

                <p className="text-xs font-heading font-bold uppercase tracking-wider text-[#6B7280]">
                  Split Merchant &amp; Warehouse Fulfillment (
                  {order.subOrders.length})
                </p>

                <div className="space-y-3">
                  {order.subOrders.map((sub) => (
                    <div
                      key={sub.merchantOrderId}
                      className="p-4 rounded-xl border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-bold text-sm text-[#08264B]">
                            {sub.shopName}
                          </span>
                          <span className="text-[11px] text-[#6B7280]">
                            ({sub.merchantOrderId})
                          </span>
                        </div>
                        <p className="text-xs text-[#08264B]">
                          {sub.itemsSummary}
                        </p>
                        <p className="text-[11px] text-[#6B7280]">
                          Channel: {sub.fulfillmentLabel}
                          {sub.courierPartner ? ` • Courier: ${sub.courierPartner}` : ''}
                          {sub.waybillCode ? ` • Waybill: ${sub.waybillCode}` : ''}
                        </p>
                        {sub.nextStep && (
                          <p className="text-xs font-medium text-[#08264B] flex items-center gap-1.5 pt-1">
                            <Truck className="w-3.5 h-3.5 text-[#EF1717] shrink-0" />
                            <span>Next step: {sub.nextStep}</span>
                          </p>
                        )}
                      </div>

                      <Badge
                        variant={sub.status === 'DELIVERED' ? 'verified' : 'red'}
                        className="self-start sm:self-center shrink-0"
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
