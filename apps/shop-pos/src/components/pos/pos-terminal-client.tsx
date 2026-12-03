'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Car,
  CheckCircle2,
  Clock,
  History,
  Minus,
  PauseCircle,
  PlayCircle,
  Plus,
  Printer,
  RotateCcw,
  ScanBarcode,
  Search,
  ShieldAlert,
  ShoppingCart,
  Tag,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  formatLkr,
  type ParkedPosBill,
  type PartCategoryName,
  type PosInvoice,
  type PosPaymentMode,
  type PrintFormat,
  type ShopCustomer,
  type ShopRole,
  type ShopStockItem,
} from '@sparesell/shared';
import { Badge, Button, Card, Input, SectionHeading } from '@sparesell/ui';
import { InvoicePrintModal } from './invoice-print-modal';

interface PosTerminalClientProps {
  shopId: string;
  shopName: string;
  userRole?: ShopRole;
  defaultPrintFormat: PrintFormat;
  initialStock: ShopStockItem[];
}

interface CartLine {
  stockItem: ShopStockItem;
  qty: number;
  lineDiscountLkr?: number;
  repeatPurchase?: {
    purchased: boolean;
    date?: string;
    invoiceNumber?: string;
  };
}

const CATEGORIES: Array<'All' | PartCategoryName> = [
  'All',
  'Filters',
  'Brake Parts',
  'Battery',
  'Suspension',
  'Engine Parts',
  'Lighting',
  'Tyres & Rims',
];

const PAYMENT_MODES: Array<{ value: PosPaymentMode; label: string }> = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CARD', label: 'Card' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'CREDIT', label: 'Garage Credit' },
];

