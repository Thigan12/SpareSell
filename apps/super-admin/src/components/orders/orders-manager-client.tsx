'use client';

import * as React from 'react';
import {
  AlertCircle,
  ArrowRight,
  Boxes,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  MapPin,
  Package,
  Phone,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  Truck,
  User,
  X,
  Zap,
} from 'lucide-react';
import {
  formatLkr,
  type AdminSubOrder,
  type AdminSubOrderStatus,
  type MasterCustomerOrder,
  type MasterPaymentStatus,
} from '@sparesell/shared';

const STATUS_OPTIONS: Array<{ value: AdminSubOrderStatus; label: string }> = [
  { value: 'PENDING_APPROVAL', label: '1. Pending Approval' },
  { value: 'ROUTED_TO_SHOP', label: '2. Routed to Partner Shop' },
  { value: 'PACKING', label: '3. In Packing' },
  { value: 'READY_FOR_COURIER', label: '4. Ready for Courier' },
  { value: 'CROSS_DOCK_TRANSIT', label: '5. In Transit to Central Hub' },
  { value: 'AT_CENTRAL_HUB', label: '6. Received at Central Warehouse' },
  { value: 'DISPATCHED', label: '7. Dispatched to Customer' },
  { value: 'DELIVERED', label: '8. Delivered & Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

interface OrdersManagerClientProps {
  initialOrders: MasterCustomerOrder[];
}

export function OrdersManagerClient({ initialOrders }: OrdersManagerClientProps) {
  const [orders, setOrders] = React.useState<MasterCustomerOrder[]>(initialOrders);
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'ALL' | 'CROSS_DOCK' | 'PAID' | 'AWAITING_PAYMENT'>('ALL');

  // Selected Order for Splitting Breakdown Drawer
  const [selectedOrderId, setSelectedOrderId] = React.useState<string | null>(
    orders[0]?.id ?? null
  );

  // Sub-Order Status Editing State
  const [editingSubOrder, setEditingSubOrder] = React.useState<AdminSubOrder | null>(null);
  const [newStatus, setNewStatus] = React.useState<AdminSubOrderStatus>('ROUTED_TO_SHOP');
  const [courierPartner, setCourierPartner] = React.useState('Koombiyo Delivery');
  const [waybillCode, setWaybillCode] = React.useState('');
  const [updating, setUpdating] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Pagination State
  const [currentPage, setCurrentPage] = React.useState(1);
  const pageSize = 10;

  // Escape key listener for editing modal
  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && editingSubOrder) {
        setEditingSubOrder(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingSubOrder]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  const selectedOrder = React.useMemo(() => {
    return orders.find((o) => o.id === selectedOrderId) ?? null;
  }, [orders, selectedOrderId]);

  async function refreshOrders() {
    try {
      const res = await fetch('/api/v1/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders);
      }
    } catch {
      // transient ignore
    }
  }

  async function handleUpdateSubOrderStatus(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSubOrder) return;
    setUpdating(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/v1/orders/sub-orders/${editingSubOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          courierPartner: courierPartner || undefined,
          waybillCode: waybillCode.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to update sub-order');

      setFeedback({
        type: 'success',
        message: data.message ?? 'Sub-order status updated.',
      });

      setEditingSubOrder(null);
      refreshOrders();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message ?? 'Update failed' });
    } finally {
      setUpdating(false);
    }
  }

  // Filtered master orders
  const filteredOrders = React.useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter === 'CROSS_DOCK' && !o.isCrossDockConsolidation) return false;
      if (
        statusFilter === 'PAID' &&
        o.paymentStatus !== 'SLIP_APPROVED' &&
        o.paymentStatus !== 'COD_CONFIRMED'
      )
        return false;
      if (
        statusFilter === 'AWAITING_PAYMENT' &&
        o.paymentStatus !== 'AWAITING_SLIP_VERIFICATION' &&
        o.paymentStatus !== 'COD_PENDING_CONFIRMATION'
      )
        return false;

      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.deliveryDistrict.toLowerCase().includes(q) ||
        o.subOrders.some((s) => s.shopName.toLowerCase().includes(q))
      );
    });
  }, [orders, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const paginatedOrders = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, currentPage, pageSize]);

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
              <AlertCircle className="w-4 h-4 text-racingRed" />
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
              Multi-Merchant Orders &amp; Splitting Hub
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-heading font-bold bg-blue-100 text-brandNavy">
              {orders.length} Master Orders
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Multi-merchant order routing, partner shop fulfillment tracking, and central warehouse cross-dock consolidation
          </p>
        </div>

        <button
          type="button"
          onClick={() => refreshOrders()}
          className="p-2 rounded-xl border border-slateBorder bg-white text-slate-600 hover:text-brandNavy hover:bg-slate-50 transition-colors"
          title="Refresh orders"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Main Grid: Orders List & Detailed Decomposition Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (5 Cols): Orders List */}
        <div className="lg:col-span-5 space-y-3">
          {/* Controls Bar */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search orders, customers, or shops..."
                className="w-full pl-9 pr-3.5 py-1.5 rounded-lg border border-slateBorder text-xs text-slateText focus:outline-none focus:ring-2 focus:ring-brandNavy"
              />
            </div>

            <div className="flex items-center p-1 bg-slateCanvas rounded-xl border border-slateBorder text-[11px] font-heading font-bold">
              <button
                type="button"
                onClick={() => setStatusFilter('ALL')}
                className={`flex-1 py-1 rounded-lg transition-all ${
                  statusFilter === 'ALL'
                    ? 'bg-brandNavy text-white shadow-sm'
                    : 'text-slate-600 hover:text-brandNavy'
                }`}
              >
                All ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('CROSS_DOCK')}
                className={`flex-1 py-1 rounded-lg transition-all ${
                  statusFilter === 'CROSS_DOCK'
                    ? 'bg-brandNavy text-white shadow-sm'
                    : 'text-slate-600 hover:text-brandNavy'
                }`}
              >
                Cross-Dock ({orders.filter((o) => o.isCrossDockConsolidation).length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('PAID')}
                className={`flex-1 py-1 rounded-lg transition-all ${
                  statusFilter === 'PAID'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                Paid / Confirmed
              </button>
            </div>
          </div>

          {/* Orders Cards */}
          <div className="space-y-2 max-h-[620px] overflow-y-auto pr-1">
            {paginatedOrders.map((order) => {
              const isSelected = order.id === selectedOrderId;
              const isPaid =
                order.paymentStatus === 'SLIP_APPROVED' || order.paymentStatus === 'COD_CONFIRMED';

              return (
                <div
                  key={order.id}
                  onClick={() => setSelectedOrderId(order.id)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-2 border-brandNavy bg-blue-50/50 shadow-md'
                      : 'border-slateBorder bg-white hover:border-brandNavy/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-brandNavy">
                      {order.orderNumber}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {order.isCrossDockConsolidation && (
                        <span className="px-2 py-0.5 rounded text-[9px] font-black bg-purple-100 text-purple-800 flex items-center gap-0.5">
                          <Layers className="w-2.5 h-2.5" />
                          <span>CROSS-DOCK</span>
                        </span>
                      )}
                      {isPaid ? (
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800">
                          PAID
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800">
                          AWAITING FUNDS
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-xs font-heading font-semibold text-slate-800 mt-1">
                    {order.customerName} &bull; <span className="font-mono text-slate-500">{order.customerPhone}</span>
                  </div>

                  <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                    <span>
                      {order.subOrders.length} Sub-Order{order.subOrders.length > 1 ? 's' : ''} ({order.deliveryDistrict})
                    </span>
                    <strong className="font-mono text-brandNavy font-bold">{formatLkr(order.totalLkr)}</strong>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
              <span>
                Showing {Math.min((currentPage - 1) * pageSize + 1, filteredOrders.length)}-
                {Math.min(currentPage * pageSize, filteredOrders.length)} of {filteredOrders.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1 rounded border border-slateBorder bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-xs"
                >
                  Prev
                </button>
                <span className="font-mono font-bold text-brandNavy px-1">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1 rounded border border-slateBorder bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-xs"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column (7 Cols): Decomposed Sub-Orders Breakdown */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slateBorder shadow-card overflow-hidden">
          {selectedOrder ? (
            <div>
              {/* Drawer Header */}
              <div className="px-6 py-4 bg-brandNavy text-white flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading font-bold text-base">
                      {selectedOrder.orderNumber}
                    </h3>
                    {selectedOrder.isCrossDockConsolidation && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-black bg-purple-500 text-white">
                        MULTI-MERCHANT CONSOLIDATION
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-blue-200 mt-1">
                    <span>Customer: <strong className="text-white">{selectedOrder.customerName}</strong></span>
                    <span>&bull;</span>
                    <a
                      href={`tel:${selectedOrder.customerPhone}`}
                      className="inline-flex items-center gap-1 text-white hover:underline"
                    >
                      <Phone className="w-3 h-3 text-emerald-400" />
                      <span>{selectedOrder.customerPhone}</span>
                    </a>
                    <span>&bull;</span>
                    <a
                      href={`https://wa.me/${selectedOrder.customerPhone.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-400 hover:text-emerald-300 font-semibold"
                    >
                      WhatsApp
                    </a>
                    <span>&bull;</span>
                    <span>{selectedOrder.deliveryDistrict}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-heading font-semibold transition-colors"
                    title="Print customer packing slip"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Slip</span>
                  </button>
                  <div className="text-right">
                    <div className="font-mono font-black text-lg text-white">
                      {formatLkr(selectedOrder.totalLkr)}
                    </div>
                    <span className="text-[10px] font-mono text-blue-200">
                      Payment: {selectedOrder.paymentMethod}
                    </span>
                  </div>
                </div>
              </div>

              {/* Order Decomposition Explanation */}
              <div className="p-4 bg-slateCanvas border-b border-slateBorder text-xs text-slate-600 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Boxes className="w-4 h-4 text-brandNavy" />
                  <span>
                    Unified customer cart automatically decomposed into{' '}
                    <strong>{selectedOrder.subOrders.length} independent Sub-Orders</strong>.
                  </span>
                </div>
                {selectedOrder.isCrossDockConsolidation && (
                  <span className="text-[11px] font-bold text-purple-700">
                    Routing: Cross-Dock Hub (Orugodawatta)
                  </span>
                )}
              </div>

              {/* Sub-Orders List */}
              <div className="p-6 space-y-4">
                {selectedOrder.subOrders.map((sub, idx) => {
                  return (
                    <div
                      key={sub.id}
                      className="p-4 rounded-xl border border-slateBorder bg-white shadow-sm space-y-3"
                    >
                      {/* Sub-order Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-2.5">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs text-brandNavy">
                              Sub-Order #{idx + 1}: {sub.subOrderNumber}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-brandNavy">
                              {sub.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mt-0.5">
                            <Store className="w-3.5 h-3.5 text-slate-400" />
                            <span>{sub.shopName}</span>
                            {sub.shopCity && <span className="text-slate-400 font-normal">({sub.shopCity})</span>}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingSubOrder(sub);
                            setNewStatus(sub.status);
                            setCourierPartner(sub.courierPartner || 'Koombiyo Delivery');
                            setWaybillCode(sub.waybillCode || '');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-brandNavy hover:text-white text-slate-700 font-heading font-bold text-xs transition-colors self-start sm:self-auto"
                        >
                          Advance Status
                        </button>
                      </div>

                      {/* Items Table */}
                      <div className="space-y-1.5">
                        {sub.items.map((item) => (
                          <div
                            key={item.productId}
                            className="p-2.5 rounded-lg bg-slateCanvas/60 border border-slate-200/60 text-xs flex items-center justify-between"
                          >
                            <div>
                              <div className="font-heading font-bold text-brandNavy">
                                {item.name}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                                <span>SKU: {item.sku}</span>
                                <span>&bull;</span>
                                <span>Qty: {item.qty}</span>
                              </div>
                            </div>

                            <div className="text-right">
                              <div className="font-mono font-bold text-brandNavy text-xs">
                                {formatLkr(item.customerLineTotalLkr)}
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                Base: {formatLkr(item.lineBasePayoutLkr)} (Margin: +{formatLkr(item.linePlatformGrossMarginLkr)})
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Financial Footer */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-500">
                          Shop Base Payout: <strong className="text-slate-800">{formatLkr(sub.basePayoutTotalLkr)}</strong>
                        </span>
                        <span className="text-emerald-700 font-bold">
                          Platform Margin: +{formatLkr(sub.platformGrossMarginLkr)}
                        </span>
                      </div>

                      {/* Courier & Waybill Code */}
                      {sub.waybillCode && (
                        <div className="p-2 rounded bg-blue-50 border border-blue-200 text-[11px] font-mono text-brandNavy flex items-center justify-between">
                          <span>Courier: {sub.courierPartner}</span>
                          <span>Waybill: <strong>{sub.waybillCode}</strong></span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-400">
              <Package className="w-12 h-12 mx-auto mb-2 text-slate-300" />
              <p className="text-sm font-semibold">Select an order from the list to view multi-merchant sub-orders</p>
            </div>
          )}
        </div>
      </div>

      {/* SUB-ORDER STATUS MODAL */}
      {editingSubOrder && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingSubOrder(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slateBorder shadow-modal w-full max-w-md overflow-hidden animate-scaleUp"
          >
            <div className="px-6 py-4 bg-brandNavy text-white flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-base">
                  Advance Sub-Order Status
                </h3>
                <p className="text-xs text-blue-200">
                  {editingSubOrder.subOrderNumber} &bull; {editingSubOrder.shopName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSubOrder(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSubOrderStatus} className="p-6 space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Sub-Order Workflow Status *
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as AdminSubOrderStatus)}
                  className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs bg-white text-brandNavy font-semibold"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Courier Partner
                </label>
                <select
                  value={courierPartner}
                  onChange={(e) => setCourierPartner(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs bg-white text-slate-800"
                >
                  <option value="Koombiyo Delivery">Koombiyo Delivery (Islandwide)</option>
                  <option value="Domex Courier">Domex Courier (Same Day / Next Day)</option>
                  <option value="Pronto Lanka">Pronto Lanka Express</option>
                  <option value="Prompt Xpress">Prompt Xpress Logistics</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Courier Tracking / Waybill Number
                </label>
                <input
                  type="text"
                  value={waybillCode}
                  onChange={(e) => setWaybillCode(e.target.value)}
                  placeholder="e.g. KMB-WP-884021"
                  className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs font-mono font-bold text-brandNavy"
                />
              </div>

              <div className="pt-3 border-t border-slateBorder flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingSubOrder(null)}
                  className="px-4 py-2 rounded-lg border border-slateBorder text-xs font-heading font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={updating}
                  className="px-5 py-2 rounded-lg bg-brandNavy hover:bg-brandNavyDark text-white text-xs font-heading font-bold transition-all shadow-md disabled:opacity-50"
                >
                  {updating ? 'Updating...' : 'Save Sub-Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
