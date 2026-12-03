'use client';

import * as React from 'react';
import Image from 'next/image';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Contrast,
  Copy,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  Filter,
  Flame,
  Maximize2,
  Phone,
  RefreshCw,
  RotateCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Store,
  Truck,
  User,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  formatLkr,
  type BankSlipRecord,
  type BankSlipRejectionReason,
  type BankSlipVerificationStatus,
  type MasterCustomerOrder,
} from '@sparesell/shared';

const REJECTION_REASONS: Array<{ value: BankSlipRejectionReason; label: string }> = [
  { value: 'UNREADABLE_OR_BLURRY_SLIP', label: 'Unreadable or blurry photo/scan' },
  { value: 'AMOUNT_MISMATCH', label: 'Deposited amount is less than order total' },
  { value: 'DUPLICATE_REFERENCE_NUMBER', label: 'Duplicate bank reference (Suspected Fraud)' },
  { value: 'FUNDS_NOT_RECEIVED_IN_ACCOUNT', label: 'Funds not received in corporate bank account' },
  { value: 'INCORRECT_ACCOUNT_OR_BENEFICIARY', label: 'Transferred to incorrect bank account number' },
  { value: 'CUSTOMER_REQUESTED_CANCELLATION', label: 'Customer requested order cancellation' },
  { value: 'OTHER', label: 'Other discrepancies (see notes)' },
];

interface PaymentSummary {
  pendingSlipsCount: number;
  approvedSlipsCount: number;
  rejectedSlipsCount: number;
  suspectedFraudCount: number;
  pendingCodCount: number;
  confirmedCodCount: number;
}

interface PaymentVerificationClientProps {
  initialSlips: BankSlipRecord[];
  initialOrders: MasterCustomerOrder[];
  initialSummary: PaymentSummary;
}