export function PosTerminalClient({
  shopId,
  shopName,
  userRole,
  defaultPrintFormat,
  initialStock,
}: PosTerminalClientProps) {
  const router = useRouter();
  const scanInputRef = useRef<HTMLInputElement | null>(null);

  const [stockItems, setStockItems] = useState<ShopStockItem[]>(initialStock);
  const [scanQuery, setScanQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | PartCategoryName>('All');
  const [cart, setCart] = useState<CartLine[]>([]);

  // Customer State
  const [customerName, setCustomerName] = useState('Walk-In Customer');
  const [customerPhone, setCustomerPhone] = useState('');
  const [vehicleReg, setVehicleReg] = useState('');
  const [activeCustomer, setActiveCustomer] = useState<ShopCustomer | null>(null);
  const [lookingUpCustomer, setLookingUpCustomer] = useState(false);
  const [newCustomerModalOpen, setNewCustomerModalOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustVehicle, setNewCustVehicle] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustSaving, setNewCustSaving] = useState(false);
  const [newCustError, setNewCustError] = useState<string | null>(null);

  // Billing & Payment State
  const [paymentMode, setPaymentMode] = useState<PosPaymentMode>('CASH');
  const [billDiscountInput, setBillDiscountInput] = useState('0');
  const [tenderedInput, setTenderedInput] = useState('');
  const [ownerPin, setOwnerPin] = useState('');
  const [autoPrintEnabled, setAutoPrintEnabled] = useState(true);

  // Parked Bills (Hold / Resume) State
  const [parkedBills, setParkedBills] = useState<ParkedPosBill[]>([]);
  const [parkedDrawerOpen, setParkedDrawerOpen] = useState(false);
  const [holdingBill, setHoldingBill] = useState(false);

  // Operational State
  const [submitting, setSubmitting] = useState(false);
  const checkoutInFlight = useRef(false);
  const checkoutAttempt = useRef<{ body: string; key: string } | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<PosInvoice | null>(null);

  // Refresh stock snapshot from server
  const refreshStockSnapshot = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/stock');
      const data = await res.json();
      if (res.ok && Array.isArray(data.items)) {
        setStockItems(data.items);
      }
    } catch {
      // background polling
    }
  }, []);

  // Periodic stock refresh (every 30 seconds) to keep stock and reservations synced with online queue
  useEffect(() => {
    const timer = setInterval(() => {
      refreshStockSnapshot();
    }, 30000);
    return () => clearInterval(timer);
  }, [refreshStockSnapshot]);

  // Load parked bills on mount
  useEffect(() => {
    fetch('/api/v1/pos/parked')
      .then((res) => res.json())
      .then((data) => {
        if (data.parkedBills) setParkedBills(data.parkedBills);
      })
      .catch(() => {});
  }, []);

  // Filter Catalog
  const filteredCatalog = useMemo(() => {
    const q = scanQuery.trim().toLowerCase();
    return stockItems.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.barcode.toLowerCase().includes(q) ||
        item.rackLocation.toLowerCase().includes(q)
      );
    });
  }, [stockItems, scanQuery, categoryFilter]);

  function getWalkInAvailable(item: ShopStockItem): number {
    return Math.max(0, item.stockQty - item.reservedOnlineQty);
  }

  // Lookup customer repeat purchase for a part
  const checkRepeatPurchase = useCallback(
    async (phone: string, stockItemId: string) => {
      try {
        const res = await fetch(
          `/api/v1/customers/lookup?query=${encodeURIComponent(phone)}&stockItemId=${stockItemId}`
        );
        const data = await res.json();
        return data.previousPurchase || null;
      } catch {
        return null;
      }
    },
    []
  );

  async function addItemToBill(item: ShopStockItem) {
    if (item.counterRetailPriceLkr <= 0) {
      setFeedback({ type: 'error', message: `Ask the shop owner to set a counter price for ${item.sku}.` });
      return;
    }
    const avail = getWalkInAvailable(item);
    if (avail <= 0) {
      setFeedback({
        type: 'error',
        message: `${item.sku} has 0 available (${item.reservedOnlineQty} reserved for online orders).`,
      });
      return;
    }

    setFeedback(null);

    let repeatInfo = undefined;
    if (activeCustomer?.phone) {
      const prev = await checkRepeatPurchase(activeCustomer.phone, item.id);
      if (prev?.purchased) {
        repeatInfo = prev;
      }
    }

    setCart((prev) => {
      const existing = prev.find((c) => c.stockItem.id === item.id);
      if (existing) {
        if (existing.qty >= avail) {
          setFeedback({
            type: 'error',
            message: `Max available quantity (${avail}) reached for ${item.sku}.`,
          });
          return prev;
        }
        return prev.map((c) =>
          c.stockItem.id === item.id ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [
        ...prev,
        {
          stockItem: item,
          qty: 1,
          lineDiscountLkr: 0,
          repeatPurchase: repeatInfo,
        },
      ];
    });
  }

  function handleScanKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const q = scanQuery.trim().toLowerCase();
    if (!q) return;

    const exact = stockItems.find(
      (item) =>
        item.barcode.toLowerCase() === q || item.sku.toLowerCase() === q
    );
    if (exact) {
      addItemToBill(exact);
      setScanQuery('');
      return;
    }

    if (filteredCatalog.length === 1 && filteredCatalog[0]) {
      addItemToBill(filteredCatalog[0]);
      setScanQuery('');
    }
  }

  function updateLineQty(stockItemId: string, nextQty: number) {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((c) => c.stockItem.id !== stockItemId));
      return;
    }
    const freshItem = stockItems.find((s) => s.id === stockItemId);
    const maxAvail = freshItem ? getWalkInAvailable(freshItem) : nextQty;
    if (nextQty > maxAvail) {
      setFeedback({
        type: 'error',
        message: `Only ${maxAvail} unit(s) available for ${freshItem?.sku ?? 'part'}.`,
      });
      return;
    }
    setCart((prev) =>
      prev.map((c) =>
        c.stockItem.id === stockItemId ? { ...c, qty: nextQty } : c
      )
    );
  }

  function updateLineDiscount(stockItemId: string, discountLkr: number) {
    const val = Math.max(0, discountLkr || 0);
    setCart((prev) =>
      prev.map((c) =>
        c.stockItem.id === stockItemId ? { ...c, lineDiscountLkr: val } : c
      )
    );
  }

  // Customer Instant Lookup by Phone or Vehicle
  async function performCustomerLookup(query: string) {
    const clean = query.trim();
    if (clean.length < 3) {
      setActiveCustomer(null);
      return;
    }

    setLookingUpCustomer(true);
    try {
      const res = await fetch(`/api/v1/customers/lookup?query=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (res.ok && data.customer) {
        const cust = data.customer as ShopCustomer;
        setActiveCustomer(cust);
        setCustomerName(cust.name);
        if (!customerPhone && cust.phone) {
          setCustomerPhone(cust.phone);
        }
        if (cust.vehicleRegs.length > 0 && !vehicleReg) {
          setVehicleReg(cust.vehicleRegs[0]!);
        }

        // Re-check repeat purchase status for all cart items
        if (cart.length > 0) {
          for (const line of cart) {
            checkRepeatPurchase(cust.phone, line.stockItem.id).then((prev) => {
              if (prev?.purchased) {
                setCart((curr) =>
                  curr.map((c) =>
                    c.stockItem.id === line.stockItem.id
                      ? { ...c, repeatPurchase: prev }
                      : c
                  )
                );
              }
            });
          }
        }
      } else {
        setActiveCustomer(null);
      }
    } catch {
      setActiveCustomer(null);
    } finally {
      setLookingUpCustomer(false);
    }
  }

  // Quick Inline Customer Creation
  async function handleQuickCreateCustomer(e: React.FormEvent) {
    e.preventDefault();
    setNewCustSaving(true);
    setNewCustError(null);

    try {
      const res = await fetch('/api/v1/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCustName.trim(),
          phone: newCustPhone.trim(),
          vehicleRegs: newCustVehicle.trim() ? [newCustVehicle.trim().toUpperCase()] : [],
          address: newCustAddress.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setNewCustError(data.error || 'Failed to create customer');
        return;
      }

      const created = data.customer as ShopCustomer;
      setActiveCustomer(created);
      setCustomerName(created.name);
      setCustomerPhone(created.phone);
      if (created.vehicleRegs.length > 0) {
        setVehicleReg(created.vehicleRegs[0]!);
      }
      setNewCustomerModalOpen(false);
      setFeedback({
        type: 'success',
        message: `Customer ${created.name} (${created.phone}) registered and linked to bill.`,
      });
    } catch {
      setNewCustError('Network error while registering customer');
    } finally {
      setNewCustSaving(false);
    }
  }

  // Hold / Park Bill
  async function handleHoldBill() {
    if (cart.length === 0) return;
    setHoldingBill(true);

    try {
      const label = `${vehicleReg || customerName || 'Walk-In'} (${cart.length} items)`;
      const res = await fetch('/api/v1/pos/parked', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label,
          customerName: customerName.trim() || 'Walk-In Customer',
          customerPhone: customerPhone.trim() || undefined,
          vehicleReg: vehicleReg.trim() || undefined,
          paymentMode,
          discountLkr: Number(billDiscountInput || 0),
          lines: cart.map((c) => ({
            stockItemId: c.stockItem.id,
            qty: c.qty,
            unitPriceLkr: c.stockItem.counterRetailPriceLkr,
            discountLkr: c.lineDiscountLkr || 0,
          })),
        }),
      });

      const data = await res.json();
      if (res.ok && data.parkedBill) {
        setParkedBills((prev) => [data.parkedBill, ...prev]);
        setCart([]);
        setCustomerName('Walk-In Customer');
        setCustomerPhone('');
        setVehicleReg('');
        setActiveCustomer(null);
        setBillDiscountInput('0');
        setTenderedInput('');
        setFeedback({
          type: 'success',
          message: `Bill held: "${label}". Ready for next customer.`,
        });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to hold bill' });
    } finally {
      setHoldingBill(false);
    }
  }

  // Resume Parked Bill
  async function handleResumeBill(parked: ParkedPosBill) {
    // Reconstruct cart lines
    const resumedLines: CartLine[] = [];
    for (const line of parked.lines) {
      const item = stockItems.find((s) => s.id === line.stockItemId);
      if (item) {
        resumedLines.push({
          stockItem: item,
          qty: line.qty,
          lineDiscountLkr: line.discountLkr || 0,
        });
      }
    }

    setCart(resumedLines);
    setCustomerName(parked.customerName);
    setCustomerPhone(parked.customerPhone || '');
    setVehicleReg(parked.vehicleReg || '');
    setPaymentMode(parked.paymentMode);
    setBillDiscountInput(String(parked.discountLkr || 0));

    if (parked.customerPhone) {
      performCustomerLookup(parked.customerPhone);
    }

    // Delete from parked
    try {
      await fetch(`/api/v1/pos/parked/${parked.id}`, { method: 'DELETE' });
      setParkedBills((prev) => prev.filter((p) => p.id !== parked.id));
    } catch {}

    setParkedDrawerOpen(false);
    setFeedback({
      type: 'success',
      message: `Resumed bill for ${parked.customerName}.`,
    });
  }

  // Totals Calculation
  const subtotalLkr = cart.reduce(
    (sum, line) => sum + line.stockItem.counterRetailPriceLkr * line.qty,
    0
  );
  const totalLineDiscountsLkr = cart.reduce(
    (sum, line) => sum + (line.lineDiscountLkr || 0),
    0
  );
  const billDiscountLkr = Math.max(0, Number(billDiscountInput || 0));
  const totalDiscountLkr = totalLineDiscountsLkr + billDiscountLkr;
  const grandTotalLkr = Math.max(0, subtotalLkr - totalDiscountLkr);
  const tenderedAmount =
    paymentMode === 'CASH' && tenderedInput.trim().length > 0
      ? Number(tenderedInput)
      : undefined;
  const changeDueLkr =
    tenderedAmount !== undefined ? tenderedAmount - grandTotalLkr : undefined;

  // Checkout Handler
  const handleCheckout = useCallback(async () => {
    if (checkoutInFlight.current) return;
    if (cart.length === 0) return;
    if (totalDiscountLkr > subtotalLkr) {
      setFeedback({
        type: 'error',
        message: 'Total discount cannot exceed subtotal.',
      });
      return;
    }
    if (
      paymentMode === 'CASH' &&
      tenderedAmount !== undefined &&
      tenderedAmount < grandTotalLkr
    ) {
      setFeedback({
        type: 'error',
        message: 'Cash tendered cannot be less than grand total.',
      });
      return;
    }

    checkoutInFlight.current = true;
    setSubmitting(true);
    setFeedback(null);

    try {
      const body = JSON.stringify({
        customerName: customerName.trim() || 'Walk-In Customer',
        customerPhone: customerPhone.trim() || undefined,
        vehicleReg: vehicleReg.trim() || undefined,
        paymentMode,
        discountLkr: billDiscountLkr,
        amountTenderedLkr: tenderedAmount,
        printFormat: defaultPrintFormat,
        ownerPin: ownerPin.trim() || undefined,
        lines: cart.map((c) => ({
          stockItemId: c.stockItem.id,
          qty: c.qty,
          discountLkr: c.lineDiscountLkr || 0,
        })),
      });
      if (checkoutAttempt.current?.body !== body) {
        checkoutAttempt.current = { body, key: crypto.randomUUID() };
      }
      const response = await fetch('/api/v1/pos/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': checkoutAttempt.current.key,
        },
        body,
      });

      const payload = (await response.json()) as {
        invoice?: PosInvoice;
        updatedStock?: ShopStockItem[];
        error?: string;
      };

      if (!response.ok || !payload.invoice) {
        setFeedback({
          type: 'error',
          message: payload.error ?? 'Failed to complete checkout',
        });
        refreshStockSnapshot();
        return;
      }

      checkoutAttempt.current = null;
      if (payload.updatedStock) {
        const updatedMap = new Map(
          payload.updatedStock.map((item) => [item.id, item])
        );
        setStockItems((prev) =>
          prev.map((item) => updatedMap.get(item.id) ?? item)
        );
      }

      setCart([]);
      setCustomerName('Walk-In Customer');
      setCustomerPhone('');
      setVehicleReg('');
      setActiveCustomer(null);
      setBillDiscountInput('0');
      setTenderedInput('');
      setOwnerPin('');
      setActiveInvoice(payload.invoice);
      setFeedback({
        type: 'success',
        message: `Issued invoice ${payload.invoice.invoiceNumber} (${formatLkr(payload.invoice.grandTotalLkr)}).`,
      });
      router.refresh();
      scanInputRef.current?.focus();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error during checkout',
      });
      refreshStockSnapshot();
    } finally {
      checkoutInFlight.current = false;
      setSubmitting(false);
    }
  }, [
    cart,
    totalDiscountLkr,
    billDiscountLkr,
    subtotalLkr,
    paymentMode,
    tenderedAmount,
    grandTotalLkr,
    customerName,
    customerPhone,
    vehicleReg,
    defaultPrintFormat,
    ownerPin,
    router,
    refreshStockSnapshot,
  ]);

  // Keyboard Shortcuts (F2 scan, F9 pay, Esc clear)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'F2') {
        e.preventDefault();
        scanInputRef.current?.focus();
        scanInputRef.current?.select();
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (cart.length > 0 && !submitting) {
          handleCheckout();
        }
      } else if (e.key === 'Escape') {
        if (newCustomerModalOpen) {
          e.preventDefault();
          setNewCustomerModalOpen(false);
        } else if (parkedDrawerOpen) {
          e.preventDefault();
          setParkedDrawerOpen(false);
        } else if (activeInvoice) {
          e.preventDefault();
          setActiveInvoice(null);
        } else if (scanQuery) {
          e.preventDefault();
          setScanQuery('');
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    cart,
    submitting,
    activeInvoice,
    scanQuery,
    newCustomerModalOpen,
    parkedDrawerOpen,
    handleCheckout,
  ]);

  return (
    <div className="space-y-4">
      {/* Keyboard Shortcuts Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs text-slate-300 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-white">POS Terminal</span>
          <span className="hidden sm:inline text-slate-500">|</span>
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-bold text-orange-400">
              F2
            </kbd>{' '}
            Scan/Search
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-400">
              F9
            </kbd>{' '}
            Pay / Checkout
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-400">
              Esc
            </kbd>{' '}
            Clear
          </span>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setParkedDrawerOpen(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 hover:text-amber-300"
          >
            <Clock className="h-3.5 w-3.5" />
            Parked Bills ({parkedBills.length})
          </button>
          <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-300">
            <input
              type="checkbox"
              checked={autoPrintEnabled}
              onChange={(e) => setAutoPrintEnabled(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-700 bg-slate-800 text-orange-500 focus:ring-0"
            />
            Auto-print receipt
          </label>
        </div>
      </div>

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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Catalog & Quick Search */}
        <div className="lg:col-span-7 space-y-4">
          <Card>
            <div className="relative">
              <input
                id="pos-barcode-scan"
                ref={scanInputRef}
                autoFocus
                type="text"
                value={scanQuery}
                onChange={(e) => setScanQuery(e.target.value)}
                onKeyDown={handleScanKeyDown}
                placeholder="Scan barcode or type part name / SKU and press Enter (F2)..."
                className="w-full rounded-xl border-2 border-[#08264B] bg-white pl-10 pr-4 py-3 text-sm text-[#08264B] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#EF1717]/20"
              />
              <ScanBarcode className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-[#EF1717]" />
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#08264B] text-white'
                      : 'bg-[#E6F0FF] text-[#08264B] hover:bg-[#08264B]/10'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredCatalog.map((item) => {
              const avail = getWalkInAvailable(item);
              const inCartQty =
                cart.find((c) => c.stockItem.id === item.id)?.qty ?? 0;
              return (
                <Card
                  key={item.id}
                  padding="sm"
                  className={`flex flex-col justify-between transition-colors ${
                    avail <= 0
                      ? 'opacity-60 bg-slate-50'
                      : 'hover:border-[#08264B]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#6B7280]">
                        {item.sku} · Rack {item.rackLocation}
                      </span>
                      <Badge
                        variant={
                          avail > 3 ? 'verified' : avail > 0 ? 'warning' : 'red'
                        }
                      >
                        {avail > 0 ? `${avail} in stock` : 'Out of Stock'}
                      </Badge>
                    </div>
                    <h3 className="mt-1 font-heading text-xs font-bold text-[#08264B] line-clamp-2">
                      {item.name}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">
                      {item.vehicleFitmentSummary}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between pt-2 border-t border-[#E5E7EB]">
                    <p className="font-heading text-sm font-extrabold text-[#08264B]">
                      {formatLkr(item.counterRetailPriceLkr)}
                    </p>
                    <Button
                      variant={inCartQty > 0 ? 'primary' : 'accent'}
                      size="sm"
                      disabled={avail <= 0 || inCartQty >= avail}
                      onClick={() => addItemToBill(item)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{inCartQty > 0 ? `Add (${inCartQty})` : 'Add'}</span>
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Right Active Walk-In Bill */}
        <div className="lg:col-span-5">
          <Card className="sticky top-16 border border-[#08264B]/30 shadow-md">
            {/* Bill Header & Hold/Resume */}
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-[#EF1717]" />
                <h2 className="font-heading text-sm font-bold text-[#08264B]">
                  Active Bill ({cart.reduce((s, c) => s + c.qty, 0)} items)
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={handleHoldBill}
                    disabled={holdingBill}
                    className="flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                    title="Park / Hold bill to serve next customer"
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    Hold
                  </button>
                )}
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="text-xs font-semibold text-[#EF1717] hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Customer Records CRM Section */}
            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Users className="h-3.5 w-3.5 text-orange-600" />
                  Customer / Garage Profile
                </span>
                <button
                  type="button"
                  onClick={() => setNewCustomerModalOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-600 hover:text-orange-500"
                >
                  <UserPlus className="h-3 w-3" />
                  + New Customer
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Mobile No (Auto-lookup)
                  </label>
                  <div className="relative mt-0.5">
                    <input
                      type="text"
                      value={customerPhone}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomerPhone(val);
                        performCustomerLookup(val);
                      }}
                      placeholder="e.g. 0771234567"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium focus:border-orange-500 focus:outline-none"
                    />
                    {lookingUpCustomer && (
                      <span className="absolute right-2 top-2 text-[10px] text-slate-400">
                        ...
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Vehicle Reg (or Lookup)
                  </label>
                  <div className="mt-0.5">
                    <input
                      type="text"
                      value={vehicleReg}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setVehicleReg(val);
                        if (!activeCustomer && val.length >= 4) {
                          performCustomerLookup(val);
                        }
                      }}
                      placeholder="e.g. WP CBA-9104"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium uppercase focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  Customer / Garage Name
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Walk-In Customer"
                  className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium focus:border-orange-500 focus:outline-none"
                />
              </div>

              {/* Active Customer Profile Badge & Fleet Selector */}
              {activeCustomer && (
                <div className="rounded-lg border border-blue-200 bg-blue-50/80 p-2 text-xs space-y-1.5">
                  <div className="flex items-center justify-between font-semibold text-blue-900">
                    <div className="flex items-center gap-1">
                      <UserCheck className="h-3.5 w-3.5 text-blue-600" />
                      <span>{activeCustomer.name}</span>
                    </div>
                    {activeCustomer.outstandingCreditLkr > 0 ? (
                      <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                        Credit Due: Rs. {activeCustomer.outstandingCreditLkr.toLocaleString()}
                      </span>
                    ) : (
                      <span className="text-[10px] text-emerald-700 font-bold">
                        {activeCustomer.visitCount} visits · Lifetime Rs. {activeCustomer.totalSpendLkr.toLocaleString()}
                      </span>
                    )}
                  </div>

                  {activeCustomer.vehicleRegs.length > 0 && (
                    <div className="flex items-center gap-1 pt-1 border-t border-blue-100">
                      <span className="text-[10px] text-blue-700">Fleet:</span>
                      <div className="flex flex-wrap gap-1">
                        {activeCustomer.vehicleRegs.map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setVehicleReg(v)}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide transition ${
                              vehicleReg === v
                                ? 'bg-[#08264B] text-white'
                                : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bill Lines */}
            <div className="mt-3 max-h-52 overflow-y-auto divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
              {cart.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#6B7280]">
                  Scan a part (F2) or click Add to build bill.
                </p>
              ) : (
                cart.map((line) => (
                  <div
                    key={line.stockItem.id}
                    className="py-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-xs font-bold text-[#08264B]">
                            {line.stockItem.name}
                          </p>
                        </div>
                        <p className="text-[11px] text-[#6B7280]">
                          {formatLkr(line.stockItem.counterRetailPriceLkr)} ea
                          {line.lineDiscountLkr ? (
                            <span className="ml-1 text-emerald-600 font-semibold">
                              (-{formatLkr(line.lineDiscountLkr)} disc)
                            </span>
                          ) : null}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateLineQty(line.stockItem.id, line.qty - 1)
                          }
                          aria-label="Decrease quantity"
                          className="rounded-lg border border-[#E5E7EB] p-1 text-[#08264B] hover:bg-[#E6F0FF]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center font-heading text-xs font-bold">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateLineQty(line.stockItem.id, line.qty + 1)
                          }
                          aria-label="Increase quantity"
                          className="rounded-lg border border-[#E5E7EB] p-1 text-[#08264B] hover:bg-[#E6F0FF]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateLineQty(line.stockItem.id, 0)}
                          aria-label="Remove item"
                          className="ml-1 rounded-lg p-1 text-[#EF1717] hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Previous Purchase Indicator Badge */}
                    {line.repeatPurchase?.purchased && (
                      <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        <History className="h-3 w-3" />
                        <span>
                          Customer repeat buy: bought on {line.repeatPurchase.date} (Invoice {line.repeatPurchase.invoiceNumber})
                        </span>
                      </div>
                    )}

                    {/* Line-level discount input */}
                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                      <span className="flex items-center gap-1 text-slate-400">
                        <Tag className="h-3 w-3" /> Line Discount:
                      </span>
                      <div className="flex items-center gap-1">
                        <span>Rs.</span>
                        <input
                          type="number"
                          min={0}
                          value={line.lineDiscountLkr || ''}
                          onChange={(e) =>
                            updateLineDiscount(line.stockItem.id, Number(e.target.value))
                          }
                          placeholder="0"
                          className="w-16 rounded border border-slate-300 px-1.5 py-0.5 text-right text-xs focus:border-orange-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Payment & Totals */}
            <div className="mt-3.5 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {PAYMENT_MODES.map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    onClick={() => setPaymentMode(mode.value)}
                    className={`rounded-lg border py-1.5 text-center text-xs font-bold transition-colors ${
                      paymentMode === mode.value
                        ? 'border-[#08264B] bg-[#08264B] text-white'
                        : 'border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#08264B]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  label="Extra Bill Discount (LKR)"
                  type="number"
                  min={0}
                  value={billDiscountInput}
                  onChange={(e) => setBillDiscountInput(e.target.value)}
                />
                {paymentMode === 'CASH' && (
                  <Input
                    label="Cash Received"
                    type="number"
                    min={0}
                    value={tenderedInput}
                    onChange={(e) => setTenderedInput(e.target.value)}
                    placeholder={String(grandTotalLkr)}
                  />
                )}
              </div>

              {userRole === 'SHOP_CASHIER' &&
                totalDiscountLkr > Math.round(subtotalLkr * 0.05) && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 space-y-1">
                    <p className="text-[11px] font-semibold text-amber-900">
                      Discounts &gt; 5% ({formatLkr(Math.round(subtotalLkr * 0.05))}) require Shop Owner PIN approval:
                    </p>
                    <Input
                      label="Owner Approval PIN"
                      type="password"
                      value={ownerPin}
                      onChange={(e) => setOwnerPin(e.target.value)}
                      placeholder="Enter 4-digit PIN"
                    />
                  </div>
                )}

              {paymentMode === 'CASH' && grandTotalLkr > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTenderedInput(String(grandTotalLkr))}
                    className="rounded-full bg-[#E6F0FF] px-2.5 py-0.5 text-[11px] font-bold text-[#08264B]"
                  >
                    Exact ({formatLkr(grandTotalLkr)})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTenderedInput(
                        String(Math.ceil(grandTotalLkr / 1000) * 1000)
                      )
                    }
                    className="rounded-full bg-[#E6F0FF] px-2.5 py-0.5 text-[11px] font-bold text-[#08264B]"
                  >
                    Round to 1K
                  </button>
                </div>
              )}

              <div className="rounded-xl bg-[#E6F0FF]/60 p-3 space-y-1 text-xs">
                <div className="flex justify-between text-[#6B7280]">
                  <span>Subtotal</span>
                  <span>{formatLkr(subtotalLkr)}</span>
                </div>
                {totalDiscountLkr > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Total Discount</span>
                    <span>-{formatLkr(totalDiscountLkr)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#BFDBFE] pt-1 font-heading text-base font-extrabold text-[#08264B]">
                  <span>Net Payable</span>
                  <span>{formatLkr(grandTotalLkr)}</span>
                </div>
                {changeDueLkr !== undefined && (
                  <div className="flex justify-between text-xs font-bold text-emerald-700">
                    <span>Change Due</span>
                    <span>{formatLkr(Math.max(0, changeDueLkr))}</span>
                  </div>
                )}
              </div>

              <Button
                variant="accent"
                size="lg"
                fullWidth
                disabled={cart.length === 0 || submitting}
                onClick={handleCheckout}
              >
                <Printer className="h-4 w-4" />
                <span>
                  {submitting ? 'Processing...' : 'Complete & Print (F9)'}
                </span>
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Invoice Print Modal */}
      <InvoicePrintModal
        invoice={activeInvoice}
        onClose={() => setActiveInvoice(null)}
        autoPrint={autoPrintEnabled}
      />

      {/* Parked Bills Drawer / Modal */}
      {parkedDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="parked-bills-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setParkedDrawerOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-500" />
                <h2 id="parked-bills-modal-title" className="text-lg font-bold text-slate-900">
                  Parked Bills ({parkedBills.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setParkedDrawerOpen(false)}
                aria-label="Close parked bills modal"
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 max-h-80 overflow-y-auto space-y-3">
              {parkedBills.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  No bills are currently on hold.
                </p>
              ) : (
                parkedBills.map((bill) => (
                  <div
                    key={bill.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 transition hover:bg-white hover:border-orange-500"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{bill.label}</div>
                      <div className="text-xs text-slate-500">
                        {bill.customerName} {bill.customerPhone ? `· ${bill.customerPhone}` : ''}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {bill.lines.length} part(s) · Parked at {bill.parkedAt.slice(11, 16)} by {bill.parkedBy}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleResumeBill(bill)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#08264B] px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#0c3668]"
                    >
                      <PlayCircle className="h-4 w-4" />
                      Resume
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setParkedDrawerOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inline New Customer Modal */}
      {newCustomerModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-customer-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNewCustomerModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-orange-600" />
                <h2 id="quick-customer-modal-title" className="text-base font-bold text-slate-900">
                  Quick Add Customer
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setNewCustomerModalOpen(false)}
                aria-label="Close add customer modal"
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {newCustError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                {newCustError}
              </div>
            )}

            <form onSubmit={handleQuickCreateCustomer} className="mt-4 space-y-3">
              <div>
                <label htmlFor="quick-cust-name" className="block text-xs font-semibold text-slate-700">
                  Customer / Garage Name *
                </label>
                <input
                  id="quick-cust-name"
                  type="text"
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="e.g. Kasun Auto Care"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="quick-cust-phone" className="block text-xs font-semibold text-slate-700">
                  Mobile Number (07... or +94...) *
                </label>
                <input
                  id="quick-cust-phone"
                  type="text"
                  required
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="0771234567"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="quick-cust-vehicle" className="block text-xs font-semibold text-slate-700">
                  Vehicle Reg Number (Optional)
                </label>
                <input
                  id="quick-cust-vehicle"
                  type="text"
                  value={newCustVehicle}
                  onChange={(e) => setNewCustVehicle(e.target.value)}
                  placeholder="e.g. WP CBA-9104"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs uppercase focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="quick-cust-address" className="block text-xs font-semibold text-slate-700">
                  City / Address (Optional)
                </label>
                <input
                  id="quick-cust-address"
                  type="text"
                  value={newCustAddress}
                  onChange={(e) => setNewCustAddress(e.target.value)}
                  placeholder="e.g. Colombo 10"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setNewCustomerModalOpen(false)}
                  className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={newCustSaving}
                  className="rounded-xl bg-orange-600 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-500 disabled:opacity-50"
                >
                  {newCustSaving ? 'Saving...' : 'Save & Link to Bill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
