'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Calendar,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  FileSpreadsheet,
  FileText,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  formatLkr,
  type DailyZReport,
  type PosInvoice,
  type PosPaymentMode,
} from '@sparesell/shared';
import {
  Badge,
  Button,
  Card,
  Input,
  SectionHeading,
  Select,
} from '@sparesell/ui';
import { InvoiceReturnForm } from './invoice-return-form';
import { InvoicePrintModal } from './invoice-print-modal';

interface InvoicesListClientProps {
  shopId: string;
  shopName: string;
  initialInvoices: PosInvoice[];
  canManageReturns: boolean;
}

type DateFilterOption = 'ALL' | 'TODAY' | 'YESTERDAY' | 'LAST_7_DAYS' | 'THIS_MONTH';

export function InvoicesListClient({
  shopId,
  shopName,
  initialInvoices,
  canManageReturns,
}: InvoicesListClientProps) {
  const [invoices, setInvoices] = useState<PosInvoice[]>(initialInvoices);
  const [returnInvoice, setReturnInvoice] = useState<PosInvoice | null>(null);
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | PosPaymentMode>('ALL');
  const [dateFilter, setDateFilter] = useState<DateFilterOption>('ALL');
  const [selectedInvoice, setSelectedInvoice] = useState<PosInvoice | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Voiding State
  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [invoiceToVoid, setInvoiceToVoid] = useState<PosInvoice | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [restoreStock, setRestoreStock] = useState(false);
  const [voiding, setVoiding] = useState(false);
  const [voidError, setVoidError] = useState<string | null>(null);

  // Z-Report State
  const [zReportModalOpen, setZReportModalOpen] = useState(false);
  const [zReportDate, setZReportDate] = useState(() => {
    return new Date().toISOString().slice(0, 10);
  });
  const [zReport, setZReport] = useState<DailyZReport | null>(null);
  const [loadingZReport, setLoadingZReport] = useState(false);

  // Escape key listener for closing open modals
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (voidModalOpen) {
          setVoidModalOpen(false);
        } else if (zReportModalOpen) {
          setZReportModalOpen(false);
        } else if (selectedInvoice) {
          setSelectedInvoice(null);
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [voidModalOpen, zReportModalOpen, selectedInvoice]);

  // Filter invoices
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const todayStr = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
    const thisMonthStr = todayStr.slice(0, 7);

    return invoices.filter((inv) => {
      // Payment filter
      if (paymentFilter !== 'ALL' && inv.paymentMode !== paymentFilter) {
        return false;
      }

      // Date filter
      const invDate = inv.createdAt.slice(0, 10);
      if (dateFilter === 'TODAY' && invDate !== todayStr) return false;
      if (dateFilter === 'YESTERDAY' && invDate !== yesterday) return false;
      if (dateFilter === 'LAST_7_DAYS' && invDate < sevenDaysAgo) return false;
      if (dateFilter === 'THIS_MONTH' && !invDate.startsWith(thisMonthStr)) return false;

      // Text search
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        (inv.customerPhone ?? '').includes(q) ||
        (inv.vehicleReg ?? '').toLowerCase().includes(q) ||
        inv.lines.some((l) => l.sku.toLowerCase().includes(q) || l.partName.toLowerCase().includes(q))
      );
    });
  }, [invoices, search, paymentFilter, dateFilter]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginatedInvoices = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage]);

  const activeInvoices = filtered.filter((i) => !i.voided);
  const totalRevenue = activeInvoices.reduce((sum, i) => sum + i.grandTotalLkr, 0);

  // Void Invoice Action
  function openVoidModal(inv: PosInvoice) {
    setInvoiceToVoid(inv);
    setVoidReason('');
    setRestoreStock(false);
    setVoidError(null);
    setVoidModalOpen(true);
  }

  async function handleConfirmVoid(e: React.FormEvent) {
    e.preventDefault();
    if (!invoiceToVoid) return;

    setVoiding(true);
    setVoidError(null);

    try {
      const res = await fetch(`/api/v1/invoices/${invoiceToVoid.id}/void`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: voidReason.trim(),
          restoreStock,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setVoidError(data.error || 'Failed to void invoice');
        return;
      }

      setInvoices((prev) =>
        prev.map((inv) => (inv.id === invoiceToVoid.id ? data.invoice : inv))
      );
      setVoidModalOpen(false);
      setInvoiceToVoid(null);
    } catch {
      setVoidError('Network error while voiding invoice');
    } finally {
      setVoiding(false);
    }
  }

  // Generate Z-Report
  async function fetchZReport(dateStr: string) {
    setLoadingZReport(true);
    try {
      const res = await fetch(`/api/v1/reports/z-report?date=${dateStr}`);
      const data = await res.json();
      if (res.ok && data.report) {
        setZReport(data.report);
      }
    } catch {
      setZReport(null);
    } finally {
      setLoadingZReport(false);
    }
  }

  function openZReport() {
    setZReportModalOpen(true);
    fetchZReport(zReportDate);
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Counter Invoices"
        subtitle={`Sales ledger, daily close, and returns for ${shopName}`}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={openZReport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-orange-600"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              Daily Z-Report
            </button>
            <div className="text-right">
              <p className="text-[11px] text-[#6B7280]">
                Active Sales ({activeInvoices.length} bills)
              </p>
              <p className="font-heading text-lg font-bold text-[#08264B]">
                {formatLkr(totalRevenue)}
              </p>
            </div>
          </div>
        }
      />

      {/* Filter Toolbar */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-6 relative">
            <Input
              label="Search Invoice #, Customer, Phone, Vehicle, or Part"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="e.g. INV-CMB-0089, Kasun, 077..., CBA-9104"
            />
            <Search className="pointer-events-none absolute right-3.5 top-9 h-4 w-4 text-[#6B7280]" />
          </div>

          <div className="sm:col-span-3">
            <Select
              label="Date Range"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value as DateFilterOption);
                setCurrentPage(1);
              }}
            >
              <option value="ALL">All Recorded Dates</option>
              <option value="TODAY">Today (Asia/Colombo)</option>
              <option value="YESTERDAY">Yesterday</option>
              <option value="LAST_7_DAYS">Last 7 Days</option>
              <option value="THIS_MONTH">This Month</option>
            </Select>
          </div>

          <div className="sm:col-span-3">
            <Select
              label="Payment Mode"
              value={paymentFilter}
              onChange={(e) => {
                setPaymentFilter(e.target.value as 'ALL' | PosPaymentMode);
                setCurrentPage(1);
              }}
            >
              <option value="ALL">All Payment Modes</option>
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CREDIT">Garage Credit</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Invoices Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#E6F0FF]/70 text-[11px] font-bold uppercase tracking-wider text-[#08264B]">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Customer & Vehicle</th>
                <th className="py-3 px-3">Cashier</th>
                <th className="py-3 px-3">Payment</th>
                <th className="py-3 px-3 text-right">Total</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {paginatedInvoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#6B7280]">
                    <Receipt className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2 font-medium">No matching invoices found</p>
                    <p className="text-xs text-slate-400">
                      Try adjusting the date range or payment mode filter.
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedInvoices.map((inv) => (
                  <tr
                    key={inv.id}
                    className={`transition-colors ${
                      inv.voided ? 'bg-red-50/40 text-slate-400' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono font-bold text-[#08264B]">
                      <div className="flex items-center gap-1.5">
                        <span className={inv.voided ? 'line-through text-slate-400' : ''}>
                          {inv.invoiceNumber}
                        </span>
                        {inv.voided && (
                          <span className="rounded bg-red-100 px-1.5 py-0.5 text-[9px] font-black tracking-wider text-red-700 uppercase">
                            VOIDED
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[#6B7280]">
                      {new Date(inv.createdAt).toLocaleString('en-LK', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-[#08264B]">
                        {inv.customerName}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-[#6B7280]">
                        {inv.customerPhone && <span>{inv.customerPhone}</span>}
                        {inv.vehicleReg && (
                          <span className="font-mono font-semibold text-slate-700">
                            [{inv.vehicleReg}]
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[#6B7280]">{inv.cashierName}</td>
                    <td className="py-3 px-3">
                      <Badge variant={inv.paymentMode === 'CREDIT' ? 'warning' : 'lightBlue'}>
                        {inv.paymentMode}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div
                        className={`font-heading font-bold ${
                          inv.voided ? 'line-through text-slate-400' : 'text-[#08264B]'
                        }`}
                      >
                        {formatLkr(inv.grandTotalLkr)}
                      </div>
                      {inv.discountLkr > 0 && !inv.voided && (
                        <div className="text-[10px] text-emerald-600">
                          Disc: -{formatLkr(inv.discountLkr)}
                        </div>
                      )}
                      {!!inv.returns?.length && (
                        <p className="text-[10px] text-slate-600">Returned {formatLkr(inv.returns.reduce((sum, item) => sum + item.refundLkr, 0))}</p>
                      )}
                      {inv.voided && (
                        <div className="text-[10px] text-red-600 line-clamp-1" title={inv.voidReason}>
                          Voided: {inv.voidReason}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedInvoice(inv)}
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>Print</span>
                        </Button>
                        {canManageReturns && !inv.voided && inv.lines.some((line) =>
                          (inv.returns ?? []).flatMap((entry) => entry.lines).filter((entry) => entry.stockItemId === line.stockItemId)
                            .reduce((sum, entry) => sum + entry.qty, 0) < line.qty
                        ) && (
                          <Button variant="outline" size="sm" onClick={() => setReturnInvoice(inv)}>Return items</Button>
                        )}
                        {canManageReturns && !inv.voided && !inv.returns?.length && (
                          <button
                            type="button"
                            onClick={() => openVoidModal(inv)}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                            title="Void Invoice & Return Parts"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {filtered.length > pageSize && (
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/50 px-4 py-3 text-xs text-slate-600">
            <div>
              Showing{' '}
              <span className="font-semibold">
                {(currentPage - 1) * pageSize + 1}
              </span>{' '}
              to{' '}
              <span className="font-semibold">
                {Math.min(currentPage * pageSize, filtered.length)}
              </span>{' '}
              of <span className="font-semibold">{filtered.length}</span> invoices
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="text-slate-500">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* Invoice Print Modal */}
      <InvoicePrintModal
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />

      {returnInvoice && (
        <InvoiceReturnForm invoice={returnInvoice} onClose={() => setReturnInvoice(null)} onSaved={(invoice) => {
          setInvoices((current) => current.map((item) => item.id === invoice.id ? invoice : item));
          setReturnInvoice(null);
        }} />
      )}

      {/* Void Invoice Confirmation Modal */}
      {voidModalOpen && invoiceToVoid && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="void-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setVoidModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2 text-red-600">
                <AlertTriangle className="h-5 w-5" />
                <h2 id="void-modal-title" className="text-base font-bold text-slate-900">
                  Void Invoice {invoiceToVoid.invoiceNumber}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close void invoice modal"
                onClick={() => setVoidModalOpen(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {voidError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                {voidError}
              </div>
            )}

            <form onSubmit={handleConfirmVoid} className="mt-4 space-y-3.5">
              <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Customer:</span>
                  <span className="font-semibold text-slate-800">
                    {invoiceToVoid.customerName}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Grand Total:</span>
                  <span className="font-bold text-red-600">
                    {formatLkr(invoiceToVoid.grandTotalLkr)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Items:</span>
                  <span>{invoiceToVoid.lines.length} line items</span>
                </div>
              </div>

              <div>
                <label htmlFor="void-reason-input" className="block text-xs font-semibold text-slate-700">
                  Reason for Void / Return *
                </label>
                <textarea
                  id="void-reason-input"
                  required
                  rows={2}
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder="e.g. Customer returned incorrect fitment brake pad, counter billing error"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-red-500 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={restoreStock}
                  onChange={(e) => setRestoreStock(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                />
                <span>I checked the returned items and confirmed they can go back into stock</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setVoidModalOpen(false)}
                  className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={voiding}
                  className="rounded-xl bg-red-600 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-red-500 disabled:opacity-50"
                >
                  {voiding ? 'Voiding...' : 'Confirm Void & Return'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Daily Z-Report Modal */}
      {zReportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="z-report-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setZReportModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-3xl bg-white shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-emerald-600" />
                <div>
                  <h2 id="z-report-modal-title" className="text-lg font-bold text-slate-900">
                    Daily Close Z-Report
                  </h2>
                  <p className="text-xs text-slate-500">
                    Day-end revenue, payment audit, and item sales breakdown
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close daily close modal"
                onClick={() => setZReportModalOpen(false)}
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Date Selector Strip */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/60 px-6 py-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-400" />
                <span className="text-xs font-semibold text-slate-700">Target Date:</span>
                <input
                  type="date"
                  value={zReportDate}
                  onChange={(e) => {
                    setZReportDate(e.target.value);
                    fetchZReport(e.target.value);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs focus:border-orange-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 rounded-lg bg-[#08264B] px-3 py-1 text-xs font-semibold text-white shadow-sm hover:bg-[#0c3668]"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Z-Report
              </button>
            </div>

            {/* Report Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {loadingZReport ? (
                <div className="py-12 text-center text-sm text-slate-400">
                  Calculating daily close totals...
                </div>
              ) : !zReport ? (
                <div className="py-12 text-center text-sm text-slate-400">
                  No data available for this date.
                </div>
              ) : (
                <>
                  {/* Summary Cards */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase">
                        Gross Sales
                      </span>
                      <div className="mt-1 text-lg font-bold text-slate-900">
                        Rs. {zReport.grossSalesLkr.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase">
                        Discounts
                      </span>
                      <div className="mt-1 text-lg font-bold text-emerald-700">
                        Rs. {zReport.totalDiscountsLkr.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase">
                        Net Counter Sales
                      </span>
                      <div className="mt-1 text-lg font-black text-slate-900">
                        Rs. {zReport.netSalesLkr.toLocaleString()}
                        {Boolean(zReport.refundsLkr) && <span className="block text-[11px]">Refunds: {formatLkr(zReport.refundsLkr ?? 0)}</span>}
                      </div>
                    </div>
                  </div>

                  {/* Payment Breakdown */}
                  <div>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                      Payment Mode Collection
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="rounded-lg border border-slate-200 p-2.5">
                        <span className="text-[10px] text-slate-400 font-semibold uppercase">
                          Cash
                        </span>
                        <div className="text-sm font-bold text-slate-800">
                          Rs. {zReport.paymentBreakdown.cashLkr.toLocaleString()}
                        </div>
                      </div>
                      <div className="rounded-lg border border-slate-200 p-2.5">
                        <span className="text-[10px] text-slate-400 font-semibold uppercase">
                          Card POS
                        </span>
                        <div className="text-sm font-bold text-slate-800">
                          Rs. {zReport.paymentBreakdown.cardLkr.toLocaleString()}
                        </div>
                      </div>
                      <div className="rounded-lg border border-slate-200 p-2.5">
                        <span className="text-[10px] text-slate-400 font-semibold uppercase">
                          Bank Transfer
                        </span>
                        <div className="text-sm font-bold text-slate-800">
                          Rs. {zReport.paymentBreakdown.bankTransferLkr.toLocaleString()}
                        </div>
                      </div>
                      <div className="rounded-lg border border-slate-200 p-2.5">
                        <span className="text-[10px] text-slate-400 font-semibold uppercase">
                          Garage Credit
                        </span>
                        <div className="text-sm font-bold text-amber-700">
                          Rs. {zReport.paymentBreakdown.creditLkr.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Invoices & Voids Stats */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl border border-slate-200 p-3">
                      <span className="text-slate-500">Active Invoices Issued:</span>
                      <span className="ml-2 font-bold text-slate-900">
                        {zReport.invoiceCount} bills
                      </span>
                    </div>
                    <div className="rounded-xl border border-red-200 bg-red-50/50 p-3">
                      <span className="text-red-700">Voided Invoices:</span>
                      <span className="ml-2 font-bold text-red-800">
                        {zReport.voidedCount} bills (Rs. {zReport.voidedTotalLkr.toLocaleString()})
                      </span>
                    </div>
                  </div>

                  {/* Top Selling Parts */}
                  {zReport.topSellingItems.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                        Top Selling Items Today
                      </h3>
                      <div className="overflow-hidden rounded-xl border border-slate-200">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                            <tr>
                              <th className="px-3 py-2">Part Name & SKU</th>
                              <th className="px-3 py-2 text-center">Qty Sold</th>
                              <th className="px-3 py-2 text-right">Revenue</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {zReport.topSellingItems.map((item, idx) => (
                              <tr key={idx}>
                                <td className="px-3 py-2">
                                  <div className="font-semibold text-slate-800">
                                    {item.partName}
                                  </div>
                                  <div className="font-mono text-[10px] text-slate-400">
                                    {item.sku}
                                  </div>
                                </td>
                                <td className="px-3 py-2 text-center font-bold text-slate-900">
                                  {item.qty}
                                </td>
                                <td className="px-3 py-2 text-right font-bold text-slate-900">
                                  Rs. {item.totalLkr.toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-slate-200 px-6 py-4 flex justify-end">
              <button
                type="button"
                onClick={() => setZReportModalOpen(false)}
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
