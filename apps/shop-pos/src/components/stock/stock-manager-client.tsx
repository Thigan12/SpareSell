'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Building2,
  CalendarCheck2,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Lock,
  Plus,
  Printer,
  Search,
  Tag,
  Truck,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  formatLkr,
  type CreateStockInput,
  type PartCategoryName,
  type ShopRole,
  type ShopStockItem,
  type StockArrivalBatch,
  type StockSyncStatus,
  type SupplierRecord,
} from '@sparesell/shared';
import {
  Badge,
  Button,
  Card,
  Input,
  SectionHeading,
  Select,
} from '@sparesell/ui';

interface StockManagerClientProps {
  shopId: string;
  shopName: string;
  userRole: ShopRole;
  initialItems: ShopStockItem[];
  initialBatches?: StockArrivalBatch[];
}

const CATEGORIES: Array<'All' | PartCategoryName> = [
  'All',
  'Engine Parts',
  'Brake Parts',
  'Filters',
  'Battery',
  'Suspension',
  'Lighting',
  'Tyres & Rims',
  'Accessories',
];

const SYNC_STATUS_BADGE: Record<
  StockSyncStatus,
  { label: string; variant: 'verified' | 'warning' | 'red' | 'lightBlue' }
> = {
  SYNCED: { label: 'In Stock', variant: 'verified' },
  LOW_STOCK: { label: 'Low Stock', variant: 'warning' },
  OUT_OF_STOCK: { label: 'Out of Stock', variant: 'red' },
  INCOMING_ONLY: { label: 'Incoming Soon', variant: 'lightBlue' },
};