export function PaymentVerificationClient({
  initialSlips,
  initialOrders,
  initialSummary,
}: PaymentVerificationClientProps) {
  const [activeTab, setActiveTab] = React.useState<'slips' | 'cod'>('slips');
  const [slips, setSlips] = React.useState<BankSlipRecord[]>(initialSlips);
  const [orders, setOrders] = React.useState<MasterCustomerOrder[]>(initialOrders);
  const [summary, setSummary] = React.useState<PaymentSummary>(initialSummary);

  const [slipFilter, setSlipFilter] = React.useState<'ALL' | 'PENDING' | 'FRAUD' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [search, setSearch] = React.useState('');

  // Selected slip for dual-pane side-by-side verification canvas
  const [confirmedAmount, setConfirmedAmount] = React.useState('');
  const [selectedSlipId, setSelectedSlipId] = React.useState<string | null>(
    slips.find((s) => s.verificationStatus === 'PENDING_REVIEW')?.id ?? slips[0]?.id ?? null
  );

  // Slip Viewer Controls
  const [zoomLevel, setZoomLevel] = React.useState<number>(1);
  const [rotation, setRotation] = React.useState<number>(0);
  const [highContrast, setHighContrast] = React.useState<boolean>(false);

  // Rejection Dialog State
  const [showRejectDialog, setShowRejectDialog] = React.useState(false);
  const [rejectionReason, setRejectionReason] = React.useState<BankSlipRejectionReason>('UNREADABLE_OR_BLURRY_SLIP');
  const [rejectionNotes, setRejectionNotes] = React.useState('');

  // Close rejection modal on Escape key
  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && showRejectDialog) {
        setShowRejectDialog(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showRejectDialog]);

  // Action Loading & Feedback State
  const [actionLoading, setActionLoading] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const selectedSlip = React.useMemo(() => {
    return slips.find((s) => s.id === selectedSlipId) ?? null;
  }, [slips, selectedSlipId]);

  const selectedOrder = React.useMemo(() => {
    if (!selectedSlip) return null;
    return orders.find((o) => o.id === selectedSlip.orderId || o.orderNumber === selectedSlip.orderNumber) ?? null;
  }, [orders, selectedSlip]);

  // Reset viewer controls when active slip changes
  React.useEffect(() => {
    setZoomLevel(1);
    setRotation(0);
    setHighContrast(false);
    setShowRejectDialog(false);
    setRejectionNotes('');
    setConfirmedAmount('');
  }, [selectedSlipId]);

  async function refreshTelemetry() {
    try {
      const res = await fetch('/api/v1/payments/slips');
      if (res.ok) {
        const data = await res.json();
        setSlips(data.slips);
        setSummary(data.summary);
      }
      const codRes = await fetch('/api/v1/payments/cod?includeConfirmed=true');
      if (codRes.ok) {
        const codData = await codRes.json();
        setOrders(codData.orders);
      }
    } catch {
      // transient network ignore
    }
  }

  // Handle Slip Approval
  async function handleApproveSlip(slipId: string) {
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/payments/slips/${slipId}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'APPROVE', confirmedAmount: Number(confirmedAmount) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to approve bank slip');

      setFeedback({
        type: 'success',
        message: data.message ?? 'Bank slip approved. Stock released to partner shops.',
      });

      // Update local state
      setSlips((prev) =>
        prev.map((s) => (s.id === slipId ? data.slip : s))
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === data.order.id ? data.order : o))
      );
      refreshTelemetry();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message ?? 'Approval error' });
    } finally {
      setActionLoading(false);
    }
  }

  // Handle Slip Rejection
  async function handleRejectSlip(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSlip) return;

    if (rejectionReason === 'OTHER' && rejectionNotes.trim().length < 15) {
      setFeedback({
        type: 'error',
        message: 'Please provide at least 15 characters of notes explaining the discrepancy under Other.',
      });
      return;
    }

    setActionLoading(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/v1/payments/slips/${selectedSlip.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'REJECT',
          rejectionReason,
          rejectionNotes: rejectionNotes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to reject bank slip');

      setShowRejectDialog(false);
      setFeedback({
        type: 'success',
        message: data.message ?? 'Bank slip rejected. Customer notified with re-upload link.',
      });

      // Update local state
      setSlips((prev) =>
        prev.map((s) => (s.id === selectedSlip.id ? data.slip : s))
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === data.order.id ? data.order : o))
      );
      refreshTelemetry();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message ?? 'Rejection error' });
    } finally {
      setActionLoading(false);
    }
  }

  // Handle COD Phone Confirmation
  async function handleCancelCod(orderId: string) {
    if (!window.confirm('Cancel this unconfirmed COD order and release its stock?')) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/v1/payments/cod/${orderId}/cancel`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'Cancellation failed');
      setOrders((previous) => previous.filter((order) => order.id !== orderId));
      setFeedback({ type: 'success', message: 'COD order cancelled and stock released.' });
      await refreshTelemetry();
    } catch (error) {
      setFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Cancellation failed' });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleConfirmCod(orderId: string) {
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/payments/cod/${orderId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: 'Confirmed phone number and delivery location' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to confirm COD order');

      setFeedback({
        type: 'success',
        message: data.message ?? 'COD order confirmed. Ready for packaging and dispatch.',
      });

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? data.order : o))
      );
      refreshTelemetry();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message ?? 'Confirmation error' });
    } finally {
      setActionLoading(false);
    }
  }

  // Filtered slips
  const filteredSlips = React.useMemo(() => {
    return slips.filter((s) => {
      if (slipFilter === 'PENDING' && s.verificationStatus !== 'PENDING_REVIEW') return false;
      if (slipFilter === 'FRAUD' && s.verificationStatus !== 'SUSPECTED_FRAUD') return false;
      if (slipFilter === 'APPROVED' && s.verificationStatus !== 'APPROVED') return false;
      if (slipFilter === 'REJECTED' && s.verificationStatus !== 'REJECTED') return false;

      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        s.orderNumber.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.customerPhone.includes(q) ||
        s.bankReference.toLowerCase().includes(q) ||
        s.depositBankName.toLowerCase().includes(q)
      );
    });
  }, [slips, slipFilter, search]);

  // Filtered COD orders
  const codOrders = React.useMemo(() => {
    return orders.filter(
      (o) =>
        o.paymentMethod === 'COD' &&
        (o.paymentStatus === 'COD_PENDING_CONFIRMATION' || o.paymentStatus === 'COD_CONFIRMED')
    );
  }, [orders]);

  return (
    <div className="space-y-6">
      {/* Feedback Banner */}
      {feedback && (
        <div
          role="alert"
          className={`p-4 rounded-xl flex items-center justify-between text-xs font-semibold shadow-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-racingRedLight text-racingRed border border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-racingRed" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 hover:opacity-75"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slateBorder">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-heading font-extrabold text-brandNavy tracking-tight">
              Bank Slip &amp; Payment Verification
            </h1>
            {summary.suspectedFraudCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-heading font-bold bg-racingRed text-white flex items-center gap-1 shadow-sm">
                <AlertOctagon className="w-3.5 h-3.5" />
                <span>{summary.suspectedFraudCount} Suspected Fraud</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Bank transfer receipt verification, duplicate transaction detector, and Cash on Delivery (COD) phone confirmations
          </p>
        </div>

        {/* Global Action */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refreshTelemetry()}
            className="p-2 rounded-xl border border-slateBorder bg-white text-slate-600 hover:text-brandNavy hover:bg-slate-50 transition-colors"
            title="Refresh queue"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex border-b border-slateBorder text-xs font-heading font-bold gap-8">
        <button
          type="button"
          onClick={() => setActiveTab('slips')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'slips'
              ? 'border-brandNavy text-brandNavy'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <FileCheck2 className="w-4 h-4" />
          <span>Bank Deposit Slips</span>
          {summary.pendingSlipsCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500 text-white font-mono font-bold">
              {summary.pendingSlipsCount} Pending
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('cod')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'cod'
              ? 'border-brandNavy text-brandNavy'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Phone className="w-4 h-4" />
          <span>COD Phone Confirmations</span>
          {summary.pendingCodCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-brandNavy text-white font-mono font-bold">
              {summary.pendingCodCount} Pending
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: BANK TRANSFER SLIPS VERIFICATION */}
      {activeTab === 'slips' && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-amber-300 bg-amber-50/50 shadow-card">
              <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-amber-700">
                Awaiting Verification
              </span>
              <div className="text-2xl sm:text-3xl font-heading font-black text-amber-800 mt-0.5">
                {summary.pendingSlipsCount}
              </div>
              <p className="text-[11px] text-amber-600 mt-1">Stock held pending audit</p>
            </div>

            <div className="p-4 rounded-xl border-2 border-racingRed bg-red-50/40 shadow-alert">
              <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-racingRed flex items-center gap-1">
                <AlertOctagon className="w-3 h-3" />
                <span>Suspected Fraud</span>
              </span>
              <div className="text-2xl sm:text-3xl font-heading font-black text-racingRed mt-0.5">
                {summary.suspectedFraudCount}
              </div>
              <p className="text-[11px] text-red-600 mt-1">Duplicate bank reference</p>
            </div>

            <div className="p-4 rounded-xl border border-emerald-300 bg-emerald-50/40 shadow-card">
              <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-emerald-700">
                Approved &amp; Released
              </span>
              <div className="text-2xl sm:text-3xl font-heading font-black text-emerald-800 mt-0.5">
                {summary.approvedSlipsCount}
              </div>
              <p className="text-[11px] text-emerald-600 mt-1">Routed to shop queues</p>
            </div>

            <div className="p-4 rounded-xl border border-slateBorder bg-white shadow-card">
              <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-slate-500">
                Rejected Slips
              </span>
              <div className="text-2xl sm:text-3xl font-heading font-black text-slate-700 mt-0.5">
                {summary.rejectedSlipsCount}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Re-upload link dispatched</p>
            </div>
          </div>

          {/* Verification Workspace Split Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column (5 Cols): Slip Selection Queue */}
            <div className="lg:col-span-4 space-y-3">
              {/* Filter Tabs */}
              <div className="flex items-center gap-1 p-1 bg-slateCanvas rounded-xl border border-slateBorder text-[11px] font-heading font-bold">
                <button
                  type="button"
                  onClick={() => setSlipFilter('PENDING')}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${
                    slipFilter === 'PENDING'
                      ? 'bg-brandNavy text-white shadow-sm'
                      : 'text-slate-600 hover:text-brandNavy'
                  }`}
                >
                  Pending ({summary.pendingSlipsCount})
                </button>
                <button
                  type="button"
                  onClick={() => setSlipFilter('FRAUD')}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${
                    slipFilter === 'FRAUD'
                      ? 'bg-racingRed text-white shadow-sm'
                      : 'text-racingRed hover:bg-red-50'
                  }`}
                >
                  Fraud ({summary.suspectedFraudCount})
                </button>
                <button
                  type="button"
                  onClick={() => setSlipFilter('ALL')}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${
                    slipFilter === 'ALL'
                      ? 'bg-slate-700 text-white shadow-sm'
                      : 'text-slate-600 hover:text-brandNavy'
                  }`}
                >
                  All ({slips.length})
                </button>
              </div>

              {/* Slips List */}
              <div className="space-y-2 max-h-[620px] overflow-y-auto pr-1">
                {filteredSlips.map((slip) => {
                  const isSelected = slip.id === selectedSlipId;
                  const isFraud = slip.verificationStatus === 'SUSPECTED_FRAUD';
                  const isPending = slip.verificationStatus === 'PENDING_REVIEW';
                  const isApproved = slip.verificationStatus === 'APPROVED';

                  return (
                    <div
                      key={slip.id}
                      onClick={() => setSelectedSlipId(slip.id)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? isFraud
                            ? 'border-2 border-racingRed bg-red-50/70 shadow-md'
                            : 'border-2 border-brandNavy bg-blue-50/40 shadow-md'
                          : isFraud
                          ? 'border-red-200 bg-red-50/30 hover:bg-red-50/60'
                          : 'border-slateBorder bg-white hover:border-brandNavy/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-xs text-brandNavy">
                          {slip.orderNumber}
                        </span>
                        {isFraud ? (
                          <span className="px-2 py-0.5 rounded text-[9px] font-black bg-racingRed text-white animate-pulse">
                            FRAUD ALERT
                          </span>
                        ) : isPending ? (
                          <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800">
                            PENDING
                          </span>
                        ) : isApproved ? (
                          <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800">
                            APPROVED
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-slate-100 text-slate-600">
                            REJECTED
                          </span>
                        )}
                      </div>

                      <div className="text-xs font-heading font-semibold text-slate-800 mt-1">
                        {slip.customerName}
                      </div>

                      <div className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center justify-between">
                        <span>Ref: {slip.bankReference}</span>
                        <strong className="text-slate-800">{formatLkr(slip.depositAmountLkr)}</strong>
                      </div>

                      <div className="text-[10px] text-slate-400 mt-1 truncate">
                        {slip.depositBankName}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column (8 Cols): Dual-Pane Inspection Canvas */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-slateBorder shadow-card overflow-hidden">
              {selectedSlip ? (
                <div>
                  {/* Canvas Header */}
                  <div className="px-5 py-3.5 bg-brandNavy text-white flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="font-heading font-bold text-sm">
                        Verification Canvas: {selectedSlip.orderNumber}
                      </span>
                      {selectedSlip.isDuplicateReference && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-black bg-racingRed text-white animate-pulse">
                          DUPLICATE REFERENCE DETECTED
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-blue-200 font-mono">
                      Uploaded {new Date(selectedSlip.uploadedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>

                  {/* Duplicate Reference Racing Red Warning Banner */}
                  {selectedSlip.isDuplicateReference && (
                    <div className="p-4 bg-red-100 border-b-2 border-racingRed text-red-900 flex items-start gap-3 animate-fadeIn">
                      <AlertOctagon className="w-5 h-5 text-racingRed shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="font-heading font-bold text-xs text-racingRed uppercase tracking-wider">
                          Critical Fraud Alert: Duplicate Bank Reference
                        </div>
                        <p className="text-xs font-medium">
                          The reference number <strong className="font-mono text-red-950 font-bold">{selectedSlip.bankReference}</strong> has already been approved on past completed order{' '}
                          <span className="font-mono font-bold underline">
                            {selectedSlip.matchedOrderNumbers?.join(', ') || 'ORD-2026-8710'}
                          </span>.
                        </p>
                        <p className="text-[11px] text-red-700">
                          Do NOT approve or release reserved inventory. Stock allocation is blocked.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Dual Pane Body: Left Financials | Right Slip Viewer */}
                  <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slateBorder">
                    {/* Left Pane: Order Breakdown */}
                    <div className="p-5 space-y-4">
                      <div className="border-b border-slate-100 pb-3">
                        <div className="text-[10px] font-heading font-bold uppercase text-slate-400">
                          Customer Information
                        </div>
                        <div className="text-sm font-heading font-bold text-brandNavy mt-0.5">
                          {selectedSlip.customerName}
                        </div>
                        <div className="text-xs text-slate-600 font-mono mt-0.5 flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span>{selectedSlip.customerPhone}</span>
                        </div>
                        {selectedOrder && (
                          <div className="text-xs text-slate-500 mt-1">
                            {selectedOrder.deliveryAddress}, {selectedOrder.deliveryDistrict}
                          </div>
                        )}
                      </div>

                      {/* Deposit vs Expected Total */}
                      <div className="p-3.5 rounded-xl bg-slateCanvas border border-slateBorder space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500">Reported Bank:</span>
                          <span className="font-semibold text-slate-800 text-right text-[11px] truncate max-w-[180px]">
                            {selectedSlip.depositBankName}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500">Reference / Ref No:</span>
                          <span className="font-mono font-bold text-brandNavy">
                            {selectedSlip.bankReference}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs pt-1 border-t border-slateBorder">
                          <span className="text-slate-500">Deposited Amount:</span>
                          <span className="font-mono font-black text-brandNavy text-sm">
                            {selectedSlip.depositAmountLkr > 0 ? formatLkr(selectedSlip.depositAmountLkr) : 'Pending verification'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500">Expected Total:</span>
                          <span className="font-mono font-bold text-slate-700">
                            {formatLkr(selectedSlip.expectedOrderTotalLkr)}
                          </span>
                        </div>
                        {selectedSlip.depositAmountLkr === selectedSlip.expectedOrderTotalLkr ? (
                          <div className="text-[10px] font-bold text-emerald-700 flex items-center gap-1 pt-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Amounts match order total exactly</span>
                          </div>
                        ) : (
                          <div className="text-[10px] font-bold text-racingRed flex items-center gap-1 pt-1">
                            <AlertTriangle className="w-3.5 h-3.5 text-racingRed" />
                            <span>Amount discrepancy detected!</span>
                          </div>
                        )}
                      </div>

                      {/* Line Items Breakdown */}
                      {selectedOrder && (
                        <div className="space-y-2">
                          <div className="text-[10px] font-heading font-bold uppercase text-slate-400">
                            Purchased Parts ({selectedOrder.subOrders.length} Sub-Orders)
                          </div>
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                            {selectedOrder.subOrders.flatMap((sub) =>
                              sub.items.map((item) => (
                                <div
                                  key={item.productId}
                                  className="p-2 rounded-lg border border-slateBorder bg-white text-xs flex items-center justify-between"
                                >
                                  <div>
                                    <div className="font-heading font-bold text-brandNavy text-[11px] line-clamp-1">
                                      {item.name}
                                    </div>
                                    <div className="text-[10px] text-slate-400 font-mono">
                                      Qty: {item.qty} &bull; {sub.shopName}
                                    </div>
                                  </div>
                                  <div className="font-mono font-bold text-slate-800 text-xs">
                                    {formatLkr(item.customerLineTotalLkr)}
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right Pane: Interactive Receipt Viewer */}
                    <div className="p-5 flex flex-col items-center justify-between bg-slate-900/5 min-h-[380px]">
                      {/* Viewer Toolbar */}
                      <div className="w-full flex items-center justify-between gap-1 p-1 bg-white rounded-xl border border-slateBorder shadow-sm mb-3 text-xs">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setZoomLevel((z) => Math.min(z + 0.5, 3))}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                            title="Zoom In"
                          >
                            <ZoomIn className="w-4 h-4" />
                          </button>
                          <span className="font-mono text-[10px] text-slate-500 px-1">
                            {Math.round(zoomLevel * 100)}%
                          </span>
                          <button
                            type="button"
                            onClick={() => setZoomLevel((z) => Math.max(z - 0.5, 0.5))}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                            title="Zoom Out"
                          >
                            <ZoomOut className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setRotation((r) => (r + 90) % 360)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                            title="Rotate 90deg"
                          >
                            <RotateCw className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setHighContrast((c) => !c)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              highContrast ? 'bg-brandNavy text-white' : 'hover:bg-slate-100 text-slate-600'
                            }`}
                            title="ATM Slip Contrast Enhancement"
                          >
                            <Contrast className="w-4 h-4" />
                          </button>
                          <a
                            href={selectedSlip.slipFileUrl || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                            title="Download or view receipt"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                      </div>

                      <div className="w-full flex-1 flex items-center justify-center overflow-hidden p-2 min-h-[260px]">
                        {selectedSlip.fileMimeType.startsWith('image/') ? (
                          // The private receipt endpoint requires the staff session cookie.
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={selectedSlip.slipFileUrl} alt="Uploaded bank slip"
                            className="max-h-80 max-w-full object-contain"
                            style={{ transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
                              filter: highContrast ? 'contrast(200%) grayscale(100%)' : 'none' }} />
                        ) : (
                          <a href={selectedSlip.slipFileUrl} className="text-sm underline">Download PDF bank slip</a>
                        )}
                      </div>

                      {(selectedSlip.verificationStatus === 'PENDING_REVIEW' ||
                        selectedSlip.verificationStatus === 'SUSPECTED_FRAUD') && !selectedSlip.isDuplicateReference && (
                        <label className="block text-xs font-semibold">
                          Amount verified in bank account (LKR)
                          <input type="number" min="1" step="1" value={confirmedAmount}
                            onChange={(event) => setConfirmedAmount(event.target.value)}
                            className="mt-1 block rounded border p-2" />
                        </label>
                      )}

                      {/* Action Bar */}
                      <div className="w-full pt-4 mt-2 border-t border-slateBorder flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setShowRejectDialog(true)}
                          disabled={actionLoading || ['APPROVED', 'REJECTED'].includes(selectedSlip.verificationStatus)}
                          className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-racingRed border border-red-300 font-heading font-bold text-xs transition-colors disabled:opacity-50 flex items-center gap-1.5"
                        >
                          <X className="w-4 h-4" />
                          <span>Reject Receipt</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleApproveSlip(selectedSlip.id)}
                          disabled={actionLoading || ['APPROVED', 'REJECTED'].includes(selectedSlip.verificationStatus) ||
                            selectedSlip.isDuplicateReference || Number(confirmedAmount) !== selectedSlip.expectedOrderTotalLkr}
                          className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-bold text-xs transition-all shadow-md disabled:opacity-50 flex items-center gap-1.5"
                        >
                          <Check className="w-4 h-4 text-emerald-200" />
                          <span>Approve &amp; Route Order</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-12 text-center text-slate-400">
                  <FileCheck2 className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                  <p className="text-sm font-semibold">Select a deposit slip from the queue to verify</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CASH ON DELIVERY (COD) CONFIRMATION QUEUE */}
      {activeTab === 'cod' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slateBorder shadow-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slateBorder flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-brandNavy text-base">
                  Cash on Delivery (COD) Dispatch Authorization Queue
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sri Lankan automotive couriers require phone verification to confirm customer address before handover
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-heading font-bold bg-slate-100 text-slate-700 font-mono">
                {codOrders.length} Orders
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {codOrders.map((order) => {
                const isConfirmed = order.paymentStatus === 'COD_CONFIRMED';

                return (
                  <div
                    key={order.id}
                    className={`p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 transition-colors ${
                      isConfirmed ? 'bg-emerald-50/20' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="space-y-1 max-w-lg">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-brandNavy">
                          {order.orderNumber}
                        </span>
                        {isConfirmed ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>COD Confirmed</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                            Awaiting Phone Confirmation
                          </span>
                        )}
                      </div>

                      <div className="font-heading font-bold text-sm text-slate-800">
                        {order.customerName}
                      </div>

                      <div className="text-xs text-slate-600 font-mono flex items-center gap-3">
                        <span className="flex items-center gap-1 text-brandNavy font-bold">
                          <Phone className="w-3.5 h-3.5" />
                          <span>{order.customerPhone}</span>
                        </span>
                        <span>&bull;</span>
                        <span>District: {order.deliveryDistrict}</span>
                      </div>

                      <p className="text-xs text-slate-500">
                        Address: {order.deliveryAddress}
                        {order.deliveryNotes && (
                          <span className="block italic text-slate-600 text-[11px] mt-0.5">
                            &quot;{order.deliveryNotes}&quot;
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <div className="text-[10px] font-heading font-bold uppercase text-slate-400">
                          Total Payable at Doorstep
                        </div>
                        <div className="font-mono font-black text-brandNavy text-base">
                          {formatLkr(order.totalLkr)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Includes {formatLkr(order.deliveryFeeLkr)} courier fee
                        </div>
                      </div>

                      <div>
                        {isConfirmed ? (
                          <div className="px-4 py-2 rounded-xl bg-emerald-100 text-emerald-800 font-heading font-bold text-xs flex items-center gap-1.5">
                            <Check className="w-4 h-4 text-emerald-600" />
                            <span>Released to Dispatch</span>
                          </div>
                        ) : (
                          <div className="flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => handleConfirmCod(order.id)}
                            className="px-5 py-2 rounded-xl bg-brandNavy hover:bg-brandNavyDark text-white font-heading font-bold text-xs transition-all shadow-md disabled:opacity-50 flex items-center gap-1.5"
                          >
                            <Phone className="w-3.5 h-3.5 text-blue-200" />
                            <span>Confirm Phone &amp; Authorize</span>
                          </button>
                          <button type="button" disabled={actionLoading}
                            className="rounded-lg border px-3 py-1.5 text-xs text-red-700 disabled:opacity-50"
                            onClick={() => void handleCancelCod(order.id)}>
                            Cancel order
                          </button>
                        </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* REJECTION REASON MODAL */}
      {showRejectDialog && selectedSlip && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowRejectDialog(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slateBorder shadow-modal w-full max-w-md overflow-hidden animate-scaleUp"
          >
            <div className="px-6 py-4 bg-racingRed text-white flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-base">
                  Reject Bank Deposit Slip
                </h3>
                <p className="text-[11px] text-red-100">
                  {selectedSlip.orderNumber} &bull; Ref: {selectedSlip.bankReference}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRejectDialog(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRejectSlip} className="p-6 space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Rejection Reason *
                </label>
                <select
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value as BankSlipRejectionReason)}
                  className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs bg-white text-brandNavy font-semibold"
                >
                  {REJECTION_REASONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Auditor Notes / Instructions for Customer
                </label>
                <textarea
                  rows={3}
                  value={rejectionNotes}
                  onChange={(e) => setRejectionNotes(e.target.value)}
                  placeholder="e.g. Please re-upload a clear flat photo showing bank stamp and reference number."
                  className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs text-slateText focus:ring-2 focus:ring-racingRed"
                />
              </div>

              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-700">
                Rejecting will cancel reserved warehouse allocations and immediately dispatch an SMS/Email to{' '}
                <strong>{selectedSlip.customerPhone}</strong> with a secure re-upload link.
              </div>

              <div className="pt-3 border-t border-slateBorder flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowRejectDialog(false)}
                  className="px-4 py-2 rounded-lg border border-slateBorder text-xs font-heading font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-lg bg-racingRed hover:bg-racingRedHover text-white text-xs font-heading font-bold transition-all shadow-md disabled:opacity-50"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
