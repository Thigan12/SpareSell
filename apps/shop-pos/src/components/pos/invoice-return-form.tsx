'use client';

import { useState, type FormEvent } from 'react';
import { formatLkr, type PosInvoice } from '@sparesell/shared';
import { Button, Input, Textarea } from '@sparesell/ui';

export function InvoiceReturnForm({ invoice, onClose, onSaved }: {
  invoice: PosInvoice;
  onClose: () => void;
  onSaved: (invoice: PosInvoice) => void;
}) {
  const [requestId] = useState(() => crypto.randomUUID());
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [restock, setRestock] = useState<Record<string, boolean>>({});
  const [reason, setReason] = useState('');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<{ fingerprint: string; refundLkr: number }>();
  const [error, setError] = useState('');
  const lines = invoice.lines.map((line) => {
    const returned = invoice.returns?.flatMap((entry) => entry.lines).filter((entry) =>
      entry.stockItemId === line.stockItemId).reduce((sum, entry) => sum + entry.qty, 0) ?? 0;
    return { ...line, remaining: line.qty - returned };
  }).filter((line) => line.remaining > 0);
  const needsReference = invoice.paymentMode === 'CARD' || invoice.paymentMode === 'BANK_TRANSFER';

  const selectedLines = lines.map((line) => ({
    stockItemId: line.stockItemId, qty: Number(quantities[line.stockItemId] ?? 0),
    restock: Boolean(restock[line.stockItemId]),
  })).filter((line) => line.qty > 0);
  const fingerprint = JSON.stringify({ selectedLines, reason });
  const confirmedReview = review?.fingerprint === fingerprint ? review : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const preview = !confirmedReview;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/v1/invoices/${invoice.id}/returns`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId, reason, preview, reference: reference.trim() || undefined,
          lines: selectedLines,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not record return');
      if (preview) setReview({ fingerprint, refundLkr: result.itemReturn.refundLkr });
      else onSaved(result.invoice);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not record return');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="return-invoice-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={submit} className="max-h-[90vh] w-full max-w-xl space-y-3 overflow-auto rounded-xl bg-white p-5">
        <h2 id="return-invoice-title" className="text-lg font-bold">Record item return</h2>
        <p className="text-sm">{invoice.invoiceNumber} · {invoice.paymentMode} · {formatLkr(invoice.grandTotalLkr)}</p>
        <p className="text-xs text-slate-600">Refund values are calculated from the original sale. Restore only items you inspected and can sell again.</p>
        {lines.map((line) => (
          <div className="grid gap-2 rounded border p-2 sm:grid-cols-2" key={line.stockItemId}>
            <p className="text-sm font-semibold sm:col-span-2">{line.partName} · {line.sku}</p>
            <Input label={`Return quantity (up to ${line.remaining})`} type="number" min={0} max={line.remaining}
              value={quantities[line.stockItemId] ?? '0'} onChange={(event) =>
                setQuantities((current) => ({ ...current, [line.stockItemId]: event.target.value }))} />
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={Boolean(restock[line.stockItemId])} onChange={(event) =>
                setRestock((current) => ({ ...current, [line.stockItemId]: event.target.checked }))} /> Inspected and restockable
            </label>
          </div>
        ))}
        <Textarea label="Return reason" value={reason} onChange={(event) => setReason(event.target.value)} rows={2} required minLength={5} maxLength={300} />
        {confirmedReview && <p className="text-sm font-semibold">Original-method refund: {formatLkr(confirmedReview.refundLkr)}</p>}
        {needsReference && confirmedReview && <Input label="Completed refund reference" value={reference} onChange={(event) =>
          setReference(event.target.value)} minLength={3} maxLength={100} required />}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Close</Button>
          <Button type="submit" variant="primary" disabled={busy || !Object.values(quantities).some((value) => Number(value) > 0)}>{confirmedReview ? 'Record return' : 'Review refund'}</Button>
        </div>
      </form>
    </div>
  );
}