export function StockManagerClient({
  shopName,
  userRole,
  initialItems,
  initialBatches = [],
}: StockManagerClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isOwner = userRole === 'SHOP_OWNER';

  const defaultTab = searchParams.get('tab') === 'arrivals' ? 'arrivals' : 'inventory';
  const [activeTab, setActiveTab] = useState<'inventory' | 'arrivals' | 'suppliers' | 'labels'>(defaultTab);

  // Stock State
  const [items, setItems] = useState<ShopStockItem[]>(initialItems);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | PartCategoryName>('All');
  const [statusFilter, setStatusFilter] = useState<'ALL' | StockSyncStatus>('ALL');

  // Arrivals State
  const [batches, setBatches] = useState<StockArrivalBatch[]>(initialBatches);
  const [arrivalStatusFilter, setArrivalStatusFilter] = useState<'ALL' | 'SCHEDULED' | 'ARRIVED'>('ALL');
  const [busyBatchId, setBusyBatchId] = useState<string | null>(null);

  // Suppliers State
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [submittingSupplier, setSubmittingSupplier] = useState(false);
  const [supplierForm, setSupplierForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
  });

  // Bulk CSV Import State
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [submittingCsv, setSubmittingCsv] = useState(false);
  const [csvError, setCsvError] = useState<string | null>(null);

  // Rack Labels Print State
  const [selectedRackForLabels, setSelectedRackForLabels] = useState<string>('ALL');

  useEffect(() => {
    fetch('/api/v1/suppliers')
      .then((res) => res.json())
      .then((data) => {
        if (data.suppliers) setSuppliers(data.suppliers);
      })
      .catch(() => {});
  }, []);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Add Part Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [submittingAdd, setSubmittingAdd] = useState(false);
  const [addForm, setAddForm] = useState({
    sku: '',
    manufacturerPartNumber: '',
    barcode: '',
    name: '',
    brand: '',
    category: 'Filters' as PartCategoryName,
    rackLocation: '',
    vehicleFitmentSummary: '',
    stockQty: '10',
    lowStockThreshold: '4',
    shopBasePriceLkr: '',
    counterRetailPriceLkr: '',
    lastArrivalDate: new Date().toISOString().slice(0, 10),
  });

  // Edit Part Modal
  const [editingItem, setEditingItem] = useState<ShopStockItem | null>(null);
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    barcode: '',
    rackLocation: '',
    vehicleFitmentSummary: '',
    stockQty: '0',
    lowStockThreshold: '4',
    shopBasePriceLkr: '0',
    counterRetailPriceLkr: '0',
  });

  // Log Arrival Modal
  const [showArrivalModal, setShowArrivalModal] = useState(false);
  const [submittingArrival, setSubmittingArrival] = useState(false);
  const firstItem = items[0];
  const [arrivalForm, setArrivalForm] = useState({
    stockItemId: firstItem?.id ?? '',
    supplierName: '',
    qty: '10',
    unitBasePriceLkr: firstItem ? String(firstItem.shopBasePriceLkr) : '',
    arrivalDate: new Date().toISOString().slice(0, 10),
    status: 'SCHEDULED' as 'SCHEDULED' | 'ARRIVED',
    notes: '',
  });

  // Escape key listener for closing active modals
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (showAddModal) {
          setShowAddModal(false);
        } else if (editingItem) {
          setEditingItem(null);
        } else if (showArrivalModal) {
          setShowArrivalModal(false);
        } else if (showCsvModal) {
          setShowCsvModal(false);
        } else if (showSupplierModal) {
          setShowSupplierModal(false);
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showAddModal, editingItem, showArrivalModal, showCsvModal, showSupplierModal]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && item.syncStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.barcode.toLowerCase().includes(q) ||
        item.rackLocation.toLowerCase().includes(q) ||
        item.vehicleFitmentSummary.toLowerCase().includes(q)
      );
    });
  }, [items, search, categoryFilter, statusFilter]);

  const filteredBatches = useMemo(() => {
    if (arrivalStatusFilter === 'ALL') return batches;
    return batches.filter((b) => b.status === arrivalStatusFilter);
  }, [batches, arrivalStatusFilter]);

  function openEditModal(item: ShopStockItem) {
    setFeedback(null);
    setEditingItem(item);
    setEditForm({
      barcode: item.barcode,
      rackLocation: item.rackLocation,
      vehicleFitmentSummary: item.vehicleFitmentSummary,
      stockQty: String(item.stockQty),
      lowStockThreshold: String(item.lowStockThreshold),
      shopBasePriceLkr: String(item.shopBasePriceLkr),
      counterRetailPriceLkr: String(item.counterRetailPriceLkr),
    });
  }

  async function handleAddSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittingAdd(true);
    setFeedback(null);

    try {
      const response = await fetch('/api/v1/stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sku: addForm.sku,
          manufacturerPartNumber: addForm.manufacturerPartNumber.trim() || undefined,
          barcode: addForm.barcode,
          name: addForm.name,
          brand: addForm.brand,
          category: addForm.category,
          rackLocation: addForm.rackLocation,
          vehicleFitmentSummary: addForm.vehicleFitmentSummary,
          stockQty: Number(addForm.stockQty),
          lowStockThreshold: Number(addForm.lowStockThreshold),
          shopBasePriceLkr: Number(addForm.shopBasePriceLkr),
          counterRetailPriceLkr: Number(addForm.counterRetailPriceLkr),
          lastArrivalDate: addForm.lastArrivalDate,
          incomingQty: 0,
        }),
      });
      const payload = (await response.json()) as { item?: ShopStockItem; error?: string };
      if (!response.ok || !payload.item) {
        setFeedback({
          type: 'error',
          message: payload.error ?? 'Failed to add new part',
        });
        return;
      }

      setItems((prev) => [payload.item!, ...prev]);
      setShowAddModal(false);
      setFeedback({
        type: 'success',
        message: `Added ${payload.item.sku} to stock.`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: 'error', message: 'Network error while adding part' });
    } finally {
      setSubmittingAdd(false);
    }
  }

  async function handleEditSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingItem) return;
    setSubmittingEdit(true);
    setFeedback(null);

    try {
      const requestBody: Record<string, unknown> = {
        rackLocation: editForm.rackLocation.trim() || undefined,
        vehicleFitmentSummary: editForm.vehicleFitmentSummary.trim() || undefined,
        lowStockThreshold: Number(editForm.lowStockThreshold),
      };

      if (isOwner) {
        requestBody.counterRetailPriceLkr = Number(editForm.counterRetailPriceLkr);
        if (editForm.barcode !== editingItem.barcode) requestBody.barcode = editForm.barcode;
        if (Number(editForm.stockQty) !== editingItem.stockQty) {
          requestBody.stockQty = Number(editForm.stockQty);
          requestBody.expectedStockQty = editingItem.stockQty;
        }
        if (editForm.shopBasePriceLkr) {
          requestBody.shopBasePriceLkr = Number(editForm.shopBasePriceLkr);
        }
      }

      const response = await fetch(`/api/v1/stock/${editingItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const payload = (await response.json()) as { item?: ShopStockItem; error?: string };
      if (!response.ok || !payload.item) {
        setFeedback({
          type: 'error',
          message: payload.error ?? 'Failed to update stock',
        });
        return;
      }

      setItems((prev) =>
        prev.map((row) => (row.id === payload.item!.id ? payload.item! : row))
      );
      setEditingItem(null);
      setFeedback({
        type: 'success',
        message: `Updated ${payload.item.sku}.`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: 'error', message: 'Network error while updating stock' });
    } finally {
      setSubmittingEdit(false);
    }
  }

  async function handleCreateArrival(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittingArrival(true);
    setFeedback(null);

    try {
      const response = await fetch('/api/v1/arrivals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stockItemId: arrivalForm.stockItemId,
          supplierName: arrivalForm.supplierName,
          qty: Number(arrivalForm.qty),
          unitBasePriceLkr: Number(arrivalForm.unitBasePriceLkr),
          arrivalDate: arrivalForm.arrivalDate,
          status: arrivalForm.status,
          notes: arrivalForm.notes || undefined,
        }),
      });

      const payload = (await response.json()) as {
        batch?: StockArrivalBatch;
        error?: string;
      };
      if (!response.ok || !payload.batch) {
        setFeedback({
          type: 'error',
          message: payload.error ?? 'Failed to log arrival',
        });
        return;
      }

      setBatches((prev) => [payload.batch!, ...prev]);
      setShowArrivalModal(false);
      setFeedback({
        type: 'success',
        message:
          payload.batch.status === 'ARRIVED'
            ? `Batch ${payload.batch.batchCode} (+${payload.batch.qty} units) received into shelf stock.`
            : `Batch ${payload.batch.batchCode} scheduled for ${payload.batch.arrivalDate}.`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: 'error', message: 'Network error while recording arrival' });
    } finally {
      setSubmittingArrival(false);
    }
  }

  // CSV Import Parser & Submitter
  async function handleCsvImport(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingCsv(true);
    setCsvError(null);

    try {
      const lines = csvText.trim().split('\n').filter(Boolean);
      if (lines.length <= 1) {
        setCsvError('CSV must include header row and at least 1 data row.');
        setSubmittingCsv(false);
        return;
      }

      const rows = lines.slice(1);
      const parsedItems: CreateStockInput[] = [];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i]!;
        const cols = row.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        if (cols.length < 9) {
          setCsvError(`Row ${i + 2} has insufficient columns (expected at least 9).`);
          setSubmittingCsv(false);
          return;
        }

        const [
          sku,
          barcode,
          name,
          brand,
          category,
          rackLocation,
          vehicleFitmentSummary,
          stockQty,
          shopBasePriceLkr,
          counterRetailPriceLkr,
        ] = cols;

        if (!sku || !name || !rackLocation) {
          setCsvError(`Row ${i + 2} missing required fields (sku, name, or rackLocation).`);
          setSubmittingCsv(false);
          return;
        }

        parsedItems.push({
          sku,
          barcode: barcode || `BC-${sku}`,
          name,
          brand: brand || 'Generic',
          category: (category as PartCategoryName) || 'Filters',
          rackLocation: rackLocation.toUpperCase(),
          vehicleFitmentSummary: vehicleFitmentSummary || 'Universal Fitment',
          stockQty: Math.max(0, parseInt(stockQty || '0', 10)),
          shopBasePriceLkr: Math.max(1, parseInt(shopBasePriceLkr || '100', 10)),
          counterRetailPriceLkr: Math.max(1, parseInt(counterRetailPriceLkr || '200', 10)),
          lowStockThreshold: 4,
          incomingQty: 0,
          lastArrivalDate: new Date().toISOString().slice(0, 10),
        });
      }

      const res = await fetch('/api/v1/stock/bulk-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: parsedItems }),
      });

      const data = await res.json();
      if (!res.ok) {
        setCsvError(data.error || 'Failed to bulk import stock items');
        return;
      }

      if (data.items) {
        setItems(data.items);
      }
      setShowCsvModal(false);
      setCsvText('');
      setFeedback({
        type: 'success',
        message: `Successfully imported CSV: ${data.imported} added, ${data.updated} updated.`,
      });
      router.refresh();
    } catch {
      setCsvError('Failed to parse or submit CSV file.');
    } finally {
      setSubmittingCsv(false);
    }
  }

  function loadSampleCsv() {
    setCsvText(`sku,barcode,name,brand,category,rackLocation,vehicleFitmentSummary,stockQty,shopBasePriceLkr,counterRetailPriceLkr
DEN-K16PR-U11,042511030435,Denso Resistor Spark Plug K16PR-U11,Denso,Engine Parts,R-A1,Toyota Corolla / Vitz / Allion,24,1100,1650
BOS-DOT4-500,4047024108876,Bosch Brake Fluid DOT 4 500ml,Bosch,Brake Parts,R-B2,Universal Japanese & European,18,1750,2300
MOB-5W30-4L,5055107400192,Mobil 1 Super 3000 5W-30 Full Synth 4L,Mobil 1,Engine Parts,R-C3,Petrol Vehicles Japanese,10,13500,16800
KYB-341368,4909500582012,KYB Excel-G Rear Gas Shock Absorber,KYB,Suspension,R-S4,Nissan Sunny B15 / N16,6,14500,18500`);
  }

  async function handleAddSupplier(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingSupplier(true);
    try {
      const res = await fetch('/api/v1/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(supplierForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Failed to add supplier' });
        return;
      }
      setSuppliers((prev) => [data.supplier, ...prev]);
      setShowSupplierModal(false);
      setSupplierForm({ name: '', contactPerson: '', phone: '', email: '', address: '' });
      setFeedback({ type: 'success', message: `Registered supplier ${data.supplier.name}.` });
    } catch {
      setFeedback({ type: 'error', message: 'Network error while adding supplier' });
    } finally {
      setSubmittingSupplier(false);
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
          message: payload.error ?? 'Failed to mark arrival received',
        });
        return;
      }

      setBatches((prev) =>
        prev.map((row) => (row.id === payload.batch!.id ? payload.batch! : row))
      );
      setFeedback({
        type: 'success',
        message: `Batch ${payload.batch.batchCode} (+${payload.batch.qty} pcs) received into shelf stock.`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: 'error', message: 'Network error while updating arrival' });
    } finally {
      setBusyBatchId(null);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Stock & Inventory"
        subtitle={`Inventory and shipments for ${shopName}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'inventory' && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('labels')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 hover:text-orange-600"
                >
                  <Tag className="h-3.5 w-3.5 text-orange-600" />
                  <span>Rack Labels</span>
                </button>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      setCsvError(null);
                      setShowCsvModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 hover:text-orange-600"
                  >
                    <Upload className="h-3.5 w-3.5 text-blue-600" />
                    <span>Import CSV</span>
                  </button>
                )}
                {isOwner && (
                  <Button
                    variant="accent"
                    size="md"
                    onClick={() => {
                      setFeedback(null);
                      setShowAddModal(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Part</span>
                  </Button>
                )}
              </>
            )}

            {activeTab === 'arrivals' && (
              <Button
                variant="accent"
                size="md"
                onClick={() => {
                  setFeedback(null);
                  setShowArrivalModal(true);
                }}
              >
                <Plus className="h-4 w-4" />
                <span>Log Restock Batch</span>
              </Button>
            )}

            {activeTab === 'suppliers' && (
              <Button
                variant="accent"
                size="md"
                onClick={() => setShowSupplierModal(true)}
              >
                <Plus className="h-4 w-4" />
                <span>Add Supplier</span>
              </Button>
            )}

            {activeTab === 'labels' && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-orange-500"
              >
                <Printer className="h-4 w-4" />
                <span>Print All Labels</span>
              </button>
            )}
          </div>
        }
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

      {/* Clean Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E5E7EB] pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
            activeTab === 'inventory'
              ? 'bg-[#08264B] text-white'
              : 'text-[#6B7280] hover:bg-slate-100 hover:text-[#08264B]'
          }`}
        >
          On-Shelf Inventory ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('arrivals')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
            activeTab === 'arrivals'
              ? 'bg-[#08264B] text-white'
              : 'text-[#6B7280] hover:bg-slate-100 hover:text-[#08264B]'
          }`}
        >
          Arrivals &amp; Restocks ({batches.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('suppliers')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
            activeTab === 'suppliers'
              ? 'bg-[#08264B] text-white'
              : 'text-[#6B7280] hover:bg-slate-100 hover:text-[#08264B]'
          }`}
        >
          Suppliers Directory ({suppliers.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('labels')}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
            activeTab === 'labels'
              ? 'bg-[#08264B] text-white'
              : 'text-[#6B7280] hover:bg-slate-100 hover:text-[#08264B]'
          }`}
        >
          Rack Labels (Stickers)
        </button>
      </div>

      {activeTab === 'inventory' ? (
        <>
          {/* Search & Category Filter */}
          <Card>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-6 relative">
                <Input
                  label="Search Parts"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="SKU, name, barcode, or rack..."
                />
                <Search className="pointer-events-none absolute right-3.5 top-9 h-4 w-4 text-[#6B7280]" />
              </div>

              <div className="md:col-span-3">
                <Select
                  label="Category"
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as 'All' | PartCategoryName)
                  }
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="md:col-span-3">
                <Select
                  label="Availability"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'ALL' | StockSyncStatus)
                  }
                >
                  <option value="ALL">All Items</option>
                  <option value="SYNCED">In Stock</option>
                  <option value="LOW_STOCK">Low Stock</option>
                  <option value="OUT_OF_STOCK">Out of Stock</option>
                  <option value="INCOMING_ONLY">Incoming Soon</option>
                </Select>
              </div>
            </div>
          </Card>

          {/* Clean 6-Column Stock Table */}
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#E6F0FF]/70 text-[11px] font-bold uppercase tracking-wider text-[#08264B]">
                    <th className="py-3 px-4">Part / Fitment</th>
                    <th className="py-3 px-3">Rack</th>
                    <th className="py-3 px-3 text-right">Available</th>
                    <th className="py-3 px-3 text-right">Counter Price</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#6B7280]">
                        No parts match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const statusMeta = SYNC_STATUS_BADGE[item.syncStatus];
                      const walkInAvail = Math.max(0, item.stockQty - item.reservedOnlineQty);
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 max-w-sm">
                            <p className="font-heading text-xs font-bold text-[#08264B]">
                              {item.name}
                            </p>
                            <p className="font-mono text-[11px] text-[#6B7280]">
                              {item.sku}
                            </p>
                            <p className="text-[11px] text-[#6B7280] truncate">
                              {item.vehicleFitmentSummary}
                            </p>
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-[#08264B]">
                            {item.rackLocation}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <span className="font-heading text-sm font-extrabold text-[#08264B]">
                              {walkInAvail}
                            </span>
                            {item.reservedOnlineQty > 0 && (
                              <p className="text-[10px] text-[#6B7280]">
                                ({item.stockQty} total, {item.reservedOnlineQty} online)
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <p className="font-heading font-bold text-[#08264B]">
                              {formatLkr(item.counterRetailPriceLkr)}
                            </p>
                            {isOwner && item.shopBasePriceLkr !== undefined && (
                              <p className="text-[10px] text-[#6B7280]">
                                Base: {formatLkr(item.shopBasePriceLkr)}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <Badge variant={statusMeta.variant}>
                              {statusMeta.label}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEditModal(item)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        /* Arrivals Sub-Tab */
        <>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: 'ALL', label: `All Batches (${batches.length})` },
                {
                  key: 'SCHEDULED',
                  label: `Incoming (${batches.filter((b) => b.status === 'SCHEDULED').length})`,
                },
                {
                  key: 'ARRIVED',
                  label: `Received (${batches.filter((b) => b.status === 'ARRIVED').length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setArrivalStatusFilter(tab.key)}
                className={`rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                  arrivalStatusFilter === tab.key
                    ? 'bg-[#08264B] text-white'
                    : 'border border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#08264B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#E6F0FF]/70 text-[11px] font-bold uppercase tracking-wider text-[#08264B]">
                    <th className="py-3 px-4">Batch Code</th>
                    <th className="py-3 px-3">Part / SKU</th>
                    <th className="py-3 px-3">Supplier</th>
                    <th className="py-3 px-3 text-right">Qty</th>
                    {isOwner && <th className="py-3 px-3 text-right">Unit Base</th>}
                    <th className="py-3 px-3">Arrival Date</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {filteredBatches.length === 0 ? (
                    <tr>
                      <td colSpan={isOwner ? 8 : 7} className="py-8 text-center text-[#6B7280]">
                        No arrival batches found.
                      </td>
                    </tr>
                  ) : (
                    filteredBatches.map((batch) => (
                      <tr key={batch.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono font-bold text-[#08264B]">
                          {batch.batchCode}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-heading font-bold text-[#08264B]">
                            {batch.partName}
                          </p>
                          <p className="font-mono text-[11px] text-[#6B7280]">
                            {batch.sku}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-[#6B7280]">
                          {batch.supplierName}
                        </td>
                        <td className="py-3 px-3 text-right font-heading font-bold text-[#08264B]">
                          +{batch.qty}
                        </td>
                        {isOwner && (
                          <td className="py-3 px-3 text-right text-[#6B7280]">
                            {formatLkr(batch.unitBasePriceLkr)}
                          </td>
                        )}
                        <td className="py-3 px-3 text-[#08264B]">
                          {batch.arrivalDate}
                        </td>
                        <td className="py-3 px-3">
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
                        <td className="py-3 px-4 text-right">
                          {batch.status === 'SCHEDULED' ? (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={busyBatchId === batch.id}
                              onClick={() => handleMarkArrived(batch.id)}
                            >
                              <CalendarCheck2 className="h-3.5 w-3.5" />
                              <span>{busyBatchId === batch.id ? '...' : 'Mark Arrived'}</span>
                            </Button>
                          ) : (
                            <span className="text-[11px] text-[#6B7280]">
                              Received
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Suppliers Directory Tab */}
      {activeTab === 'suppliers' && (
        <div className="space-y-4">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-heading text-sm font-bold text-[#08264B]">
                  Wholesale &amp; Direct Importers Directory
                </h3>
                <p className="text-xs text-slate-500">
                  Track vendor details, contact persons, and purchase history GRN references.
                </p>
              </div>
              <Button
                variant="accent"
                size="sm"
                onClick={() => setShowSupplierModal(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Supplier</span>
              </Button>
            </div>
          </Card>

          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#E6F0FF]/70 text-[11px] font-bold uppercase tracking-wider text-[#08264B]">
                    <th className="py-3 px-4">Supplier Name</th>
                    <th className="py-3 px-3">Contact Person</th>
                    <th className="py-3 px-3">Phone</th>
                    <th className="py-3 px-3">Email</th>
                    <th className="py-3 px-4">Warehouse Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {suppliers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400">
                        <Building2 className="mx-auto h-8 w-8 text-slate-300" />
                        <p className="mt-2 font-medium text-slate-600">No suppliers registered yet</p>
                        <p className="text-xs text-slate-400">
                          Click &quot;Add Supplier&quot; to register your auto part importers and local distributors.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    suppliers.map((sup) => (
                      <tr key={sup.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {sup.name}
                        </td>
                        <td className="py-3 px-3 text-slate-700">
                          {sup.contactPerson || '-'}
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-800">
                          {sup.phone || '-'}
                        </td>
                        <td className="py-3 px-3 text-slate-500">
                          {sup.email || '-'}
                        </td>
                        <td className="py-3 px-4 text-slate-500">
                          {sup.address || '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Shelf Rack Labels Tab (Printable Sheet) */}
      {activeTab === 'labels' && (
        <div className="space-y-4">
          <Card className="no-print">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-heading text-sm font-bold text-[#08264B]">
                  Warehouse Shelf &amp; Rack Sticker Generator
                </h3>
                <p className="text-xs text-slate-500">
                  Print shelf edge barcode labels with rack positions for fast picking and inventory auditing.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={selectedRackForLabels}
                  onChange={(e) => setSelectedRackForLabels(e.target.value)}
                >
                  <option value="ALL">All Racks</option>
                  {Array.from(new Set(items.map((i) => i.rackLocation))).map((rack) => (
                    <option key={rack} value={rack}>
                      Rack {rack}
                    </option>
                  ))}
                </Select>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-orange-500"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print Sheet</span>
                </button>
              </div>
            </div>
          </Card>

          {/* Printable Label Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {items
              .filter(
                (i) => selectedRackForLabels === 'ALL' || i.rackLocation === selectedRackForLabels
              )
              .map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border-2 border-slate-900 bg-white p-4 shadow-sm space-y-2 font-sans break-inside-avoid"
                >
                  <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1.5">
                    <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-sm font-black text-white">
                      RACK {item.rackLocation}
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-600">
                      {item.sku}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-900 text-xs leading-snug line-clamp-2">
                      {item.name}
                    </h4>
                    <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                      Fits: {item.vehicleFitmentSummary}
                    </p>
                  </div>

                  {/* Simulated barcode graphic */}
                  <div className="border-t border-dashed border-slate-300 pt-2 text-center">
                    <div className="font-mono text-xs tracking-widest text-slate-800 font-extrabold select-none">
                      ||| | | |||| | || | ||| |||| |
                    </div>
                    <div className="font-mono text-[10px] text-slate-500 font-semibold tracking-wider">
                      {item.barcode}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">
                      Counter Price
                    </span>
                    <span className="text-sm font-black text-slate-900">
                      Rs. {item.counterRetailPriceLkr.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Add New Part Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-part-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#08264B]/60 p-4 overflow-y-auto"
        >
          <div className="w-full max-w-xl rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl my-auto">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <h3 id="add-part-modal-title" className="font-heading text-base font-bold text-[#08264B]">
                Add Part SKU
              </h3>
              <button
                type="button"
                aria-label="Close add part modal"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="SKU"
                  required
                  value={addForm.sku}
                  onChange={(e) => setAddForm((f) => ({ ...f, sku: e.target.value }))}
                  placeholder="TOY-04465-02220"
                />
                <Input label="Manufacturer part number (send for catalog review)"
                  maxLength={100} value={addForm.manufacturerPartNumber}
                  onChange={(event) => setAddForm((previous) => ({ ...previous, manufacturerPartNumber: event.target.value }))} />
                <Input
                  label="Barcode"
                  required
                  value={addForm.barcode}
                  onChange={(e) => setAddForm((f) => ({ ...f, barcode: e.target.value }))}
                  placeholder="4901234560999"
                />
              </div>

              <Input
                label="Part Name"
                required
                value={addForm.name}
                onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Front Brake Pad Set"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Brand"
                  required
                  value={addForm.brand}
                  onChange={(e) => setAddForm((f) => ({ ...f, brand: e.target.value }))}
                  placeholder="Toyota Genuine"
                />
                <Select
                  label="Category"
                  value={addForm.category}
                  onChange={(e) =>
                    setAddForm((f) => ({
                      ...f,
                      category: e.target.value as PartCategoryName,
                    }))
                  }
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Rack / Shelf"
                  required
                  value={addForm.rackLocation}
                  onChange={(e) => setAddForm((f) => ({ ...f, rackLocation: e.target.value }))}
                  placeholder="B3-09"
                />
              </div>

              <Input
                label="Vehicle Compatibility"
                required
                value={addForm.vehicleFitmentSummary}
                onChange={(e) =>
                  setAddForm((f) => ({
                    ...f,
                    vehicleFitmentSummary: e.target.value,
                  }))
                }
                placeholder="Toyota Axio / Corolla NZE161"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Input
                  label="Initial Stock"
                  type="number"
                  min={0}
                  required
                  value={addForm.stockQty}
                  onChange={(e) => setAddForm((f) => ({ ...f, stockQty: e.target.value }))}
                />
                <Input
                  label="Low Alert Qty"
                  type="number"
                  min={0}
                  required
                  value={addForm.lowStockThreshold}
                  onChange={(e) =>
                    setAddForm((f) => ({
                      ...f,
                      lowStockThreshold: e.target.value,
                    }))
                  }
                />
                <Input
                  label="Shop Base (LKR)"
                  type="number"
                  min={1}
                  required
                  value={addForm.shopBasePriceLkr}
                  onChange={(e) =>
                    setAddForm((f) => ({
                      ...f,
                      shopBasePriceLkr: e.target.value,
                    }))
                  }
                />
                <Input
                  label="Counter Price"
                  type="number"
                  min={1}
                  required
                  value={addForm.counterRetailPriceLkr}
                  onChange={(e) =>
                    setAddForm((f) => ({
                      ...f,
                      counterRetailPriceLkr: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
                <Button variant="ghost" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="accent" disabled={submittingAdd}>
                  {submittingAdd ? 'Saving...' : 'Save Part'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Streamlined Edit Modal (no fake last/next arrival fields) */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-part-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingItem(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#08264B]/60 p-4 overflow-y-auto"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl my-auto">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div>
                <h3 id="edit-part-modal-title" className="font-heading text-base font-bold text-[#08264B]">
                  Edit {editingItem.sku}
                </h3>
                <p className="text-xs text-[#6B7280]">{editingItem.name}</p>
              </div>
              <button
                type="button"
                aria-label="Close edit part modal"
                onClick={() => setEditingItem(null)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Rack Location"
                  required
                  value={editForm.rackLocation}
                  onChange={(e) => setEditForm((f) => ({ ...f, rackLocation: e.target.value }))}
                />
                <Input
                  label="Low Stock Alert Qty"
                  type="number"
                  min={0}
                  required
                  value={editForm.lowStockThreshold}
                  onChange={(e) =>
                    setEditForm((f) => ({
                      ...f,
                      lowStockThreshold: e.target.value,
                    }))
                  }
                />
              </div>

              <Input
                label="Vehicle Fitment"
                required
                value={editForm.vehicleFitmentSummary}
                onChange={(e) =>
                  setEditForm((f) => ({
                    ...f,
                    vehicleFitmentSummary: e.target.value,
                  }))
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {isOwner ? (
                  <Input
                    label="Counter Retail Price (LKR)"
                    type="number"
                    min={1}
                    required
                    value={editForm.counterRetailPriceLkr}
                    onChange={(e) =>
                      setEditForm((f) => ({
                        ...f,
                        counterRetailPriceLkr: e.target.value,
                      }))
                    }
                  />
                ) : (
                  <div className="flex items-center gap-1.5 text-xs text-[#6B7280] pt-6">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Counter Price: {formatLkr(Number(editForm.counterRetailPriceLkr))} (Owner only)</span>
                  </div>
                )}
                {isOwner && (
                  <Input label="Barcode" value={editForm.barcode} required maxLength={60}
                    onChange={(event) => setEditForm((form) => ({ ...form, barcode: event.target.value }))} />
                )}
                {isOwner ? (
                  <Input
                    label="Shop Base Supply Price (LKR)"
                    type="number"
                    min={1}
                    required
                    value={editForm.shopBasePriceLkr}
                    onChange={(e) =>
                      setEditForm((f) => ({
                        ...f,
                        shopBasePriceLkr: e.target.value,
                      }))
                    }
                  />
                ) : (
                  <div className="flex items-center gap-1.5 text-xs text-[#6B7280] pt-6">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Base price locked (Owner only)</span>
                  </div>
                )}
              </div>

              {isOwner && (
                <Input
                  label={`On-Hand Qty (${editingItem.reservedOnlineQty} reserved online)`}
                  type="number"
                  min={editingItem.reservedOnlineQty}
                  required
                  value={editForm.stockQty}
                  onChange={(e) => setEditForm((f) => ({ ...f, stockQty: e.target.value }))}
                />
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
                <Button variant="ghost" onClick={() => setEditingItem(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={submittingEdit}>
                  {submittingEdit ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Incoming Restock Modal */}
      {showArrivalModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="arrival-batch-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowArrivalModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#08264B]/60 p-4 overflow-y-auto"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl my-auto">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#EF1717]" />
                <h3 id="arrival-batch-modal-title" className="font-heading text-base font-bold text-[#08264B]">
                  Log Restock Batch
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close restock batch modal"
                onClick={() => setShowArrivalModal(false)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateArrival} className="mt-4 space-y-3.5">
              <Select
                label="Select Part SKU"
                value={arrivalForm.stockItemId}
                onChange={(e) => {
                  const id = e.target.value;
                  const it = items.find((p) => p.id === id);
                  setArrivalForm((f) => ({
                    ...f,
                    stockItemId: id,
                    unitBasePriceLkr: it ? String(it.shopBasePriceLkr) : f.unitBasePriceLkr,
                  }));
                }}
              >
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.sku} — {item.name}
                  </option>
                ))}
              </Select>

              <Input
                label="Supplier Name"
                required
                value={arrivalForm.supplierName}
                onChange={(e) =>
                  setArrivalForm((f) => ({ ...f, supplierName: e.target.value }))
                }
                placeholder="e.g. Nippon Imports"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Batch Qty"
                  type="number"
                  min={1}
                  required
                  value={arrivalForm.qty}
                  onChange={(e) =>
                    setArrivalForm((f) => ({ ...f, qty: e.target.value }))
                  }
                />
                <Input
                  label="Unit Base (LKR)"
                  type="number"
                  min={1}
                  required
                  disabled={!isOwner}
                  value={arrivalForm.unitBasePriceLkr}
                  onChange={(e) =>
                    setArrivalForm((f) => ({ ...f, unitBasePriceLkr: e.target.value }))
                  }
                />
                <Input
                  label="Arrival Date"
                  type="date"
                  required
                  value={arrivalForm.arrivalDate}
                  onChange={(e) =>
                    setArrivalForm((f) => ({ ...f, arrivalDate: e.target.value }))
                  }
                />
              </div>

              <Select
                label="Status"
                value={arrivalForm.status}
                onChange={(e) =>
                  setArrivalForm((f) => ({
                    ...f,
                    status: e.target.value as 'SCHEDULED' | 'ARRIVED',
                  }))
                }
              >
                <option value="SCHEDULED">Schedule for Future Delivery</option>
                <option value="ARRIVED">Already Arrived (Add to Stock Now)</option>
              </Select>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
                <Button variant="ghost" onClick={() => setShowArrivalModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="accent" disabled={submittingArrival}>
                  {submittingArrival ? 'Recording...' : 'Save Batch'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Bulk Stock CSV Import Modal */}
      {showCsvModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="csv-import-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCsvModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#08264B]/60 p-4 overflow-y-auto"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl my-auto">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-blue-600" />
                <h3 id="csv-import-modal-title" className="font-heading text-base font-bold text-[#08264B]">
                  Bulk CSV Stock Intake
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close bulk CSV import modal"
                onClick={() => setShowCsvModal(false)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {csvError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                {csvError}
              </div>
            )}

            <form onSubmit={handleCsvImport} className="mt-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Paste comma-separated rows. Existing SKUs will be updated with new quantities and prices.
                </span>
                <button
                  type="button"
                  onClick={loadSampleCsv}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-500"
                >
                  <Download className="h-3.5 w-3.5" />
                  Load Sample Template
                </button>
              </div>

              <div>
                <textarea
                  rows={8}
                  required
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder={`sku,barcode,name,brand,category,rackLocation,vehicleFitmentSummary,stockQty,shopBasePriceLkr,counterRetailPriceLkr\nDEN-K16PR-U11,042511030435,Denso Resistor Spark Plug K16PR-U11,Denso,Engine Parts,R-A1,Toyota Corolla,24,1100,1650`}
                  className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500 space-y-1">
                <p className="font-semibold text-slate-700">Required CSV Columns:</p>
                <p className="font-mono text-[10px] text-slate-600">
                  sku, barcode, name, brand, category, rackLocation, vehicleFitmentSummary, stockQty, shopBasePriceLkr, counterRetailPriceLkr
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
                <Button variant="ghost" onClick={() => setShowCsvModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="accent" disabled={submittingCsv}>
                  {submittingCsv ? 'Importing...' : 'Parse & Import CSV'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Supplier Modal */}
      {showSupplierModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-supplier-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSupplierModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#08264B]/60 p-4 overflow-y-auto"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl my-auto">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-orange-600" />
                <h3 id="add-supplier-modal-title" className="font-heading text-base font-bold text-[#08264B]">
                  Register New Supplier
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close add supplier modal"
                onClick={() => setShowSupplierModal(false)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddSupplier} className="mt-4 space-y-3">
              <Input
                label="Supplier / Distributor Name *"
                required
                value={supplierForm.name}
                onChange={(e) =>
                  setSupplierForm((f) => ({ ...f, name: e.target.value }))
                }
                placeholder="e.g. Lanka Auto Trade (Pvt) Ltd"
              />

              <Input
                label="Contact Person"
                value={supplierForm.contactPerson}
                onChange={(e) =>
                  setSupplierForm((f) => ({ ...f, contactPerson: e.target.value }))
                }
                placeholder="e.g. Mr. Nihal Fernando"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Phone Number"
                  value={supplierForm.phone}
                  onChange={(e) =>
                    setSupplierForm((f) => ({ ...f, phone: e.target.value }))
                  }
                  placeholder="0112345678"
                />
                <Input
                  label="Email"
                  type="email"
                  value={supplierForm.email}
                  onChange={(e) =>
                    setSupplierForm((f) => ({ ...f, email: e.target.value }))
                  }
                  placeholder="sales@supplier.lk"
                />
              </div>

              <Input
                label="Warehouse / City Address"
                value={supplierForm.address}
                onChange={(e) =>
                  setSupplierForm((f) => ({ ...f, address: e.target.value }))
                }
                placeholder="Panchikawatta, Colombo 10"
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
                <Button variant="ghost" onClick={() => setShowSupplierModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="accent" disabled={submittingSupplier}>
                  {submittingSupplier ? 'Saving...' : 'Register Supplier'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
