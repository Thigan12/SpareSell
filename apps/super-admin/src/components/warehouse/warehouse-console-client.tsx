'use client';

import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Barcode,
  Boxes,
  CheckCircle2,
  Clock,
  Edit,
  ExternalLink,
  FileText,
  Filter,
  Layers,
  MapPin,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Store,
  Tag,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import {
  formatLkr,
  type CentralWarehouseStockItem,
  type WarehouseDispatchBatch,
} from '@sparesell/shared';

interface WarehouseSummary {
  totalSkusCount: number;
  totalOnHandQty: number;
  totalReservedQty: number;
  totalAvailableQty: number;
  totalValuationLkr: number;
  lowStockAlertsCount: number;
  activeDispatchBatchesCount: number;
}

interface WarehouseConsoleClientProps {
  initialInventory: CentralWarehouseStockItem[];
  initialBatches: WarehouseDispatchBatch[];
  initialSummary: WarehouseSummary;
}

export function WarehouseConsoleClient({
  initialInventory,
  initialBatches,
  initialSummary,
}: WarehouseConsoleClientProps) {
  const [activeTab, setActiveTab] = React.useState<'inventory' | 'dispatch'>('inventory');
  const [inventory, setInventory] = React.useState<CentralWarehouseStockItem[]>(initialInventory);
  const [batches, setBatches] = React.useState<WarehouseDispatchBatch[]>(initialBatches);
  const [summary, setSummary] = React.useState<WarehouseSummary>(initialSummary);

  const [search, setSearch] = React.useState('');
  const [lowStockFilter, setLowStockFilter] = React.useState(false);

  // Stock Adjustment Modal State
  const [adjustingItem, setAdjustingItem] = React.useState<CentralWarehouseStockItem | null>(null);
  const [adjustDelta, setAdjustDelta] = React.useState('10');
  const [adjustReason, setAdjustReason] = React.useState('RESTOCK_INTAKE');
  const [adjusting, setAdjusting] = React.useState(false);

  // Bin Reassignment Modal State
  const [reassigningItem, setReassigningItem] = React.useState<CentralWarehouseStockItem | null>(null);
  const [newBinCode, setNewBinCode] = React.useState('');
  const [reassigning, setReassigning] = React.useState(false);

  // Manifest Batch Generator State
  const [showManifestModal, setShowManifestModal] = React.useState(false);
  const [selectedCourier, setSelectedCourier] = React.useState('Koombiyo Delivery');
  const [selectedSubOrders, setSelectedSubOrders] = React.useState<string[]>([]);
  const [eligibleSubOrders, setEligibleSubOrders] = React.useState<Array<{ id: string; subOrderNumber: string }>>([]);
  const [loadingEligible, setLoadingEligible] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);

  // Pagination State
  const [currentPage, setCurrentPage] = React.useState(1);
  const pageSize = 10;

  // Escape key listener for modals
  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setAdjustingItem(null);
        setReassigningItem(null);
        setShowManifestModal(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, lowStockFilter]);

  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; message: string } | null>(null);

  async function refreshWarehouse() {
    try {
      const res = await fetch('/api/v1/warehouse/inventory');
      if (res.ok) {
        const data = await res.json();
        setInventory(data.inventory);
        setSummary(data.summary);
      }
      const bRes = await fetch('/api/v1/warehouse/batches');
      if (bRes.ok) {
        const bData = await bRes.json();
        setBatches(bData.batches);
      }
    } catch {
      // transient ignore
    }
  }

  // Handle Stock Adjustment
  async function handleAdjustStock(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustingItem) return;
    setAdjusting(true);
    setFeedback(null);

    const deltaNum = parseInt(adjustDelta, 10);
    if (!deltaNum || deltaNum === 0) {
      setFeedback({ type: 'error', message: 'Delta must be a non-zero integer.' });
      setAdjusting(false);
      return;
    }

    if (deltaNum < 0 && adjustingItem.onHandQty + deltaNum < 0) {
      setFeedback({
        type: 'error',
        message: `Cannot reduce stock by ${Math.abs(deltaNum)} units. Current on-hand quantity is only ${adjustingItem.onHandQty}.`,
      });
      setAdjusting(false);
      return;
    }

    try {
      const res = await fetch(`/api/v1/warehouse/inventory/${adjustingItem.id}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          delta: deltaNum,
          reason: adjustReason,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Stock adjustment failed');

      setFeedback({
        type: 'success',
        message: data.message ?? 'Stock adjusted successfully.',
      });

      setInventory((prev) =>
        prev.map((i) => (i.id === adjustingItem.id ? data.item : i))
      );
      setAdjustingItem(null);
      refreshWarehouse();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message ?? 'Stock adjustment error' });
    } finally {
      setAdjusting(false);
    }
  }

  // Handle Bin Reassignment
  async function handleReassignBin(e: React.FormEvent) {
    e.preventDefault();
    if (!reassigningItem) return;
    setReassigning(true);
    setFeedback(null);

    if (!newBinCode.trim()) {
      setFeedback({ type: 'error', message: 'Bin code cannot be empty.' });
      setReassigning(false);
      return;
    }

    const binRegex = /^WH-[A-Z]-[0-9]{2}-R[0-9]{2}-S[0-9]-B[0-9]{2}$/;
    if (!binRegex.test(newBinCode.trim())) {
      setFeedback({
        type: 'error',
        message: 'Invalid bin code format. Must follow 5-tier pattern: WH-[Zone]-[Aisle]-R[Rack]-S[Shelf]-B[Bin] (e.g. WH-A-01-R02-S1-B04).',
      });
      setReassigning(false);
      return;
    }

    try {
      const res = await fetch(`/api/v1/warehouse/inventory/${reassigningItem.id}/reassign-bin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newBinLocation: newBinCode.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Bin reassignment failed');

      setFeedback({
        type: 'success',
        message: data.message ?? 'Bin location reassigned.',
      });

      setInventory((prev) =>
        prev.map((i) => (i.id === reassigningItem.id ? data.item : i))
      );
      setReassigningItem(null);
      refreshWarehouse();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message ?? 'Bin reassignment error' });
    } finally {
      setReassigning(false);
    }
  }

  async function openManifest() {
    setSelectedSubOrders([]);
    setEligibleSubOrders([]);
    setLoadingEligible(true);
    setShowManifestModal(true);
    try {
      const response = await fetch('/api/v1/warehouse/batches');
      if (!response.ok) throw new Error('Could not load eligible sub-orders');
      const data = await response.json();
      setEligibleSubOrders(data.eligibleSubOrders);
    } catch {
      setFeedback({ type: 'error', message: 'Could not load eligible sub-orders' });
      setShowManifestModal(false);
    } finally {
      setLoadingEligible(false);
    }
  }

  // Handle Create Courier Manifest
  async function handleCreateManifest(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/v1/warehouse/batches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courierPartner: selectedCourier,
          subOrderIds: selectedSubOrders,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Manifest generation failed');

      setFeedback({
        type: 'success',
        message: data.message ?? 'Manifest generated successfully.',
      });

      setBatches((prev) => [data.batch, ...prev]);
      setShowManifestModal(false);
      refreshWarehouse();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message ?? 'Manifest generation error' });
    } finally {
      setGenerating(false);
    }
  }

  async function handleDispatchBatch(batchId: string) {
    setFeedback(null);
    try {
      const response = await fetch('/api/v1/warehouse/batches', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'Dispatch failed');
      setBatches((current) => current.map((batch) => batch.id === batchId ? data.batch : batch));
      setFeedback({ type: 'success', message: 'Batch dispatched.' });
    } catch (error) {
      setFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Dispatch failed' });
    }
  }

  // Filtered inventory rows
  const filteredInventory = React.useMemo(() => {
    return inventory.filter((item) => {
      if (lowStockFilter && item.availableQty > item.lowStockThreshold) return false;

      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.barcode.includes(q) ||
        item.binLocation.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q)
      );
    });
  }, [inventory, lowStockFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredInventory.length / pageSize));
  const paginatedInventory = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredInventory.slice(start, start + pageSize);
  }, [filteredInventory, currentPage, pageSize]);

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
              SpareSell Central Warehouse &amp; Dispatch Hub
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-heading font-bold bg-slate-100 text-slate-700">
              Orugodawatta Logistics Complex
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            5-tier bin location addressing, stock intake, reorder thresholds, and courier manifest handover
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void openManifest()}
            className="px-4 py-2 rounded-xl bg-brandNavy hover:bg-brandNavyDark text-white font-heading font-bold text-xs transition-colors flex items-center gap-1.5 shadow-md"
          >
            <FileText className="w-3.5 h-3.5 text-blue-200" />
            <span>New Courier Manifest</span>
          </button>

          <button
            type="button"
            onClick={() => refreshWarehouse()}
            className="p-2 rounded-xl border border-slateBorder bg-white text-slate-600 hover:text-brandNavy hover:bg-slate-50 transition-colors"
            title="Refresh warehouse data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 Warehouse KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slateBorder bg-white shadow-card">
          <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-slate-500">
            Central Inventory Value
          </span>
          <div className="text-2xl sm:text-3xl font-heading font-black text-brandNavy mt-0.5">
            {formatLkr(summary.totalValuationLkr)}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">{summary.totalOnHandQty} total units across {summary.totalSkusCount} SKUs</p>
        </div>

        <div className="p-4 rounded-xl border border-emerald-300 bg-emerald-50/40 shadow-card">
          <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-emerald-700">
            Available to Dispatch
          </span>
          <div className="text-2xl sm:text-3xl font-heading font-black text-emerald-800 mt-0.5">
            {summary.totalAvailableQty} Units
          </div>
          <p className="text-[11px] text-emerald-600 mt-1">{summary.totalReservedQty} units reserved for live orders</p>
        </div>

        <div className="p-4 rounded-xl border border-amber-300 bg-amber-50/50 shadow-card">
          <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-amber-700">
            Low Stock Reorder Alerts
          </span>
          <div className="text-2xl sm:text-3xl font-heading font-black text-amber-800 mt-0.5">
            {summary.lowStockAlertsCount} SKUs
          </div>
          <p className="text-[11px] text-amber-600 mt-1">Below safe threshold</p>
        </div>

        <div className="p-4 rounded-xl border border-slateBorder bg-white shadow-card">
          <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-slate-500">
            Active Courier Batches
          </span>
          <div className="text-2xl sm:text-3xl font-heading font-black text-slate-800 mt-0.5">
            {summary.activeDispatchBatchesCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Koombiyo &bull; Domex &bull; Pronto</p>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex border-b border-slateBorder text-xs font-heading font-bold gap-8">
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'inventory'
              ? 'border-brandNavy text-brandNavy'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Boxes className="w-4 h-4" />
          <span>Central Bin Inventory</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-mono">
            {inventory.length} SKUs
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('dispatch')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'dispatch'
              ? 'border-brandNavy text-brandNavy'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Courier Handover Manifests</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-100 text-brandNavy font-mono">
            {batches.length} Batches
          </span>
        </button>
      </div>

      {/* TAB 1: CENTRAL BIN INVENTORY */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search part name, SKU, barcode, or bin address..."
                className="w-full pl-9 pr-3.5 py-1.5 rounded-lg border border-slateBorder text-xs text-slateText focus:outline-none focus:ring-2 focus:ring-brandNavy"
              />
            </div>

            <button
              type="button"
              onClick={() => setLowStockFilter((f) => !f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-heading font-bold transition-all flex items-center gap-1.5 ${
                lowStockFilter
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-white border border-slateBorder text-slate-600 hover:text-brandNavy'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Low Stock Alerts Only ({summary.lowStockAlertsCount})</span>
            </button>
          </div>

          {/* Inventory Table */}
          <div className="bg-white rounded-xl border border-slateBorder shadow-card overflow-hidden">
            <div className="overflow-x-auto min-w-full">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slateCanvas border-b border-slateBorder text-[10px] font-heading font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-4">Part / SKU / Barcode</th>
                    <th className="py-3 px-4">5-Tier Bin Address</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-center">On-Hand</th>
                    <th className="py-3 px-4 text-center">Reserved</th>
                    <th className="py-3 px-4 text-center">Available</th>
                    <th className="py-3 px-4">Unit Valuation</th>
                    <th className="py-3 px-4 text-right">Warehouse Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedInventory.map((item) => {
                    const isLowStock = item.availableQty <= item.lowStockThreshold;

                    return (
                      <tr
                        key={item.id}
                        className={`transition-colors ${
                          isLowStock ? 'bg-amber-50/40 hover:bg-amber-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        {/* Part Details */}
                        <td className="py-3.5 px-4">
                          <div className="font-heading font-bold text-brandNavy text-xs">
                            {item.name}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-2">
                            <span>SKU: {item.sku}</span>
                            <span>&bull;</span>
                            <span className="flex items-center gap-1">
                              <Barcode className="w-3 h-3 text-slate-400" />
                              <span>{item.barcode}</span>
                            </span>
                          </div>
                        </td>

                        {/* Bin Location */}
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-xs bg-slate-100 text-brandNavy px-2.5 py-1 rounded-lg border border-slate-200 inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-brandNavy" />
                            <span>{item.binLocation}</span>
                          </span>
                        </td>

                        {/* Category */}
                        <td className="py-3.5 px-4 text-slate-600 font-medium">
                          {item.category}
                        </td>

                        {/* On Hand */}
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-800">
                          {item.onHandQty}
                        </td>

                        {/* Reserved */}
                        <td className="py-3.5 px-4 text-center font-mono text-slate-500">
                          {item.reservedQty}
                        </td>

                        {/* Available */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`font-mono font-black text-xs px-2 py-0.5 rounded ${
                              isLowStock
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {item.availableQty}
                          </span>
                          {isLowStock && (
                            <span className="block text-[9px] font-bold text-amber-700 mt-0.5">
                              Low Stock (&le;{item.lowStockThreshold})
                            </span>
                          )}
                        </td>

                        {/* Unit Valuation */}
                        <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">
                          {formatLkr(item.unitCostLkr)}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setAdjustingItem(item);
                                setAdjustDelta('10');
                                setAdjustReason('RESTOCK_INTAKE');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-brandNavy hover:text-white text-slate-700 font-heading font-bold text-[11px] transition-colors"
                            >
                              Adjust Qty
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setReassigningItem(item);
                                setNewBinCode(item.binLocation);
                              }}
                              className="px-2.5 py-1 rounded-lg border border-slateBorder hover:bg-slate-100 text-slate-600 font-heading font-semibold text-[11px] transition-colors"
                            >
                              Move Bin
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="px-4 py-3 bg-slateCanvas border-t border-slateBorder flex items-center justify-between text-xs text-slate-500">
                <span>
                  Showing{' '}
                  <strong className="text-slate-700">
                    {Math.min((currentPage - 1) * pageSize + 1, filteredInventory.length)}-
                    {Math.min(currentPage * pageSize, filteredInventory.length)}
                  </strong>{' '}
                  of <strong className="text-slate-700">{filteredInventory.length}</strong> items
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-2.5 py-1 rounded border border-slateBorder bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-xs"
                  >
                    Previous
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
        </div>
      )}

      {/* TAB 2: COURIER HANDOVER MANIFESTS */}
      {activeTab === 'dispatch' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slateBorder shadow-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slateBorder flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-brandNavy text-base">
                  Courier Handover Manifests
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Consolidated pickup manifests for Koombiyo, Domex, and Pronto logistics drivers
                </p>
              </div>

              <button
                type="button"
                onClick={() => void openManifest()}
                className="px-3.5 py-1.5 rounded-lg bg-brandNavy text-white font-heading font-bold text-xs"
              >
                + New Manifest
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {batches.map((batch) => {
                const isDispatched = batch.status === 'DISPATCHED_TO_COURIER';

                return (
                  <div
                    key={batch.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-brandNavy">
                          {batch.batchCode}
                        </span>
                        {isDispatched ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            DISPATCHED
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                            PREPARING HANDOVER
                          </span>
                        )}
                      </div>

                      <div className="font-heading font-bold text-sm text-slate-800 flex items-center gap-1.5">
                        <Truck className="w-4 h-4 text-brandNavy" />
                        <span>{batch.courierPartner}</span>
                        <span className="text-slate-400 font-normal">
                          &bull; {batch.totalParcelsCount} Parcels
                        </span>
                      </div>

                      <div className="text-xs text-slate-500 font-mono">
                        Sub-Orders: {batch.subOrderIds.join(', ')}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {!isDispatched && (
                        <button type="button" onClick={() => void handleDispatchBatch(batch.id)}
                          className="rounded-lg border border-slateBorder px-3 py-1.5 text-xs font-bold">
                          Mark dispatched
                        </button>
                      )}
                      {batch.manifestPdfUrl && (
                        <a
                          href={batch.manifestPdfUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg border border-slateBorder text-slate-700 hover:bg-slate-50 font-heading font-bold text-xs flex items-center gap-1.5"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Open Manifest</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: STOCK ADJUSTMENT */}
      {adjustingItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setAdjustingItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slateBorder shadow-modal w-full max-w-md overflow-hidden animate-scaleUp"
          >
            <div className="px-6 py-4 bg-brandNavy text-white flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-base">
                  Adjust Warehouse Stock
                </h3>
                <p className="text-xs text-blue-200">
                  {adjustingItem.name} &bull; Bin: {adjustingItem.binLocation}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustingItem(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustStock} className="p-6 space-y-4">
              <div className="p-3 rounded-xl bg-slateCanvas border border-slateBorder flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-500">Current On-Hand:</span>
                  <div className="font-mono font-bold text-slate-800 text-sm mt-0.5">
                    {adjustingItem.onHandQty} Units
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-slate-500">Available:</span>
                  <div className="font-mono font-black text-brandNavy text-sm mt-0.5">
                    {adjustingItem.availableQty} Units
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Quantity Delta (+ to increase, - to decrease) *
                </label>
                <input
                  type="number"
                  required
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(e.target.value)}
                  placeholder="e.g. 10 or -2"
                  className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs font-mono font-bold text-brandNavy"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Mandatory Audit Reason *
                </label>
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs bg-white text-slate-800 font-semibold"
                >
                  <option value="RESTOCK_INTAKE">Restock Intake from Supplier</option>
                  <option value="CYCLE_COUNT_DISCREPANCY">Physical Cycle Count Discrepancy</option>
                  <option value="DAMAGED_IN_TRANSIT">Damaged / Defective Stock Write-off</option>
                  <option value="CUSTOMER_RETURN">Customer Return Put-away</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slateBorder flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAdjustingItem(null)}
                  className="px-4 py-2 rounded-lg border border-slateBorder text-xs font-heading font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={adjusting}
                  className="px-5 py-2 rounded-lg bg-brandNavy hover:bg-brandNavyDark text-white text-xs font-heading font-bold transition-all shadow-md disabled:opacity-50"
                >
                  {adjusting ? 'Adjusting...' : 'Confirm Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: BIN REASSIGNMENT */}
      {reassigningItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setReassigningItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slateBorder shadow-modal w-full max-w-md overflow-hidden animate-scaleUp"
          >
            <div className="px-6 py-4 bg-brandNavy text-white flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-base">
                  Reassign Bin Address
                </h3>
                <p className="text-xs text-blue-200">
                  {reassigningItem.name} &bull; SKU: {reassigningItem.sku}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReassigningItem(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReassignBin} className="p-6 space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  5-Tier Bin Address ([Zone]-[Aisle]-[Rack]-[Shelf]-[Bin]) *
                </label>
                <input
                  type="text"
                  required
                  value={newBinCode}
                  onChange={(e) => setNewBinCode(e.target.value)}
                  placeholder="e.g. WH-B-04-R02-S1-B05"
                  className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs font-mono font-bold text-brandNavy uppercase"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Example: Zone B, Aisle 04, Rack 02, Shelf 1, Bin 05
                </p>
              </div>

              <div className="pt-3 border-t border-slateBorder flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReassigningItem(null)}
                  className="px-4 py-2 rounded-lg border border-slateBorder text-xs font-heading font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={reassigning}
                  className="px-5 py-2 rounded-lg bg-brandNavy hover:bg-brandNavyDark text-white text-xs font-heading font-bold transition-all shadow-md disabled:opacity-50"
                >
                  {reassigning ? 'Reassigning...' : 'Save Bin Address'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: COURIER MANIFEST GENERATOR */}
      {showManifestModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowManifestModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slateBorder shadow-modal w-full max-w-md overflow-hidden animate-scaleUp"
          >
            <div className="px-6 py-4 bg-brandNavy text-white flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-base">
                  Generate Courier Handover Manifest
                </h3>
                <p className="text-xs text-blue-200">
                  Batch outgoing packages for courier driver pickup
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowManifestModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateManifest} className="p-6 space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Courier Delivery Partner *
                </label>
                <select
                  value={selectedCourier}
                  onChange={(e) => setSelectedCourier(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs bg-white text-brandNavy font-semibold"
                >
                  <option value="Koombiyo Delivery">Koombiyo Delivery (Islandwide)</option>
                  <option value="Domex Courier">Domex Courier (Colombo Same-Day)</option>
                  <option value="Pronto Lanka">Pronto Lanka Express</option>
                  <option value="Prompt Xpress">Prompt Xpress Logistics</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Included Sub-Orders ({selectedSubOrders.length} Parcels)
                </label>
                <div className="p-3 rounded-lg bg-slateCanvas border border-slateBorder font-mono text-xs text-slate-700 space-y-1 max-h-32 overflow-y-auto">
                  {loadingEligible && <p>Loading sub-orders…</p>}
                  {!loadingEligible && eligibleSubOrders.length === 0 && <p>No sub-orders ready for a batch.</p>}
                  {eligibleSubOrders.map((sub) => (
                    <label key={sub.id} className="flex items-center gap-2">
                      <input type="checkbox" checked={selectedSubOrders.includes(sub.id)}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setSelectedSubOrders((ids) => checked
                            ? [...ids, sub.id]
                            : ids.filter((id) => id !== sub.id));
                        }} />
                      {sub.subOrderNumber}
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slateBorder flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowManifestModal(false)}
                  className="px-4 py-2 rounded-lg border border-slateBorder text-xs font-heading font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={generating || selectedSubOrders.length === 0}
                  className="px-5 py-2 rounded-lg bg-brandNavy hover:bg-brandNavyDark text-white text-xs font-heading font-bold transition-all shadow-md disabled:opacity-50"
                >
                  {generating ? 'Generating...' : 'Generate Manifest PDF'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
