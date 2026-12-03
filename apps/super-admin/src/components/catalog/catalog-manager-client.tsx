'use client';

import * as React from 'react';
import Image from 'next/image';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Check,
  CheckCircle2,
  ChevronDown,
  Edit,
  Eye,
  EyeOff,
  FileCheck2,
  Filter,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Store,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatLkr,
  partSpecificationFields,
  normalizePartNumber,
  type FitmentRule,
  type PartDetails,
  type MasterCatalogProduct,
  type PartCategoryName,
  type PartCondition,
} from '@sparesell/shared';
import type { RawStockFeedItem } from '@/server/services/catalog-store';

const CATEGORIES: PartCategoryName[] = [
  'Engine Parts',
  'Brake Parts',
  'Filters',
  'Battery',
  'Suspension',
  'Lighting',
  'Tyres & Rims',
  'Accessories',
];



interface CatalogManagerClientProps {
  initialProducts: MasterCatalogProduct[];
  initialRawFeed: RawStockFeedItem[];
}

export function CatalogManagerClient({
  initialProducts,
  initialRawFeed,
}: CatalogManagerClientProps) {
  const [products, setProducts] = React.useState<MasterCatalogProduct[]>(initialProducts);
  const [rawFeed, setRawFeed] = React.useState<RawStockFeedItem[]>(initialRawFeed);
  const [activeTab, setActiveTab] = React.useState<'catalog' | 'ingestion'>('catalog');

  // Search & Filter state
  const [search, setSearch] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState<string>('ALL');
  const [publishedFilter, setPublishedFilter] = React.useState<string>('ALL');

  // Modal State
  const [feedItemId, setFeedItemId] = React.useState<string | null>(null);
  const [editingProduct, setEditingProduct] = React.useState<MasterCatalogProduct | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form State for Create / Edit
  const [formData, setFormData] = React.useState<{
    name: string;
    brand: string;
    sku: string;
    mpn: string;
    category: PartCategoryName;
    condition: PartCondition;
    shortDescription: string;
    salePriceLkr: string;
    regularPriceLkr: string;
    imageWebp: string;
    fitmentNote: string;
    compatibleVehicles: string[];
    fitmentRules: FitmentRule[];
    partDetails?: PartDetails;
    oeReferenceText?: string;
    specifications: Array<{ label: string; value: string }>;
    isPublished: boolean;
  }>({
    name: '',
    brand: '',
    sku: '',
    mpn: '',
    category: 'Filters',
    condition: 'NEW_OEM',
    shortDescription: '',
    salePriceLkr: '',
    regularPriceLkr: '',
    imageWebp: '/images/products/oil-filter-90915.webp',
    fitmentNote: '',
    compatibleVehicles: [],
    fitmentRules: [],
    specifications: [
      { label: 'Origin', value: 'Japan' },
      { label: 'Warranty', value: '12 Months' },
    ],
    isPublished: false,
  });

  // Filtered master catalog
  const filteredProducts = React.useMemo(() => {
    return products.filter((p) => {
      if (selectedCategory !== 'ALL' && p.category !== selectedCategory) return false;
      if (publishedFilter === 'PUBLISHED' && !p.isPublished) return false;
      if (publishedFilter === 'DRAFT' && p.isPublished) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.mpn.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.primaryShopName.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, publishedFilter, search]);

  // Pagination state
  const [currentPage, setCurrentPage] = React.useState(1);
  const pageSize = 10;
  const totalPages = Math.ceil(filteredProducts.length / pageSize) || 1;

  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedCategory, publishedFilter]);

  const paginatedProducts = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  // Modal Escape key listener
  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isNewModalOpen) {
        setIsNewModalOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isNewModalOpen]);

  function openCreateModal() {
    setFormData({
      name: '',
      brand: 'Denso',
      sku: `SKU-${Date.now().toString().slice(-4)}`,
      mpn: '',
      category: 'Filters',
      condition: 'NEW_OEM',
      shortDescription: '',
      salePriceLkr: '2500',
      regularPriceLkr: '2800',
      imageWebp: '/images/products/oil-filter-90915.webp',
      fitmentNote: 'Direct OEM replacement part.',
      compatibleVehicles: [],
      fitmentRules: [],
      specifications: [
        { label: 'Manufacturer', value: 'Denso Japan' },
        { label: 'Grade', value: 'OEM Specification' },
      ],
      isPublished: false,
    });
    setFeedItemId(null);
    setEditingProduct(null);
    setIsNewModalOpen(true);
  }

  function openEditModal(prod: MasterCatalogProduct) {
    setFeedItemId(null);
    setEditingProduct(prod);
    setFormData({
      name: prod.name,
      brand: prod.brand,
      sku: prod.sku,
      mpn: prod.mpn,
      category: prod.category,
      condition: prod.condition,
      shortDescription: prod.shortDescription,
      salePriceLkr: String(prod.salePriceLkr),
      regularPriceLkr: String(prod.regularPriceLkr ?? prod.salePriceLkr),
      imageWebp: prod.imageWebp,
      fitmentNote: prod.fitmentNote,
      compatibleVehicles: [...prod.compatibleVehicles],
      fitmentRules: prod.fitmentRules ?? [],
      partDetails: prod.partDetails,
      specifications: prod.specifications.length > 0 ? [...prod.specifications] : [{ label: 'Origin', value: 'Japan' }],
      isPublished: prod.isPublished,
    });
    setIsNewModalOpen(true);
  }

  function curateFromFeed(item: RawStockFeedItem) {
    setFormData({
      name: item.rawPartName,
      brand: item.rawBrand,
      sku: `SKU-${item.suggestedOemOrMpn ?? Date.now().toString().slice(-4)}`,
      mpn: item.suggestedOemOrMpn ?? '',
      category: item.category,
      condition: 'NEW_OEM',
      shortDescription: `Curated ${item.rawPartName} supplied by ${item.shopName}.`,
      salePriceLkr: String(Math.round(item.shopBasePriceLkr * 1.25)),
      regularPriceLkr: String(Math.round(item.shopBasePriceLkr * 1.35)),
      imageWebp: '/images/products/oil-filter-90915.webp',
      fitmentNote: '',
      compatibleVehicles: [],
      fitmentRules: [],
      specifications: [{ label: 'Supplier', value: item.shopName }],
      isPublished: false,
    });
    setFeedItemId(item.id);
    setEditingProduct(null);
    setIsNewModalOpen(true);
  }

  async function linkExistingFeedItem(item: RawStockFeedItem, product: MasterCatalogProduct) {
    try {
      const response = await fetch('/api/v1/catalog/curation-feed', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'LINK', feedItemId: item.id, productId: product.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Link failed');
      setRawFeed((previous) => previous.filter((entry) => entry.id !== item.id));
      const refreshed = await fetch('/api/v1/catalog');
      if (refreshed.ok) setProducts((await refreshed.json()).products);
      setFeedback({ type: 'success', message: 'Shop stock linked to the existing part.' });
    } catch (error) {
      setFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Link failed' });
    }
  }

  function reviewFeedItem(item: RawStockFeedItem) {
    const number = normalizePartNumber(item.suggestedOemOrMpn ?? '');
    const match = number && products.find((product) => normalizePartNumber(product.mpn) === number &&
      product.brand.trim().toLowerCase() === item.rawBrand.trim().toLowerCase());
    if (!match) {
      curateFromFeed(item);
      return;
    }
    if (window.confirm(`Link this shop's stock to ${match.brand} ${match.mpn}?`)) void linkExistingFeedItem(item, match);
  }

  async function handleDismissFeedItem(itemId: string) {
    try {
      const res = await fetch('/api/v1/catalog/curation-feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedItemId: itemId, action: 'DISMISS' }),
      });
      if (res.ok) {
        setRawFeed((prev) => prev.filter((item) => item.id !== itemId));
        setFeedback({ type: 'success', message: 'Item dismissed from curation feed.' });
      } else {
        const data = await res.json();
        setFeedback({ type: 'error', message: data.error || 'Failed to dismiss item.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error dismissing item.' });
    }
  }

  async function handleTogglePublish(product: MasterCatalogProduct) {
    try {
      const res = await fetch(`/api/v1/catalog/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'TOGGLE_PUBLISH' }),
      });
      const data = await res.json();
      if (res.ok) {
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? { ...p, isPublished: data.isPublished } : p))
        );
        setFeedback({
          type: 'success',
          message: `${product.name} is now ${data.isPublished ? 'PUBLISHED' : 'UNPUBLISHED (DRAFT)'}.`,
        });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to toggle publish status' });
    }
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const salePrice = parseInt(formData.salePriceLkr, 10);
    const regularPrice = formData.regularPriceLkr ? parseInt(formData.regularPriceLkr, 10) : salePrice;

    if (isNaN(salePrice) || salePrice <= 0) {
      setFeedback({ type: 'error', message: 'Website sale price must be a positive integer in LKR.' });
      setSaving(false);
      return;
    }

    if (regularPrice < salePrice) {
      setFeedback({ type: 'error', message: 'Regular MSRP price cannot be lower than the website sale price.' });
      setSaving(false);
      return;
    }

    const payload = {
      name: formData.name.trim(),
      ...(feedItemId ? { feedItemId } : {}),
      brand: formData.brand.trim(),
      sku: formData.sku.trim(),
      mpn: formData.mpn.trim() || formData.sku.trim(),
      category: formData.category,
      condition: formData.condition,
      shortDescription: formData.shortDescription.trim(),
      salePriceLkr: salePrice,
      regularPriceLkr: regularPrice,
      imageWebp: formData.imageWebp,
      fitmentNote: formData.fitmentNote.trim(),
      compatibleVehicles: formData.compatibleVehicles,
      fitmentRules: formData.fitmentRules,
      partDetails: formData.partDetails && {
        ...formData.partDetails,
        oeReferences: formData.oeReferenceText === undefined ? formData.partDetails.oeReferences :
          formData.oeReferenceText.split(',').map((value) => value.trim()).filter(Boolean),
      },
      specifications: formData.specifications.filter((s) => s.label.trim() && s.value.trim()),
      isPublished: formData.isPublished,
    };

    try {
      if (editingProduct) {
        const res = await fetch(`/api/v1/catalog/${editingProduct.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'Save failed');
        setProducts((prev) =>
          prev.map((p) => (p.id === editingProduct.id ? data.product : p))
        );
        setFeedback({ type: 'success', message: `Updated ${data.product.name} successfully.` });
      } else {
        const res = await fetch('/api/v1/catalog', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'Create failed');
        setProducts((prev) => [data.product, ...prev]);
        if (feedItemId) setRawFeed((previous) => previous.filter((item) => item.id !== feedItemId));
        setFeedback({ type: 'success', message: `Created ${data.product.name} successfully.` });
      }
      setIsNewModalOpen(false);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message ?? 'Operation failed' });
    } finally {
      setSaving(false);
    }
  }



  function addSpecificationRow() {
    setFormData((prev) => ({
      ...prev,
      specifications: [...prev.specifications, { label: '', value: '' }],
    }));
  }

  function updateSpecification(index: number, key: 'label' | 'value', text: string) {
    setFormData((prev) => {
      const specs = [...prev.specifications];
      if (specs[index]) {
        specs[index][key] = text;
      }
      return { ...prev, specifications: specs };
    });
  }

  function removeSpecification(index: number) {
    setFormData((prev) => ({
      ...prev,
      specifications: prev.specifications.filter((_, idx) => idx !== index),
    }));
  }

  return (
    <div className="space-y-6">
      {/* Top Banner Alert Feedback */}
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

      {/* Header and Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slateBorder">
        <div>
          <h1 className="text-2xl font-heading font-extrabold text-brandNavy tracking-tight">
            Master Catalog & Feed Curation
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Standardized OEM spare parts catalog, raw vendor feeds, and storefront visibility
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Tab Selector */}
          <div className="flex items-center p-1 bg-slateCanvas rounded-xl border border-slateBorder">
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`px-3 py-1.5 rounded-lg text-xs font-heading font-bold transition-all ${
                activeTab === 'catalog'
                  ? 'bg-brandNavy text-white shadow-sm'
                  : 'text-slate-600 hover:text-brandNavy'
              }`}
            >
              Master Catalog ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ingestion')}
              className={`px-3 py-1.5 rounded-lg text-xs font-heading font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'ingestion'
                  ? 'bg-brandNavy text-white shadow-sm'
                  : 'text-slate-600 hover:text-brandNavy'
              }`}
            >
              <span>Shop Feed Queue</span>
              {rawFeed.length > 0 && (
                <span className="bg-racingRed text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                  {rawFeed.length}
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-brandNavy text-white text-xs font-heading font-bold hover:bg-brandNavyDark transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Master Listing</span>
          </button>
        </div>
      </div>

      {activeTab === 'catalog' ? (
        /* TAB 1: MASTER CATALOG WORKSPACE */
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-xl border border-slateBorder shadow-card flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by part name, SKU, OEM MPN, brand, or vendor shop..."
                className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slateBorder text-xs text-slateText focus:outline-none focus:ring-2 focus:ring-brandNavy"
              />
            </div>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="py-2 px-3 rounded-lg border border-slateBorder text-xs text-slateText bg-white focus:outline-none focus:ring-2 focus:ring-brandNavy"
            >
              <option value="ALL">All Categories ({products.length})</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Published Status Filter */}
            <select
              value={publishedFilter}
              onChange={(e) => setPublishedFilter(e.target.value)}
              className="py-2 px-3 rounded-lg border border-slateBorder text-xs text-slateText bg-white focus:outline-none focus:ring-2 focus:ring-brandNavy"
            >
              <option value="ALL">All Statuses</option>
              <option value="PUBLISHED">Published (Live on Website)</option>
              <option value="DRAFT">Draft / Unpublished</option>
            </select>
          </div>

          {/* Master Catalog Products Table */}
          <div className="bg-white rounded-xl border border-slateBorder shadow-card overflow-hidden">
            <div className="overflow-x-auto min-w-full">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slateCanvas border-b border-slateBorder text-[10px] font-heading font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-4">Item Details</th>
                    <th className="py-3 px-4">Category & Brand</th>
                    <th className="py-3 px-4">Primary Vendor</th>
                    <th className="py-3 px-4">Website Sale Price</th>
                    <th className="py-3 px-4">Gross Margin</th>
                    <th className="py-3 px-4">Publish State</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <Layers className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
                        <p className="font-semibold text-slate-600">No master products match your filter</p>
                      </td>
                    </tr>
                  ) : (
                    paginatedProducts.map((p) => {
                      const grossMargin = p.salePriceLkr - p.primaryShopBasePriceLkr;
                      const marginPct = (grossMargin / p.salePriceLkr) * 100;
                      const isLoss = grossMargin < 0;
                      const isLow = marginPct < 8;

                      return (
                        <tr
                          key={p.id}
                          className="hover:bg-slate-50/80 transition-colors group"
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 relative">
                                <Image
                                  src={p.imageWebp}
                                  alt={p.name}
                                  fill
                                  sizes="44px"
                                  className="object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="font-heading font-bold text-xs text-brandNavy truncate">
                                  {p.name}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                                  <span>SKU: {p.sku}</span>
                                  <span>&bull;</span>
                                  <span>OEM: {p.mpn}</span>
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-slate-700">{p.category}</span>
                            <div className="text-[10px] text-slate-400">{p.brand} &bull; {p.condition.replace('NEW_', '')}</div>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-brandNavy">{p.primaryShopName}</span>
                            <div className="text-[10px] text-slate-400">
                              Base: {formatLkr(p.primaryShopBasePriceLkr)} &bull; {p.primaryStockQty} in stock
                            </div>
                            {p.secondaryOffers.length > 0 && (
                              <span className="text-[9px] font-bold text-sky-600">
                                +{p.secondaryOffers.length} alternate shop offers
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-mono font-bold text-brandNavy">
                              {formatLkr(p.salePriceLkr)}
                            </div>
                            {p.regularPriceLkr && p.regularPriceLkr > p.salePriceLkr && (
                              <div className="text-[10px] text-slate-400 line-through font-mono">
                                {formatLkr(p.regularPriceLkr)}
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <div
                              className={`font-mono font-bold ${
                                isLoss
                                  ? 'text-racingRed'
                                  : isLow
                                  ? 'text-amber-600'
                                  : 'text-emerald-600'
                              }`}
                            >
                              {isLoss ? '-' : '+'}{formatLkr(Math.abs(grossMargin))}
                            </div>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                isLoss
                                  ? 'bg-racingRedLight text-racingRed'
                                  : isLow
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {marginPct.toFixed(1)}% Margin
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => handleTogglePublish(p)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-heading font-bold border transition-colors ${
                                p.isPublished
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200'
                              }`}
                            >
                              {p.isPublished ? (
                                <>
                                  <Eye className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>PUBLISHED</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                                  <span>DRAFT (HIDDEN)</span>
                                </>
                              )}
                            </button>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slateBorder text-slate-700 hover:text-brandNavy hover:bg-slate-50 text-xs font-heading font-semibold transition-colors"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {filteredProducts.length > pageSize && (
              <div className="p-3.5 bg-slateCanvas border-t border-slateBorder flex flex-col sm:flex-row items-center justify-between text-xs gap-3">
                <span className="text-slate-500">
                  Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, filteredProducts.length)} of {filteredProducts.length} items
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded border border-slateBorder bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
                  >
                    Previous
                  </button>
                  <span className="text-slate-600 font-semibold px-2">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 rounded border border-slateBorder bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* TAB 2: PARTNER SHOP INGESTION QUEUE */
        <div className="bg-white rounded-xl border border-slateBorder shadow-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-heading font-bold text-brandNavy">
                Raw Stock Ingestion Queue
              </h2>
              <p className="text-xs text-slate-500">
                New inventory feeds uploaded by partner shops awaiting master catalog taxonomy and curation
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-400">
              {rawFeed.length} Items Pending Review
            </span>
          </div>

          <div className="space-y-3">
            {rawFeed.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl border border-slateBorder bg-slateCanvas hover:border-brandNavy transition-all flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-heading font-bold text-sm text-brandNavy">
                      {item.rawPartName}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-800">
                      {item.category}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                    <span>Vendor: <strong className="text-slate-800">{item.shopName}</strong> ({item.shopCity})</span>
                    <span>&bull;</span>
                    <span>Brand: <strong className="text-slate-800">{item.rawBrand}</strong></span>
                    <span>&bull;</span>
                    <span>Stock: <strong className="text-slate-800">{item.stockQty} units</strong> (Rack: {item.rackLocation})</span>
                    {item.suggestedOemOrMpn && (
                      <>
                        <span>&bull;</span>
                        <span className="font-mono text-brandNavy font-semibold">
                          OEM: {item.suggestedOemOrMpn}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 font-semibold uppercase">Shop Base Payout</div>
                    <div className="font-mono font-bold text-sm text-brandNavy">
                      {formatLkr(item.shopBasePriceLkr)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDismissFeedItem(item.id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slateBorder text-slate-500 hover:text-racingRed hover:bg-red-50 text-xs font-heading font-semibold transition-colors"
                    title="Dismiss item from queue"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Dismiss</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => reviewFeedItem(item)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brandNavy text-white font-heading font-bold text-xs hover:bg-brandNavyDark transition-all shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Review or link stock</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MASTER PRODUCT CREATION / EDIT MODAL */}
      {isNewModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-10 flex items-center justify-center"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-brandNavy/70 backdrop-blur-sm transition-opacity"
            onClick={() => setIsNewModalOpen(false)}
          />

          {/* Modal Container */}
          <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slateBorder overflow-hidden z-10 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-brandNavy text-white flex items-center justify-between border-b border-slate-800">
              <div>
                <h3 id="product-modal-title" className="text-base font-heading font-bold">
                  {editingProduct ? 'Edit Master Product Listing' : 'Create Master Product Listing'}
                </h3>
                <p className="text-xs text-slate-300">
                  Standardized catalog specifications and sovereign website pricing
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveProduct} className="p-6 space-y-6 overflow-y-auto flex-1 text-xs">
              {/* Section 1: Core Details */}
              <div className="space-y-4">
                <h4 className="font-heading font-bold text-sm text-brandNavy uppercase tracking-wider pb-1 border-b border-slate-200">
                  1. Identification & Taxonomy
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Part Title (E-Commerce Display) *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Denso Oil Filter Toyota (1NZ-FE)"
                      className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs text-slateText focus:ring-2 focus:ring-brandNavy"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Brand Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.brand}
                      onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                      placeholder="e.g. Denso, Brembo, NGK, Bosch"
                      className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs text-slateText focus:ring-2 focus:ring-brandNavy"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Master SKU *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.sku}
                      onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                      placeholder="FLT-TOY-001"
                      className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs font-mono text-slateText focus:ring-2 focus:ring-brandNavy"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      OEM / MPN Part Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.mpn}
                      onChange={(e) => setFormData({ ...formData, mpn: e.target.value })}
                      placeholder="90915-10003"
                      className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs font-mono text-slateText focus:ring-2 focus:ring-brandNavy"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Part Category *
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value as PartCategoryName })}
                      className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs text-slateText bg-white focus:ring-2 focus:ring-brandNavy"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Condition *
                    </label>
                    <select
                      value={formData.condition}
                      onChange={(e) => setFormData({ ...formData, condition: e.target.value as PartCondition })}
                      className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs text-slateText bg-white focus:ring-2 focus:ring-brandNavy"
                    >
                      <option value="NEW_OEM">NEW_OEM (Original Equipment Manufacturer)</option>
                      <option value="NEW_AFTERMARKET">NEW_AFTERMARKET (Certified Replacement)</option>
                      <option value="RECONDITIONED">RECONDITIONED (Tested Refurbished)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 2: Pricing & Publishing */}
              <div className="space-y-4">
                <h4 className="font-heading font-bold text-sm text-brandNavy uppercase tracking-wider pb-1 border-b border-slate-200">
                  2. E-Commerce Website Pricing & Storefront Visibility
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Website Sale Price (LKR) *
                    </label>
                    <input
                      type="number"
                      required
                      min={100}
                      value={formData.salePriceLkr}
                      onChange={(e) => setFormData({ ...formData, salePriceLkr: e.target.value })}
                      placeholder="2200"
                      className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs font-mono font-bold text-brandNavy focus:ring-2 focus:ring-brandNavy"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Regular / MSRP Strike Price (LKR)
                    </label>
                    <input
                      type="number"
                      value={formData.regularPriceLkr}
                      onChange={(e) => setFormData({ ...formData, regularPriceLkr: e.target.value })}
                      placeholder="2500"
                      className="w-full px-3 py-2 rounded-lg border border-slateBorder text-xs font-mono text-slateText focus:ring-2 focus:ring-brandNavy"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Storefront Publish State
                    </label>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, isPublished: !formData.isPublished })}
                      className={`w-full py-2 px-3 rounded-lg border text-xs font-heading font-bold flex items-center justify-center gap-2 transition-colors ${
                        formData.isPublished
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-slate-100 text-slate-600 border-slate-300'
                      }`}
                    >
                      {formData.isPublished ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-600" />
                          <span>PUBLISHED (ACTIVE)</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-4 h-4 text-slate-400" />
                          <span>DRAFT (HIDDEN)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {editingProduct && parseInt(formData.salePriceLkr, 10) < editingProduct.primaryShopBasePriceLkr && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-racingRed flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-racingRed" />
                    <span>
                      <strong>Negative Margin Warning:</strong> Website sale price ({formatLkr(parseInt(formData.salePriceLkr, 10))}) is below supplier base payout ({formatLkr(editingProduct.primaryShopBasePriceLkr)}). This listing will cause a platform loss on every sale!
                    </span>
                  </div>
                )}
              </div>

              <fieldset className="space-y-3 rounded border p-3">
                <legend className="px-1 font-semibold">Part details</legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  <label className="text-xs">Part type
                    <select className="block w-full rounded border p-2" value={formData.partDetails?.type ?? ''}
                      onChange={(event) => {
                        const type = event.target.value as PartDetails['type'];
                        if (!type) return;
                        setFormData((previous) => ({
                          ...previous,
                          partDetails: { packQuantity: 1, oeReferences: [], ...previous.partDetails, type },
                          specifications: [...previous.specifications, ...partSpecificationFields[type]
                            .filter((label) => !previous.specifications.some((spec) => spec.label === label))
                            .map((label) => ({ label, value: '' }))],
                        }));
                      }}>
                      <option value="" disabled>Choose part type</option><option value="SPARK_PLUG">Spark plug</option>
                      <option value="BRAKE_PAD">Brake pad</option><option value="BATTERY">Battery</option><option value="OTHER">Other</option>
                    </select>
                  </label>
                  {formData.partDetails && <>
                    <label className="text-xs">Units per sale
                      <input type="number" min={1} max={1000} required className="block w-full rounded border p-2"
                        value={formData.partDetails.packQuantity}
                        onChange={(event) => setFormData({ ...formData, partDetails: { ...formData.partDetails!, packQuantity: Number(event.target.value) } })} />
                    </label>
                    <label className="text-xs">Warranty
                      <input maxLength={300} className="block w-full rounded border p-2" value={formData.partDetails.warranty ?? ''}
                        onChange={(event) => setFormData({ ...formData, partDetails: { ...formData.partDetails!, warranty: event.target.value } })} />
                    </label>
                    <label className="text-xs sm:col-span-3">OE references, separated by commas
                      <input className="block w-full rounded border p-2" value={formData.oeReferenceText ?? formData.partDetails.oeReferences.join(', ')}
                        onChange={(event) => setFormData({ ...formData, oeReferenceText: event.target.value })} />
                    </label>
                  </>}
                </div>
              </fieldset>

              <fieldset className="space-y-3 rounded border p-3">
                <legend className="px-1 font-semibold">Vehicle fitment</legend>
                <p className="text-xs text-slate-600">Add an application from a manufacturer or verified shop reference. Use the model or chassis code without a vehicle serial number.</p>
                {formData.fitmentRules.map((rule, index) => {
                  const update = (patch: Partial<FitmentRule>) => setFormData((previous) => ({
                    ...previous, fitmentRules: previous.fitmentRules.map((entry, row) => row === index ? { ...entry, ...patch } : entry),
                  }));
                  return (
                    <div key={index} className="grid gap-2 rounded border p-2 sm:grid-cols-3">
                      {([['make', 'Make'], ['model', 'Model'], ['engineCode', 'Engine code'],
                        ['chassisCode', 'Chassis code (optional)'], ['source', 'Evidence or catalog reference']] as const).map(([field, label]) => (
                        <label className="text-xs" key={field}>{label}
                          <input className="block w-full rounded border p-2" value={rule[field] ?? ''} required={field !== 'chassisCode'}
                            onChange={(event) => update({ [field]: event.target.value || (field === 'chassisCode' ? undefined : '') })} />
                        </label>
                      ))}
                      {([['fromYear', 'From year'], ['toYear', 'Through year']] as const).map(([field, label]) => (
                        <label className="text-xs" key={field}>{label}
                          <input type="number" min={1900} max={2100} required className="block w-full rounded border p-2" value={rule[field] || ''}
                            onChange={(event) => update({ [field]: Number(event.target.value) })} />
                        </label>
                      ))}
                      <label className="text-xs">Result
                        <select className="block w-full rounded border p-2" value={rule.result}
                          onChange={(event) => update({ result: event.target.value as FitmentRule['result'] })}>
                          <option value="FITS">Fits</option><option value="DOES_NOT_FIT">Does not fit</option>
                        </select>
                      </label>
                      <button type="button" className="text-left text-xs text-red-700"
                        onClick={() => setFormData((previous) => ({ ...previous, fitmentRules: previous.fitmentRules.filter((_, row) => row !== index) }))}>
                        Remove application {index + 1}
                      </button>
                    </div>
                  );
                })}
                <button type="button" className="rounded border px-3 py-2 text-xs"
                  onClick={() => setFormData((previous) => ({ ...previous, fitmentRules: [
                    ...previous.fitmentRules, { make: '', model: '', engineCode: '', fromYear: 0, toYear: 0, source: '', result: 'FITS' },
                  ] }))}>Add vehicle application</button>
                <label className="block text-xs">Customer fitment note
                  <input type="text" className="block w-full rounded border p-2" value={formData.fitmentNote}
                    onChange={(event) => setFormData({ ...formData, fitmentNote: event.target.value })} />
                </label>
              </fieldset>

              {/* Section 4: Specifications Builder */}
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-1 border-b border-slate-200">
                  <h4 className="font-heading font-bold text-sm text-brandNavy uppercase tracking-wider">
                    4. Technical Specifications Table
                  </h4>
                  <button
                    type="button"
                    onClick={addSpecificationRow}
                    className="text-xs font-heading font-bold text-brandNavy hover:text-racingRed inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Row</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {formData.specifications.map((spec, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={spec.label}
                        onChange={(e) => updateSpecification(idx, 'label', e.target.value)}
                        placeholder="Specification Name (e.g. Thread Size)"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slateBorder text-xs text-slateText focus:ring-2 focus:ring-brandNavy"
                      />
                      <input
                        type="text"
                        value={spec.value}
                        onChange={(e) => updateSpecification(idx, 'value', e.target.value)}
                        placeholder="Value (e.g. 3/4-16 UNF)"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slateBorder text-xs text-slateText focus:ring-2 focus:ring-brandNavy"
                      />
                      <button
                        type="button"
                        onClick={() => removeSpecification(idx)}
                        className="p-1.5 text-slate-300 hover:text-racingRed rounded-md"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-slateBorder flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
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
                    <span>Saving Listing...</span>
                  ) : (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>{editingProduct ? 'Save Changes' : 'Publish Product'}</span>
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
