'use client';

import * as React from 'react';
import {
  Banknote,
  Building,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  X,
  Zap,
} from 'lucide-react';
import {
  formatLkr,
  type SuperAdminSessionUser,
} from '@sparesell/shared';
import type { PartnerShopSettlement } from '@/server/services/settlement-service';

interface SettlementSummary {
  totalPendingPayoutLkr: number;
  totalGrossPayoutLkr: number;
  totalDeductionsLkr: number;
  totalFulfilledOrdersCount: number;
  pendingShopsCount: number;
}

interface ShopsSettlementsClientProps {
  initialSettlements: PartnerShopSettlement[];
  initialSummary: SettlementSummary;
  currentUserRole: string;
}

export function ShopsSettlementsClient({
  initialSettlements,
  initialSummary,
  currentUserRole,
}: ShopsSettlementsClientProps) {
  const [settlements, setSettlements] = React.useState<PartnerShopSettlement[]>(initialSettlements);
  const [summary, setSummary] = React.useState<SettlementSummary>(initialSummary);
  const [search, setSearch] = React.useState('');
  const [batchId, setBatchId] = React.useState('');
  const [bankReference, setBankReference] = React.useState('');
  const [executing, setExecuting] = React.useState(false);
  const [showConfirmModal, setShowConfirmModal] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; message: string } | null>(null);

  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && showConfirmModal) {
        setShowConfirmModal(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showConfirmModal]);

  async function handleExportCsv() {
    try {
      const response = await fetch('/api/v1/settlements/export-csv');
      if (!response.ok) throw new Error('Settlement export failed');
      const exportedId = response.headers.get('X-Batch-Id');
      if (!exportedId || response.headers.get('X-Records-Count') === '0') {
        throw new Error('There are no pending settlements to export');
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = `sparesell_settlement_batch_${exportedId}.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBatchId(exportedId);
    } catch (error) {
      setFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Settlement export failed' });
    }
  }

  async function handleConfirmExecutePayout() {
    setShowConfirmModal(false);
    setExecuting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/settlements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchId, bankReference }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Payout execution failed');

      setFeedback({
        type: 'success',
        message: `Recorded Rs. ${data.totalPaidLkr?.toLocaleString()} in confirmed transfers across ${data.settledCount} partner shops.`,
      });

      setBatchId('');
      setBankReference('');

      // Refresh
      const sRes = await fetch('/api/v1/settlements');
      if (sRes.ok) {
        const sData = await sRes.json();
        setSettlements(sData.settlements);
        setSummary(sData.summary);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message ?? 'Execution error' });
    } finally {
      setExecuting(false);
    }
  }

  const filteredSettlements = React.useMemo(() => {
    if (!search.trim()) return settlements;
    const q = search.trim().toLowerCase();
    return settlements.filter(
      (s) =>
        s.shopName.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.bankName.toLowerCase().includes(q) ||
        s.bankAccountNumber.includes(q)
    );
  }, [settlements, search]);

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
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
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
              Partner Shops &amp; Financial Settlements
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-heading font-bold bg-emerald-100 text-emerald-800">
              Fortnightly Ledger
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Partner base payouts ledger, return deductions, and corporate bank batch file exports
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl border border-slateBorder bg-white hover:bg-slate-50 text-slate-700 font-heading font-bold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export Bank Batch CSV</span>
          </button>

          {currentUserRole === 'SUPER_ADMIN' && summary.pendingShopsCount > 0 && (
            <button
              type="button"
              disabled={executing}
              onClick={() => setShowConfirmModal(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-bold text-xs transition-all shadow-md disabled:opacity-50 flex items-center gap-1.5"
            >
              <Banknote className="w-3.5 h-3.5 text-emerald-200" />
              <span>Authorize Payout ({formatLkr(summary.totalPendingPayoutLkr)})</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-emerald-300 bg-emerald-50/40 shadow-card">
          <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-emerald-700">
            Total Payouts Due
          </span>
          <div className="text-2xl sm:text-3xl font-heading font-black text-emerald-800 mt-0.5">
            {formatLkr(summary.totalPendingPayoutLkr)}
          </div>
          <p className="text-[11px] text-emerald-600 mt-1">{summary.pendingShopsCount} shops awaiting settlement</p>
        </div>

        <div className="p-4 rounded-xl border border-slateBorder bg-white shadow-card">
          <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-slate-500">
            Gross Base Payout
          </span>
          <div className="text-2xl sm:text-3xl font-heading font-black text-brandNavy mt-0.5">
            {formatLkr(summary.totalGrossPayoutLkr)}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">{summary.totalFulfilledOrdersCount} fulfilled order lines</p>
        </div>

        <div className="p-4 rounded-xl border border-red-200 bg-red-50/30 shadow-card">
          <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-red-700">
            Return Deductions
          </span>
          <div className="text-2xl sm:text-3xl font-heading font-black text-racingRed mt-0.5">
            -{formatLkr(summary.totalDeductionsLkr)}
          </div>
          <p className="text-[11px] text-red-600 mt-1">Returned/Damaged items</p>
        </div>

        <div className="p-4 rounded-xl border border-slateBorder bg-white shadow-card">
          <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-slate-500">
            Settlement Frequency
          </span>
          <div className="text-2xl sm:text-3xl font-heading font-black text-slate-800 mt-0.5">
            Bi-Weekly
          </div>
          <p className="text-[11px] text-slate-400 mt-1">1st &amp; 15th of each month</p>
        </div>
      </div>

      {/* Settlements Table */}
      <div className="bg-white rounded-xl border border-slateBorder shadow-card overflow-hidden">
        <div className="p-3 border-b border-slateBorder bg-slateCanvas/50">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search partner shop, bank, or city..."
              className="w-full pl-9 pr-3.5 py-1.5 rounded-lg border border-slateBorder text-xs text-slateText focus:outline-none focus:ring-2 focus:ring-brandNavy"
            />
          </div>
        </div>

        <div className="overflow-x-auto min-w-full">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slateCanvas border-b border-slateBorder text-[10px] font-heading font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">Partner Merchant</th>
                <th className="py-3 px-4">Bank Account Details</th>
                <th className="py-3 px-4 text-center">Orders Fulfilled</th>
                <th className="py-3 px-4">Gross Payout</th>
                <th className="py-3 px-4">Deductions</th>
                <th className="py-3 px-4">Net Settlement</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSettlements.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-heading font-bold text-brandNavy text-xs">
                      {s.shopName}
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>{s.city}</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-700 text-xs">
                      {s.bankName}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      Acc: <strong className="text-slate-700">{s.bankAccountNumber}</strong> &bull; Branch: {s.branchName} ({s.branchCode})
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-800">
                    {s.fulfilledOrdersCount}
                  </td>

                  <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">
                    {formatLkr(s.grossBasePayoutLkr)}
                  </td>

                  <td className="py-3.5 px-4 font-mono text-red-600">
                    {s.returnsDeductionsLkr > 0 ? `-${formatLkr(s.returnsDeductionsLkr)}` : '0'}
                  </td>

                  <td className="py-3.5 px-4 font-mono font-black text-brandNavy text-sm">
                    {formatLkr(s.netPayoutLkr)}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    {s.status === 'PENDING_PAYOUT' ? (
                      <span className="inline-block px-2.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                        PENDING BATCH
                      </span>
                    ) : (
                      <span className="inline-block px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        SETTLED
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CONFIRMATION MODAL */}
      {showConfirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowConfirmModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slateBorder shadow-modal w-full max-w-md overflow-hidden animate-scaleUp"
          >
            <div className="px-6 py-4 bg-brandNavy text-white flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-base">
                  Authorize Partner Settlement Batch
                </h3>
                <p className="text-xs text-blue-200">
                  Direct Bank Wire Disbursement
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-slateCanvas border border-slateBorder space-y-2">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Total Pending Payout:</span>
                  <span className="font-mono font-black text-brandNavy text-base">
                    {formatLkr(summary.totalPendingPayoutLkr)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Eligible Partner Shops:</span>
                  <span className="font-bold text-slate-800">
                    {summary.pendingShopsCount} Shops
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Fulfilled Order Lines:</span>
                  <span className="font-bold text-slate-800">
                    {summary.totalFulfilledOrdersCount} Lines
                  </span>
                </div>
              </div>

              <label className="block text-xs text-slate-600">
                Bank confirmation reference
                <input className="mt-1 block w-full rounded border p-2"
                  maxLength={100} value={bankReference} onChange={(event) => setBankReference(event.target.value)} />
              </label>
              <p className="text-xs text-slate-600">
                {batchId ? `Confirm after the bank completes export batch ${batchId}.` : 'Export the settlement CSV first.'}
              </p>

              <div className="pt-3 border-t border-slateBorder flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="px-4 py-2 rounded-lg border border-slateBorder text-xs font-heading font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={executing || !batchId || !bankReference.trim()}
                  onClick={handleConfirmExecutePayout}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-heading font-bold transition-all shadow-md disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Banknote className="w-4 h-4 text-emerald-200" />
                  <span>{executing ? 'Recording...' : 'Record Bank Confirmation'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
