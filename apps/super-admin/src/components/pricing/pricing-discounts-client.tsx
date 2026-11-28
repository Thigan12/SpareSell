'use client';

import * as React from 'react';
import Image from 'next/image';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Check,
  CheckCircle2,
  ChevronRight,
  DollarSign,
  Edit,
  ExternalLink,
  Flame,
  Layers,
  Percent,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Store,
  Tag,
  TrendingDown,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import {
  formatLkr,
  type DiscountType,
  type MarginAlert,
  type MarginStatus,
  type MasterCatalogProduct,
  type SecondaryShopOffer,
} from '@sparesell/shared';

const PRESET_BADGES = [
  '15% OFF',
  '10% OFF',
  'SPECIAL OFFER',
  'FLASH DEAL',
  'WEEKEND SAVER',
  'MONSOON CLEARANCE',
];

interface MarginSummary {
  totalAlerts: number;
  criticalLossCount: number;
  warningCount: number;
  unacknowledgedCount: number;
  healthyProductsCount: number;
}

interface PricingDiscountsClientProps {
  initialProducts: MasterCatalogProduct[];
  initialAlerts?: MarginAlert[];
  initialSummary?: MarginSummary;
  highlightId?: string;
  initialTab?: 'matrix' | 'watchdog';
}

export function PricingDiscountsClient({
  initialProducts,
  initialAlerts = [],
  initialSummary = {
    totalAlerts: initialAlerts.length,
    criticalLossCount: initialAlerts.filter((a) => a.status === 'CRITICAL_LOSS' && !a.isAcknowledged).length,
    warningCount: initialAlerts.filter((a) => a.status === 'WARNING' && !a.isAcknowledged).length,
    unacknowledgedCount: initialAlerts.filter((a) => !a.isAcknowledged).length,
    healthyProductsCount: initialProducts.length - initialAlerts.length,
  },
  highlightId,
  initialTab = 'matrix',
}: PricingDiscountsClientProps) {
  const [activeTab, setActiveTab] = React.useState<'matrix' | 'watchdog'>(initialTab);
  const [products, setProducts] = React.useState<MasterCatalogProduct[]>(initialProducts);
  const [alerts, setAlerts] = React.useState<MarginAlert[]>(initialAlerts);
  const [summary, setSummary] = React.useState<MarginSummary>(initialSummary);

  const [search, setSearch] = React.useState('');
  const [marginFilter, setMarginFilter] = React.useState<'ALL' | 'BREACHED' | 'HEALTHY'>('ALL');
  const [watchdogFilter, setWatchdogFilter] = React.useState<'ALL' | 'UNACKNOWLEDGED' | 'CRITICAL' | 'WARNING'>('UNACKNOWLEDGED');

  // Edit Pricing Modal State
  const [editingProduct, setEditingProduct] = React.useState<MasterCatalogProduct | null>(null);
  const [salePrice, setSalePrice] = React.useState<string>('');
  const [regularPrice, setRegularPrice] = React.useState<string>('');
  const [discountType, setDiscountType] = React.useState<DiscountType>('NONE');
  const [discountValue, setDiscountValue] = React.useState<string>('0');
  const [discountBadge, setDiscountBadge] = React.useState<string>('');
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Price Hike Simulator State
  const [showSimulator, setShowSimulator] = React.useState(false);
  const [simProductId, setSimProductId] = React.useState(products[0]?.id || '');
  const [simNewBasePrice, setSimNewBasePrice] = React.useState('26000');
  const [simulating, setSimulating] = React.useState(false);

  // Auto open highlight product from query parameter (e.g. from Overview Margin Watchdog)
  React.useEffect(() => {
    if (highlightId) {
      const match = products.find((p) => p.id === highlightId);
      if (match) {
        openPricingModal(match);
      }
    }
  }, [highlightId, products]);

  function openPricingModal(product: MasterCatalogProduct) {
    setEditingProduct(product);
    setSalePrice(String(product.salePriceLkr));
    setRegularPrice(String(product.regularPriceLkr ?? product.salePriceLkr));
    setDiscountType(product.discountType);
    setDiscountValue(String(product.discountValue));
    setDiscountBadge(product.discountBadge ?? '');
    setFeedback(null);
  }

  // Real-time calculations inside modal
  const modalSaleNum = parseInt(salePrice, 10) || 0;
  const modalRegularNum = parseInt(regularPrice, 10) || modalSaleNum;
  const modalBasePrice = editingProduct?.primaryShopBasePriceLkr ?? 0;
  const modalGrossMargin = modalSaleNum - modalBasePrice;
  const modalMarginPct = modalSaleNum > 0 ? (modalGrossMargin / modalSaleNum) * 100 : 0;
  const modalIsLoss = modalGrossMargin < 0;
  const modalIsLow = modalMarginPct < 8;

  async function handleSavePricing(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct) return;
    setSaving(true);
    setFeedback(null);

    const saleNum = parseInt(salePrice, 10);
    const regularNum = regularPrice ? parseInt(regularPrice, 10) : saleNum;

    if (isNaN(saleNum) || saleNum <= 0) {
      setFeedback({ type: 'error', message: 'Website selling price must be a positive integer in LKR.' });
      setSaving(false);
      return;
    }

    if (regularNum < saleNum) {
      setFeedback({ type: 'error', message: 'Regular MSRP price cannot be lower than the website selling price.' });
      setSaving(false);
      return;
    }

    if (discountType === 'PERCENTAGE') {
      const val = parseInt(discountValue, 10);
      if (isNaN(val) || val <= 0 || val > 80) {
        setFeedback({ type: 'error', message: 'Percentage discount must be between 1% and 80%.' });
        setSaving(false);
        return;
      }
    } else if (discountType === 'FIXED_LKR') {
      const val = parseInt(discountValue, 10);
      if (isNaN(val) || val <= 0 || val >= saleNum) {
        setFeedback({ type: 'error', message: 'Fixed LKR discount must be greater than 0 and less than the selling price.' });
        setSaving(false);
        return;
      }
    }

    try {
      const res = await fetch(`/api/v1/catalog/${editingProduct.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          salePriceLkr: saleNum,
          regularPriceLkr: regularNum,
          discountType,
          discountValue: parseInt(discountValue, 10) || 0,
          discountBadge: discountBadge.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to update pricing');

      setProducts((prev) =>
        prev.map((p) => (p.id === editingProduct.id ? data.product : p))
      );
      setEditingProduct(null);
      setFeedback({
        type: 'success',
        message: `Pricing and discounts for ${data.product.name} updated successfully.`,
      });
      // Refresh summary
      refreshAlerts();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message ?? 'Update error' });
    } finally {
      setSaving(false);
    }
  }

  async function refreshAlerts() {
    try {
      const res = await fetch('/api/v1/margin-alerts');
      if (res.ok) {
        const data = await res.json();
        setAlerts(data.alerts);
        setSummary(data.summary);
      }
    } catch {
      // ignore transient refresh errors
    }
  }

  // Switch primary merchant to a secondary shop offer with lower base cost
  async function handleSwitchPrimaryMerchant(productId: string, newShopId: string) {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/catalog/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPrimaryShopId: newShopId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Switch merchant failed');

      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? data.product : p))
      );
      if (editingProduct?.id === productId) {
        setEditingProduct(data.product);
      }
      setFeedback({
        type: 'success',
        message: `Primary merchant switched to ${data.product.primaryShopName} (Base Payout: ${formatLkr(data.product.primaryShopBasePriceLkr)}).`,
      });
      refreshAlerts();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message ?? 'Switch merchant error' });
    } finally {
      setSaving(false);
    }
  }

  // Handle Quick Action on Racing Red Margin Alert
  async function handleResolveAlert(
    alertId: string,
    action: 'AUTO_ADJUST_PRICE' | 'SWITCH_SHOP' | 'UNPUBLISH' | 'ACKNOWLEDGE',
    params: { targetMarginPercent?: number; targetShopId?: string; notes?: string } = {}
  ) {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/margin-alerts/${alertId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...params }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to resolve margin alert');

      setFeedback({
        type: 'success',
        message: data.message ?? 'Margin alert resolved.',
      });

      // Update alert in local state
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? data.alert : a))
      );

      // Re-fetch product list and summary
      const catRes = await fetch('/api/v1/catalog');
      if (catRes.ok) {
        const catData = await catRes.json();
        setProducts(catData.products);
      }
      refreshAlerts();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message ?? 'Resolution error' });
    } finally {
      setSaving(false);
    }
  }

  // Handle Simulate Restock Arrival Price Hike
  async function handleSimulatePriceHike(e: React.FormEvent) {
    e.preventDefault();
    if (!simProductId) return;
    setSimulating(true);
    setFeedback(null);

    const product = products.find((p) => p.id === simProductId);
    if (!product) return;

    try {
      const res = await fetch('/api/v1/margin-alerts/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: simProductId,
          shopId: product.primaryShopId,
          newBasePriceLkr: parseInt(simNewBasePrice, 10) || 0,
          trigger: 'ARRIVAL_PRICE_HIKE',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Simulation failed');

      setShowSimulator(false);
      setFeedback({
        type: 'success',
        message: `Restock price hike simulated! Racing Red watchdog triggered new alert for ${data.alert.productName}.`,
      });

      // Switch to watchdog tab to view alert
      setActiveTab('watchdog');
      refreshAlerts();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message ?? 'Simulation error' });
    } finally {
      setSimulating(false);
    }
  }

  // Filtered pricing rows
  const [currentPage, setCurrentPage] = React.useState(1);
  const pageSize = 10;

  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setEditingProduct(null);
        setShowSimulator(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, marginFilter]);

  // Filtered pricing rows
  const filteredProducts = React.useMemo(() => {
    return products.filter((p) => {
      const grossMargin = p.salePriceLkr - p.primaryShopBasePriceLkr;
      const marginPct = (grossMargin / p.salePriceLkr) * 100;
      const isBreached = grossMargin < 0 || marginPct < 8;

      if (marginFilter === 'BREACHED' && !isBreached) return false;
      if (marginFilter === 'HEALTHY' && isBreached) return false;

      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.primaryShopName.toLowerCase().includes(q)
      );
    });
  }, [products, marginFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const paginatedProducts = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  // Filtered watchdog alerts
  const filteredAlerts = React.useMemo(() => {
    return alerts.filter((a) => {
      if (watchdogFilter === 'UNACKNOWLEDGED' && a.isAcknowledged) return false;
      if (watchdogFilter === 'CRITICAL' && a.status !== 'CRITICAL_LOSS') return false;
      if (watchdogFilter === 'WARNING' && a.status !== 'WARNING') return false;

      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        a.productName.toLowerCase().includes(q) ||
        a.sku.toLowerCase().includes(q) ||
        a.shopName.toLowerCase().includes(q) ||
        (a.notes && a.notes.toLowerCase().includes(q))
      );
    });
  }, [alerts, watchdogFilter, search]);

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
              E-Commerce Pricing &amp; Margin Protection
            </h1>
            {summary.unacknowledgedCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-heading font-black bg-racingRed text-white flex items-center gap-1 shadow-sm">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>{summary.unacknowledgedCount} Margin Breaches</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Master retail pricing, gross margin protection, restock supplier alerts, and multi-merchant routing
          </p>
        </div>

        {/* Global Action / Simulator Trigger */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSimulator(true)}
            className="px-3 py-1.5 rounded-xl border border-slateBorder bg-white text-slate-700 hover:bg-slate-50 font-heading font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Zap className="w-3.5 h-3.5 text-racingRed" />
            <span>Simulate Restock Hike (Dev Tool)</span>
          </button>

          <button
            type="button"
            onClick={() => refreshAlerts()}
            className="p-2 rounded-xl border border-slateBorder bg-white text-slate-600 hover:text-brandNavy hover:bg-slate-50 transition-colors"
            title="Refresh watchdog telemetry"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Dual Workspace Mode Tabs */}
      <div className="flex border-b border-slateBorder text-xs font-heading font-bold gap-8">
        <button
          type="button"
          onClick={() => setActiveTab('matrix')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'matrix'
              ? 'border-brandNavy text-brandNavy'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Pricing &amp; Discount Matrix</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-mono">
            {products.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('watchdog')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'watchdog'
              ? 'border-racingRed text-racingRed'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <ShieldAlert className="w-4 h-4 text-racingRed" />
          <span>Margin Protection Watchdog</span>
          {summary.unacknowledgedCount > 0 ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-racingRed text-white font-bold">
              {summary.unacknowledgedCount} Action Required
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800">
              Clear
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: SOVEREIGN PRICING MATRIX */}
      {activeTab === 'matrix' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by part name, SKU, or primary vendor..."
                className="w-full pl-9 pr-3.5 py-1.5 rounded-lg border border-slateBorder text-xs text-slateText focus:outline-none focus:ring-2 focus:ring-brandNavy"
              />
            </div>

            <div className="flex items-center p-1 bg-slateCanvas rounded-xl border border-slateBorder text-xs">
              <button
                type="button"
                onClick={() => setMarginFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg font-heading font-bold transition-all ${
                  marginFilter === 'ALL'
                    ? 'bg-brandNavy text-white shadow-sm'
                    : 'text-slate-600 hover:text-brandNavy'
                }`}
              >
                All Listings ({products.length})
              </button>
              <button
                type="button"
                onClick={() => setMarginFilter('BREACHED')}
                className={`px-3 py-1.5 rounded-lg font-heading font-bold transition-all flex items-center gap-1.5 ${
                  marginFilter === 'BREACHED'
                    ? 'bg-racingRed text-white shadow-sm'
                    : 'text-racingRed hover:bg-racingRedLight/50'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Breached / Low (&lt;8%)</span>
              </button>
              <button
                type="button"
                onClick={() => setMarginFilter('HEALTHY')}
                className={`px-3 py-1.5 rounded-lg font-heading font-bold transition-all ${
                  marginFilter === 'HEALTHY'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                Healthy (&ge;15%)
              </button>
            </div>
          </div>

          {/* Pricing Matrix Table */}
          <div className="bg-white rounded-xl border border-slateBorder shadow-card overflow-hidden">
            <div className="overflow-x-auto min-w-full">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slateCanvas border-b border-slateBorder text-[10px] font-heading font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-4">Master Part Details</th>
                    <th className="py-3 px-4">Primary Merchant</th>
                    <th className="py-3 px-4">Base Payout (LKR)</th>
                    <th className="py-3 px-4">Website Sale Price</th>
                    <th className="py-3 px-4">Regular MSRP</th>
                    <th className="py-3 px-4">Gross Margin</th>
                    <th className="py-3 px-4">Active Discount</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedProducts.map((p) => {
                    const grossMargin = p.salePriceLkr - p.primaryShopBasePriceLkr;
                    const marginPct = (grossMargin / p.salePriceLkr) * 100;
                    const isLoss = grossMargin < 0;
                    const isLow = marginPct < 8;

                    return (
                      <tr
                        key={p.id}
                        className={`transition-colors ${
                          isLoss
                            ? 'bg-red-50/60 hover:bg-red-50'
                            : isLow
                            ? 'bg-amber-50/40 hover:bg-amber-50/70'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        {/* Part Details */}
                        <td className="py-3.5 px-4">
                          <div className="font-heading font-bold text-brandNavy text-xs">
                            {p.name}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-2">
                            <span>SKU: {p.sku}</span>
                            <span>&bull;</span>
                            <span>OEM: {p.mpn}</span>
                            <span>&bull;</span>
                            <span className="text-slate-600">{p.brand}</span>
                          </div>
                        </td>

                        {/* Primary Merchant */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 font-medium text-slate-700">
                            <Store className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{p.primaryShopName}</span>
                          </div>
                          <div className="text-[10px] text-slate-400 pl-5">
                            {p.primaryCity} &bull; Stock: {p.primaryStockQty}
                            {p.secondaryOffers.length > 0 && (
                              <span className="text-brandNavy font-semibold ml-1">
                                (+{p.secondaryOffers.length} more)
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Base Payout */}
                        <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">
                          {formatLkr(p.primaryShopBasePriceLkr)}
                        </td>

                        {/* Website Sale Price */}
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-brandNavy text-sm">
                            {formatLkr(p.salePriceLkr)}
                          </div>
                          {p.discountType !== 'NONE' && (
                            <span className="inline-block text-[9px] font-bold text-racingRed">
                              Discount Applied
                            </span>
                          )}
                        </td>

                        {/* MSRP Strike-through */}
                        <td className="py-3.5 px-4 font-mono text-slate-400">
                          {p.regularPriceLkr && p.regularPriceLkr > p.salePriceLkr ? (
                            <span className="line-through">{formatLkr(p.regularPriceLkr)}</span>
                          ) : (
                            <span className="text-[10px] text-slate-300">N/A</span>
                          )}
                        </td>

                        {/* Gross Margin */}
                        <td className="py-3.5 px-4">
                          {isLoss ? (
                            <div>
                              <div className="font-mono font-black text-racingRed text-xs flex items-center gap-1">
                                <TrendingDown className="w-3.5 h-3.5 text-racingRed" />
                                <span>{formatLkr(grossMargin)}</span>
                              </div>
                              <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-black bg-racingRed text-white mt-0.5">
                                CRITICAL LOSS ({marginPct.toFixed(1)}%)
                              </span>
                            </div>
                          ) : isLow ? (
                            <div>
                              <div className="font-mono font-bold text-amber-700 text-xs">
                                +{formatLkr(grossMargin)}
                              </div>
                              <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 mt-0.5">
                                LOW ({marginPct.toFixed(1)}%)
                              </span>
                            </div>
                          ) : (
                            <div>
                              <div className="font-mono font-bold text-emerald-700 text-xs flex items-center gap-1">
                                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                                <span>+{formatLkr(grossMargin)}</span>
                              </div>
                              <span className="text-[10px] font-semibold text-emerald-600">
                                {marginPct.toFixed(1)}% Margin
                              </span>
                            </div>
                          )}
                        </td>

                        {/* Promotional Discount Badge */}
                        <td className="py-3.5 px-4">
                          {p.discountType !== 'NONE' && p.discountBadge ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-racingRed">
                              <Tag className="w-3 h-3" />
                              <span>{p.discountBadge}</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-300 font-medium">Standard</span>
                          )}
                        </td>

                        {/* Action Column */}
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => openPricingModal(p)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-brandNavy hover:text-white text-slate-700 font-heading font-bold text-xs transition-colors"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>Edit Retail</span>
                          </button>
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
                    {Math.min((currentPage - 1) * pageSize + 1, filteredProducts.length)}-
                    {Math.min(currentPage * pageSize, filteredProducts.length)}
                  </strong>{' '}
                  of <strong className="text-slate-700">{filteredProducts.length}</strong> listings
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

      {/* TAB 2: RACING RED MARGIN WATCHDOG & REVIEW QUEUE */}
      {activeTab === 'watchdog' && (
        <div className="space-y-6">
          {/* Watchdog KPI Telemetry Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl border-2 border-racingRed bg-white shadow-alert">
              <div className="flex items-center justify-between text-racingRed mb-1">
                <span className="text-xs font-heading font-bold uppercase tracking-wider">
                  Critical Loss Breaches
                </span>
                <Flame className="w-4 h-4 text-racingRed" />
              </div>
              <div className="text-3xl font-heading font-black text-racingRed">
                {summary.criticalLossCount}
              </div>
              <p className="text-[11px] text-red-600 mt-1">Selling below partner shop cost</p>
            </div>

            <div className="p-4 rounded-2xl border border-amber-300 bg-amber-50/50 shadow-card">
              <div className="flex items-center justify-between text-amber-700 mb-1">
                <span className="text-xs font-heading font-bold uppercase tracking-wider">
                  Low Margin Warnings
                </span>
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-3xl font-heading font-black text-amber-800">
                {summary.warningCount}
              </div>
              <p className="text-[11px] text-amber-700 mt-1">Eroded margin &lt;8% safety floor</p>
            </div>

            <div className="p-4 rounded-2xl border border-slateBorder bg-white shadow-card">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-xs font-heading font-bold uppercase tracking-wider text-slate-600">
                  Unacknowledged Alerts
                </span>
                <BellRing className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-3xl font-heading font-black text-brandNavy">
                {summary.unacknowledgedCount}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Require immediate curator action</p>
            </div>

            <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 shadow-card">
              <div className="flex items-center justify-between text-emerald-700 mb-1">
                <span className="text-xs font-heading font-bold uppercase tracking-wider">
                  Healthy Catalog Listings
                </span>
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-3xl font-heading font-black text-emerald-800">
                {summary.healthyProductsCount}
              </div>
              <p className="text-[11px] text-emerald-700 mt-1">Maintaining safe &gt;15% gross profit</p>
            </div>
          </div>

          {/* Filter Chips */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 p-1 bg-slateCanvas rounded-xl border border-slateBorder text-xs">
              <button
                type="button"
                onClick={() => setWatchdogFilter('UNACKNOWLEDGED')}
                className={`px-3 py-1.5 rounded-lg font-heading font-bold transition-all ${
                  watchdogFilter === 'UNACKNOWLEDGED'
                    ? 'bg-racingRed text-white shadow-sm'
                    : 'text-slate-600 hover:text-brandNavy'
                }`}
              >
                Needs Action ({summary.unacknowledgedCount})
              </button>
              <button
                type="button"
                onClick={() => setWatchdogFilter('CRITICAL')}
                className={`px-3 py-1.5 rounded-lg font-heading font-bold transition-all ${
                  watchdogFilter === 'CRITICAL'
                    ? 'bg-brandNavy text-white shadow-sm'
                    : 'text-slate-600 hover:text-brandNavy'
                }`}
              >
                Critical Loss ({summary.criticalLossCount})
              </button>
              <button
                type="button"
                onClick={() => setWatchdogFilter('WARNING')}
                className={`px-3 py-1.5 rounded-lg font-heading font-bold transition-all ${
                  watchdogFilter === 'WARNING'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-brandNavy'
                }`}
              >
                Warning (&lt;8%) ({summary.warningCount})
              </button>
              <button
                type="button"
                onClick={() => setWatchdogFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg font-heading font-bold transition-all ${
                  watchdogFilter === 'ALL'
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-brandNavy'
                }`}
              >
                All History ({alerts.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowSimulator(true)}
              className="text-xs font-heading font-bold text-racingRed hover:underline flex items-center gap-1"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Simulate Supplier Restock Price Hike</span>
            </button>
          </div>

          {/* Watchdog Alert Cards */}
          <div className="space-y-4">
            {filteredAlerts.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-slateBorder text-slate-400">
                <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto mb-2 opacity-80" />
                <h3 className="font-heading font-bold text-slate-700 text-base">
                  No Active Margin Breaches
                </h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  All active retail prices exceed partner shop base costs by at least 8%. The platform is operating at healthy margins.
                </p>
              </div>
            ) : (
              filteredAlerts.map((alert) => {
                const isLoss = alert.status === 'CRITICAL_LOSS';
                const targetBumpPrice = Math.ceil((alert.shopBasePriceLkr / (1 - 0.18)) / 50) * 50;

                return (
                  <div
                    key={alert.id}
                    className={`p-5 rounded-2xl border transition-all ${
                      isLoss
                        ? 'border-2 border-racingRed bg-red-50/30 shadow-card'
                        : 'border border-amber-300 bg-amber-50/20 shadow-card'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      {/* Left: Product & Breach Reason */}
                      <div className="space-y-1.5 max-w-2xl">
                        <div className="flex items-center gap-2 flex-wrap">
                          {isLoss ? (
                            <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-racingRed text-white flex items-center gap-1 shadow-sm">
                              <AlertOctagon className="w-3 h-3" />
                              <span>CRITICAL: NEGATIVE MARGIN LOSS</span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-amber-200 text-amber-900 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              <span>WARNING: LOW MARGIN &lt;8%</span>
                            </span>
                          )}

                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 text-slate-600">
                            Trigger: {alert.triggeredBy.replace(/_/g, ' ')}
                          </span>

                          {alert.isAcknowledged && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              Resolved / Acknowledged
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-heading font-bold text-brandNavy">
                          {alert.productName}
                        </h3>

                        <div className="text-xs text-slate-500 font-mono flex items-center gap-3">
                          <span>SKU: {alert.sku}</span>
                          <span>&bull;</span>
                          <span className="flex items-center gap-1 text-slate-700">
                            <Store className="w-3.5 h-3.5" />
                            <span>{alert.shopName}</span>
                          </span>
                        </div>

                        {alert.notes && (
                          <p className="text-xs text-slate-600 pt-1 font-medium bg-white/60 p-2.5 rounded-lg border border-slate-200/60">
                            {alert.notes}
                          </p>
                        )}
                      </div>

                      {/* Middle: Live Financials */}
                      <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-white border border-slateBorder text-center shrink-0">
                        <div>
                          <div className="text-[10px] font-heading font-bold uppercase text-slate-400">
                            Partner Cost
                          </div>
                          <div className="font-mono font-bold text-xs sm:text-sm text-slate-800 mt-0.5">
                            {formatLkr(alert.shopBasePriceLkr)}
                          </div>
                        </div>

                        <div>
                          <div className="text-[10px] font-heading font-bold uppercase text-slate-400">
                            Website Retail
                          </div>
                          <div className="font-mono font-bold text-xs sm:text-sm text-brandNavy mt-0.5">
                            {formatLkr(alert.websiteSalePriceLkr)}
                          </div>
                        </div>

                        <div>
                          <div className="text-[10px] font-heading font-bold uppercase text-slate-400">
                            Net Gross Margin
                          </div>
                          <div
                            className={`font-mono font-black text-xs sm:text-sm mt-0.5 ${
                              isLoss ? 'text-racingRed' : 'text-amber-700'
                            }`}
                          >
                            {alert.grossMarginLkr < 0 ? '-' : '+'}
                            {formatLkr(Math.abs(alert.grossMarginLkr))} ({alert.marginPercent.toFixed(1)}%)
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Quick Resolution Action Row */}
                    {!alert.isAcknowledged && (
                      <div className="mt-4 pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs font-heading font-bold text-slate-600 flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5 text-brandNavy" />
                          <span>1-Click Corrective Actions:</span>
                        </span>

                        <div className="flex flex-wrap items-center gap-2">
                          {/* Action 1: Auto-bump to 18% Target Margin */}
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              handleResolveAlert(alert.id, 'AUTO_ADJUST_PRICE', {
                                targetMarginPercent: 18,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-bold text-xs transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                          >
                            <TrendingUp className="w-3.5 h-3.5 text-emerald-200" />
                            <span>Auto-Bump to 18% ({formatLkr(targetBumpPrice)})</span>
                          </button>

                          {/* Action 2: Switch to Alternate Lower-Cost Partner Shop */}
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleResolveAlert(alert.id, 'SWITCH_SHOP')}
                            className="px-3 py-1.5 rounded-lg bg-brandNavy hover:bg-brandNavyDark text-white font-heading font-bold text-xs transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                          >
                            <Store className="w-3.5 h-3.5 text-blue-200" />
                            <span>Switch Alternate Shop</span>
                          </button>

                          {/* Action 3: Instant Safety Unpublish */}
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleResolveAlert(alert.id, 'UNPUBLISH')}
                            className="px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-racingRed font-heading font-bold text-xs transition-colors border border-red-300 disabled:opacity-50 flex items-center gap-1"
                          >
                            <span>Safety Unpublish</span>
                          </button>

                          {/* Action 4: Acknowledge */}
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              handleResolveAlert(alert.id, 'ACKNOWLEDGE', {
                                notes: 'Audited and approved temporary promotional margin.',
                              })
                            }
                            className="px-3 py-1.5 rounded-lg border border-slateBorder text-slate-600 hover:bg-slate-100 font-heading font-bold text-xs transition-colors disabled:opacity-50"
                          >
                            Acknowledge
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* MODAL 1: PRICING & DISCOUNT EDITOR */}
      {editingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingProduct(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slateBorder shadow-modal w-full max-w-2xl overflow-hidden animate-scaleUp"
          >
            {/* Modal Header */}
            <div className="px-6 py-4 bg-brandNavy text-white flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-base">
                  Retail Pricing &amp; Discount Campaign
                </h3>
                <p className="text-xs text-blue-200">
                  {editingProduct.name} &bull; SKU: {editingProduct.sku}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSavePricing} className="p-6 space-y-5">
              {/* Gross Margin Telemetry Box */}
              <div
                className={`p-4 rounded-xl border flex items-center justify-between ${
                  modalIsLoss
                    ? 'bg-red-50 border-racingRed text-red-900'
                    : modalIsLow
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                }`}
              >
                <div>
                  <div className="text-[10px] font-heading font-bold uppercase tracking-wider">
                    Gross Margin vs Base Cost ({formatLkr(modalBasePrice)})
                  </div>
                  <div className="font-heading font-black text-xl flex items-center gap-1.5 mt-0.5">
                    {modalIsLoss ? (
                      <>
                        <TrendingDown className="w-5 h-5 text-racingRed" />
                        <span className="text-racingRed">
                          {formatLkr(modalGrossMargin)} ({modalMarginPct.toFixed(1)}%)
                        </span>
                      </>
                    ) : (
                      <>
                        <TrendingUp className="w-5 h-5 text-emerald-600" />
                        <span className="text-emerald-800">
                          +{formatLkr(modalGrossMargin)} ({modalMarginPct.toFixed(1)}%)
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  {modalIsLoss ? (
                    <span className="px-2.5 py-1 rounded text-xs font-black bg-racingRed text-white">
                      RACING RED: SELLING AT LOSS
                    </span>
                  ) : modalIsLow ? (
                    <span className="px-2.5 py-1 rounded text-xs font-bold bg-amber-200 text-amber-900">
                      WARNING: LOW MARGIN (&lt;8%)
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded text-xs font-bold bg-emerald-200 text-emerald-900">
                      HEALTHY MARGIN (&ge;15%)
                    </span>
                  )}
                </div>
              </div>

              {/* Price Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Website Selling Price (LKR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={100}
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs font-mono font-bold text-brandNavy focus:ring-2 focus:ring-brandNavy"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Final amount charged to customer on cart checkout</p>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Regular Strike-Through MSRP (LKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={regularPrice}
                    onChange={(e) => setRegularPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs font-mono text-slate700 focus:ring-2 focus:ring-brandNavy"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Displayed with line-through on storefront</p>
                </div>
              </div>

              {/* Discount Controls */}
              <div className="space-y-3 pt-3 border-t border-slateBorder">
                <h4 className="font-heading font-bold text-sm text-brandNavy uppercase tracking-wider">
                  Promotional Campaign Discounts
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Discount Calculation
                    </label>
                    <select
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                      className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs bg-white text-slateText focus:ring-2 focus:ring-brandNavy"
                    >
                      <option value="NONE">No Discount (Standard)</option>
                      <option value="PERCENTAGE">Percentage (%) Off</option>
                      <option value="FIXED_LKR">Fixed Flat Amount (LKR)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Discount Value
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={discountType === 'NONE'}
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      placeholder={discountType === 'PERCENTAGE' ? 'e.g. 15' : 'e.g. 500'}
                      className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs font-mono text-slateText focus:ring-2 focus:ring-brandNavy disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Campaign Tag / Badge
                    </label>
                    <input
                      type="text"
                      disabled={discountType === 'NONE'}
                      value={discountBadge}
                      onChange={(e) => setDiscountBadge(e.target.value)}
                      placeholder="e.g. 15% OFF"
                      className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs text-slateText focus:ring-2 focus:ring-brandNavy disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                </div>

                {/* Preset Badge Chips */}
                {discountType !== 'NONE' && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {PRESET_BADGES.map((badge) => (
                      <button
                        key={badge}
                        type="button"
                        onClick={() => setDiscountBadge(badge)}
                        className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300"
                      >
                        +{badge}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Multi-Merchant Alternate Offers */}
              {editingProduct.secondaryOffers.length > 0 && (
                <div className="space-y-3 pt-3 border-t border-slateBorder">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-heading font-bold text-sm text-brandNavy uppercase tracking-wider">
                        Multi-Merchant Shop Offers
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Switch the primary fulfilling merchant to optimize base cost and protect margins
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {editingProduct.secondaryOffers.map((offer) => {
                      const potentialMargin = modalSaleNum - offer.shopBasePriceLkr;
                      const potentialMarginPct = (potentialMargin / modalSaleNum) * 100;

                      return (
                        <div
                          key={offer.shopId}
                          className="p-3 rounded-xl border border-slateBorder bg-slateCanvas hover:border-brandNavy transition-all flex items-center justify-between"
                        >
                          <div>
                            <div className="font-heading font-bold text-xs text-brandNavy">
                              {offer.shopName} ({offer.city})
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Base Cost: <strong className="font-mono text-slate-800">{formatLkr(offer.shopBasePriceLkr)}</strong> &bull; {offer.stockQty} in stock
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <div className="font-mono font-bold text-xs text-emerald-700">
                                +{formatLkr(potentialMargin)}
                              </div>
                              <span className="text-[10px] font-bold text-emerald-700">
                                {potentialMarginPct.toFixed(1)}% Margin
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleSwitchPrimaryMerchant(editingProduct.id, offer.shopId)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-bold text-xs transition-colors"
                            >
                              Make Primary
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Modal Footer */}
              <div className="pt-4 border-t border-slateBorder flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 rounded-lg border border-slateBorder text-xs font-heading font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-brandNavy hover:bg-brandNavyDark text-white text-xs font-heading font-bold transition-all shadow-md disabled:opacity-50 flex items-center gap-2"
                >
                  {saving ? (
                    <span>Updating Prices...</span>
                  ) : (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Apply Pricing</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: RESTOCK PRICE HIKE SIMULATOR */}
      {showSimulator && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowSimulator(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slateBorder shadow-modal w-full max-w-lg overflow-hidden animate-scaleUp"
          >
            <div className="px-6 py-4 bg-racingRed text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-300" />
                <div>
                  <h3 className="font-heading font-bold text-base">
                    Simulate Restock Price Hike
                  </h3>
                  <p className="text-[11px] text-red-100">
                    Test the Racing Red margin protection engine in real time
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSimulator(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSimulatePriceHike} className="p-6 space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Target Catalog Product
                </label>
                <select
                  value={simProductId}
                  onChange={(e) => setSimProductId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs text-brandNavy font-semibold bg-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Retail: {formatLkr(p.salePriceLkr)} | Primary: {p.primaryShopName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  New Arriving Partner Base Price (LKR)
                </label>
                <input
                  type="number"
                  required
                  min={100}
                  value={simNewBasePrice}
                  onChange={(e) => setSimNewBasePrice(e.target.value)}
                  placeholder="e.g. 26000"
                  className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs font-mono font-bold text-racingRed focus:ring-2 focus:ring-racingRed"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Simulates a supplier restock batch invoice increase arriving at the partner shop POS.
                </p>
              </div>

              <div className="pt-3 border-t border-slateBorder flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowSimulator(false)}
                  className="px-4 py-2 rounded-lg border border-slateBorder text-xs font-heading font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={simulating}
                  className="px-5 py-2 rounded-lg bg-racingRed hover:bg-racingRedHover text-white text-xs font-heading font-bold transition-all shadow-md flex items-center gap-1.5"
                >
                  {simulating ? (
                    <span>Simulating...</span>
                  ) : (
                    <>
                      <Flame className="w-4 h-4 text-yellow-300" />
                      <span>Trigger Watchdog Alert</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
