'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, Receipt, FileText, X } from 'lucide-react';
import { formatLkr, type PosInvoice, type PrintFormat } from '@sparesell/shared';

interface InvoicePrintModalProps {
  invoice: PosInvoice | null;
  onClose: () => void;
  autoPrint?: boolean;
}

export function InvoicePrintModal({ invoice, onClose, autoPrint }: InvoicePrintModalProps) {
  const [format, setFormat] = useState<PrintFormat>('THERMAL_80MM');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && invoice) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [invoice, onClose]);

  useEffect(() => {
    if (invoice) {
      setFormat(invoice.printFormat);
      document.body.dataset.printingInvoice = 'true';
      if (autoPrint) {
        const timer = setTimeout(() => {
          window.print();
        }, 500);
        return () => clearTimeout(timer);
      }
    } else {
      delete document.body.dataset.printingInvoice;
    }
    return () => {
      delete document.body.dataset.printingInvoice;
    };
  }, [invoice, autoPrint]);

  if (!mounted || !invoice) return null;

  const formattedDate = new Date(invoice.createdAt).toLocaleString('en-LK', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="print-modal-wrapper fixed inset-0 z-[100] flex items-center justify-center bg-[#08264B]/70 p-3 sm:p-6 overflow-y-auto"
    >
      <div className="print-modal-card w-full max-w-4xl rounded-2xl bg-white shadow-2xl border border-[#E5E7EB] overflow-hidden my-auto">
        {/* Toolbar (hidden during print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#E6F0FF]/60 px-5 py-3.5">
          <div>
            <h2 id="invoice-preview-title" className="font-heading text-base font-bold text-[#08264B]">
              Invoice Ready: {invoice.invoiceNumber}
            </h2>
            <p className="text-xs text-[#6B7280]">
              Switch between 80mm Thermal POS Receipt and Formal A4 Tax Invoice
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-[#E5E7EB] bg-white p-1">
              <button
                type="button"
                onClick={() => setFormat('THERMAL_80MM')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  format === 'THERMAL_80MM'
                    ? 'bg-[#08264B] text-white'
                    : 'text-[#6B7280] hover:text-[#08264B]'
                }`}
              >
                <Receipt className="h-3.5 w-3.5" />
                <span>80mm Thermal</span>
              </button>
              <button
                type="button"
                onClick={() => setFormat('A4_FORMAL')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  format === 'A4_FORMAL'
                    ? 'bg-[#08264B] text-white'
                    : 'text-[#6B7280] hover:text-[#08264B]'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>A4 Invoice</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EF1717] px-4 py-2 font-heading text-xs font-bold text-white hover:bg-[#D61212]"
            >
              <Printer className="h-4 w-4" />
              <span>Print {format === 'THERMAL_80MM' ? '80mm' : 'A4'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice preview"
              className="rounded-full border border-[#E5E7EB] bg-white p-2 text-[#6B7280] hover:text-[#08264B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Area */}
        <div className="max-h-[75vh] overflow-y-auto bg-slate-100/70 p-4 sm:p-6">
          {format === 'THERMAL_80MM' ? (
            <div className="print-80mm mx-auto w-[300px] rounded-lg border border-[#E5E7EB] bg-white p-4 font-mono text-[11px] leading-snug text-slate-900 shadow-sm">
              <div className="text-center border-b border-dashed border-slate-400 pb-2.5">
                <p className="text-sm font-bold uppercase tracking-wide">
                  {invoice.shopName}
                </p>
                <p>{invoice.shopAddress}</p>
                <p>Tel: {invoice.shopPhone}</p>
                <p>BR: {invoice.shopBrNumber}</p>
                <p className="mt-1 text-[10px] font-semibold">
                  SPARESELL VERIFIED PARTNER POS
                </p>
              </div>

              <div className="border-b border-dashed border-slate-400 py-2 space-y-0.5">
                <div className="flex justify-between">
                  <span>INV #:</span>
                  <span className="font-bold">{invoice.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>DATE:</span>
                  <span>{formattedDate}</span>
                </div>
                <div className="flex justify-between">
                  <span>CASHIER:</span>
                  <span>{invoice.cashierName}</span>
                </div>
                <div className="flex justify-between">
                  <span>CUSTOMER:</span>
                  <span className="truncate max-w-[165px]">
                    {invoice.customerName}
                  </span>
                </div>
                {invoice.vehicleReg && (
                  <div className="flex justify-between">
                    <span>VEHICLE:</span>
                    <span className="font-bold">{invoice.vehicleReg}</span>
                  </div>
                )}
              </div>

              <div className="border-b border-dashed border-slate-400 py-2">
                <div className="flex justify-between font-bold pb-1 border-b border-slate-200">
                  <span>ITEM / SKU</span>
                  <span>AMOUNT</span>
                </div>
                <div className="mt-1.5 space-y-2">
                  {invoice.lines.map((line) => (
                    <div key={line.stockItemId}>
                      <p className="font-semibold break-words">
                        {line.partName}
                      </p>
                      <div className="flex justify-between text-[10px] text-slate-700">
                        <span>
                          {line.sku} | {line.qty} x{' '}
                          {line.unitPriceLkr.toLocaleString('en-LK')}
                        </span>
                        <span className="font-bold text-slate-900">
                          {line.lineTotalLkr.toLocaleString('en-LK')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-b border-dashed border-slate-400 py-2 space-y-1">
                <div className="flex justify-between">
                  <span>SUBTOTAL:</span>
                  <span>{formatLkr(invoice.subtotalLkr)}</span>
                </div>
                {invoice.discountLkr > 0 && (
                  <div className="flex justify-between">
                    <span>DISCOUNT:</span>
                    <span>-{formatLkr(invoice.discountLkr)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs font-bold pt-1 border-t border-slate-300">
                  <span>GRAND TOTAL:</span>
                  <span>{formatLkr(invoice.grandTotalLkr)}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span>PAYMENT MODE:</span>
                  <span className="font-bold">{invoice.paymentMode}</span>
                </div>
                {invoice.amountTenderedLkr !== undefined && (
                  <>
                    <div className="flex justify-between">
                      <span>TENDERED:</span>
                      <span>{formatLkr(invoice.amountTenderedLkr)}</span>
                    </div>
                    <div className="flex justify-between font-bold">
                      <span>CHANGE DUE:</span>
                      <span>{formatLkr(invoice.changeDueLkr ?? 0)}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="pt-2.5 text-center text-[10px] space-y-0.5">
                <p className="font-bold">GENUINE PARTS. SMART PRICES.</p>
                <p>Exchange within 7 days in unused box with receipt.</p>
                <p>Electrical parts carry manufacturer terms only.</p>
              </div>
            </div>
          ) : (
            <div className="print-a4 mx-auto max-w-[780px] rounded-xl border border-[#E5E7EB] bg-white p-6 sm:p-8 text-xs text-[#08264B] shadow-sm">
              {/* Formal A4 Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#08264B] pb-5">
                <div className="flex items-start gap-3">
                  <img
                    src="/brand/sparesell-emblem-navy.webp"
                    alt="SpareSell"
                    className="h-12 w-12 rounded-lg border border-[#E5E7EB] p-1 object-contain"
                  />
                  <div>
                    <h3 className="font-heading text-lg font-extrabold text-[#08264B]">
                      {invoice.shopName}
                    </h3>
                    <p className="text-[#6B7280]">{invoice.shopAddress}</p>
                    <p className="text-[#6B7280]">
                      Tel: {invoice.shopPhone} · BR No: {invoice.shopBrNumber}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="inline-block rounded-md bg-[#08264B] px-3 py-1 font-heading text-xs font-bold uppercase tracking-wider text-white">
                    Counter Tax Invoice
                  </span>
                  <p className="mt-2 font-heading text-sm font-bold text-[#08264B]">
                    {invoice.invoiceNumber}
                  </p>
                  <p className="text-[#6B7280]">Issued: {formattedDate}</p>
                  <p className="text-[#6B7280]">Shop ID: {invoice.shopId}</p>
                </div>
              </div>

              {/* Customer & Vehicle Details */}
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-[#E6F0FF]/50 border border-[#E5E7EB] p-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Billed To (Walk-In Counter)
                  </p>
                  <p className="mt-1 font-heading text-sm font-bold text-[#08264B]">
                    {invoice.customerName}
                  </p>
                  {invoice.customerPhone && (
                    <p className="text-[#6B7280]">Phone: {invoice.customerPhone}</p>
                  )}
                </div>
                <div className="sm:text-right">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Service / Dispatch Details
                  </p>
                  <p className="mt-1 font-semibold text-[#08264B]">
                    Vehicle Reg: {invoice.vehicleReg || 'Counter Walk-In'}
                  </p>
                  <p className="text-[#6B7280]">
                    Cashier: {invoice.cashierName} · Payment: {invoice.paymentMode}
                  </p>
                </div>
              </div>

              {/* Items Table */}
              <table className="mt-6 w-full border-collapse text-left">
                <thead>
                  <tr className="border-b-2 border-[#08264B] bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-[#08264B]">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">SKU</th>
                    <th className="py-2.5 px-3">Spare Part Description</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Unit Price (LKR)</th>
                    <th className="py-2.5 px-3 text-right">Amount (LKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {invoice.lines.map((line, idx) => (
                    <tr key={line.stockItemId}>
                      <td className="py-2.5 px-3 text-[#6B7280]">{idx + 1}</td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-[#08264B]">
                        {line.sku}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-[#08264B]">
                        {line.partName}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold">
                        {line.qty}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {formatLkr(line.unitPriceLkr)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold">
                        {formatLkr(line.lineTotalLkr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals Summary */}
              <div className="mt-6 flex justify-end">
                <div className="w-full max-w-xs space-y-2 rounded-xl border border-[#E5E7EB] p-4">
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Subtotal</span>
                    <span>{formatLkr(invoice.subtotalLkr)}</span>
                  </div>
                  <div className="flex justify-between text-[#6B7280]">
                    <span>Counter Discount</span>
                    <span>-{formatLkr(invoice.discountLkr)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#E5E7EB] pt-2 font-heading text-sm font-extrabold text-[#08264B]">
                    <span>Grand Total</span>
                    <span>{formatLkr(invoice.grandTotalLkr)}</span>
                  </div>
                  {invoice.amountTenderedLkr !== undefined && (
                    <div className="flex justify-between text-[11px] text-[#6B7280] pt-1">
                      <span>
                        Cash Tendered: {formatLkr(invoice.amountTenderedLkr)}
                      </span>
                      <span>
                        Change: {formatLkr(invoice.changeDueLkr ?? 0)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Signatures */}
              <div className="mt-10 grid grid-cols-2 gap-8 border-t border-[#E5E7EB] pt-6 text-[11px] text-[#6B7280]">
                <div>
                  <p className="font-semibold text-[#08264B]">
                    SpareSell Partner Warranty Notice
                  </p>
                  <p className="mt-1">
                    All mechanical parts are covered against manufacturing defects within 7 days of invoice date with original packaging.
                  </p>
                </div>
                <div className="flex items-end justify-end gap-8">
                  <div className="text-center">
                    <div className="h-8 w-36 border-b border-slate-400" />
                    <p className="mt-1 font-semibold">Customer Signature</p>
                  </div>
                  <div className="text-center">
                    <div className="h-8 w-36 border-b border-slate-400" />
                    <p className="mt-1 font-semibold">Authorized Counter Stamp</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
