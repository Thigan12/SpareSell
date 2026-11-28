'use client';

import * as React from 'react';
import {
  Activity,
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  History,
  RefreshCw,
  Search,
  ShieldCheck,
  Tag,
  User,
  X,
} from 'lucide-react';
import type {
  SuperAdminAuditAction,
  SuperAdminAuditLog,
  SuperAdminEntityType,
  SuperAdminRole,
} from '@sparesell/shared';

const ACTION_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'ALL', label: 'All Audit Actions' },
  { value: 'AUTH_LOGIN', label: 'AUTH: Login' },
  { value: 'CATALOG_PRICE_CHANGE', label: 'CATALOG: Price Change' },
  { value: 'CATALOG_DISCOUNT_CHANGE', label: 'CATALOG: Discount Change' },
  { value: 'CATALOG_PUBLISH_TOGGLE', label: 'CATALOG: Publish / Hide' },
  { value: 'MARGIN_ALERT_RESOLVE', label: 'MARGIN: Alert Resolved' },
  { value: 'BANK_SLIP_APPROVE', label: 'PAYMENT: Bank Slip Approved' },
  { value: 'BANK_SLIP_REJECT', label: 'PAYMENT: Bank Slip Rejected' },
  { value: 'COD_ORDER_CONFIRM', label: 'PAYMENT: COD Confirmed' },
  { value: 'SUB_ORDER_STATUS_UPDATE', label: 'ORDER: Sub-Order Status' },
  { value: 'WAREHOUSE_STOCK_ADJUST', label: 'WAREHOUSE: Stock Adjusted' },
  { value: 'WAREHOUSE_BIN_REASSIGN', label: 'WAREHOUSE: Bin Reassigned' },
  { value: 'DISPATCH_MANIFEST_CREATE', label: 'WAREHOUSE: Manifest Created' },
  { value: 'SYSTEM_SETTINGS_UPDATE', label: 'SETTINGS: System Update' },
];

interface AuditTrailClientProps {
  initialLogs: SuperAdminAuditLog[];
  totalLogs: number;
}

export function AuditTrailClient({ initialLogs, totalLogs }: AuditTrailClientProps) {
  const [logs, setLogs] = React.useState<SuperAdminAuditLog[]>(initialLogs);
  const [total, setTotal] = React.useState(totalLogs);
  const [search, setSearch] = React.useState('');
  const [actionFilter, setActionFilter] = React.useState('ALL');
  const [expandedLogId, setExpandedLogId] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = React.useState(1);
  const pageSize = 15;
  const totalPages = Math.max(1, Math.ceil(logs.length / pageSize));
  const paginatedLogs = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return logs.slice(start, start + pageSize);
  }, [logs, currentPage, pageSize]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, actionFilter]);

  function handleExportAuditCsv() {
    const headers = ['Timestamp', 'ActorId', 'ActorName', 'Role', 'Action', 'EntityType', 'EntityId', 'IP', 'Summary'];
    const rows = logs.map((l) => [
      l.timestamp,
      l.actorId,
      `"${l.actorName.replace(/"/g, '""')}"`,
      l.actorRole,
      l.action,
      l.entityType,
      l.entityId,
      l.ipAddress ?? '',
      `"${l.summary.replace(/"/g, '""')}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `system-audit-log-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  async function fetchLogs() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (actionFilter !== 'ALL') params.set('action', actionFilter);

      const res = await fetch(`/api/v1/audit-logs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs);
        setTotal(data.total);
      }
    } catch {
      // transient ignore
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    const t = setTimeout(() => {
      fetchLogs();
    }, 250);
    return () => clearTimeout(t);
  }, [search, actionFilter]);

  function getRoleBadge(role: SuperAdminRole) {
    switch (role) {
      case 'SUPER_ADMIN':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'FINANCE_AUDITOR':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'CATALOG_CURATOR':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'WAREHOUSE_DISPATCHER':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slateBorder">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-heading font-extrabold text-brandNavy tracking-tight">
              System Audit Log
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-heading font-bold bg-slate-100 text-slate-700 font-mono">
              {total} Log Entries
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Security &amp; operational activity trail capturing actor, role, IP address, timestamp, and field-level diffs
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportAuditCsv}
            className="px-3.5 py-2 rounded-xl border border-slateBorder bg-white hover:bg-slate-50 text-slate-700 font-heading font-bold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => fetchLogs()}
            disabled={loading}
            className="p-2 rounded-xl border border-slateBorder bg-white text-slate-600 hover:text-brandNavy hover:bg-slate-50 transition-colors"
            title="Refresh audit sequence"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by actor name, summary keyword, or entity ID..."
            className="w-full pl-9 pr-3.5 py-1.5 rounded-lg border border-slateBorder text-xs text-slateText focus:outline-none focus:ring-2 focus:ring-brandNavy"
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slateBorder text-xs bg-white text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-brandNavy"
        >
          {ACTION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Audit Log Entries Table */}
      <div className="bg-white rounded-xl border border-slateBorder shadow-card overflow-hidden">
        <div className="overflow-x-auto min-w-full">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slateCanvas border-b border-slateBorder text-[10px] font-heading font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4 w-10"></th>
                <th className="py-3 px-4">Timestamp (UTC / Colombo)</th>
                <th className="py-3 px-4">Actor &amp; Role</th>
                <th className="py-3 px-4">Action Type</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Summary Description</th>
                <th className="py-3 px-4">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedLogs.map((log) => {
                const isExpanded = expandedLogId === log.id;
                const hasDiff = log.diff && Object.keys(log.diff).length > 0;

                return (
                  <React.Fragment key={log.id}>
                    <tr
                      onClick={() => hasDiff && setExpandedLogId(isExpanded ? null : log.id)}
                      className={`transition-colors ${
                        hasDiff ? 'cursor-pointer hover:bg-slate-50' : ''
                      } ${isExpanded ? 'bg-blue-50/40' : ''}`}
                    >
                      <td className="py-3 px-4 text-slate-400">
                        {hasDiff && (
                          <ChevronRight
                            className={`w-4 h-4 transition-transform ${
                              isExpanded ? 'rotate-90 text-brandNavy' : ''
                            }`}
                          />
                        )}
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-heading font-bold text-slate-800 text-xs">
                          {log.actorName}
                        </div>
                        <span
                          className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-bold border mt-0.5 ${getRoleBadge(
                            log.actorRole
                          )}`}
                        >
                          {log.actorRole}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                          {log.action}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                        <span className="font-semibold text-slate-700">{log.entityType}</span>
                        <div className="text-[10px] text-slate-400">{log.entityId}</div>
                      </td>

                      <td className="py-3 px-4 font-medium text-slate-800 text-xs max-w-md">
                        {log.summary}
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                        {log.ipAddress || '127.0.0.1'}
                      </td>
                    </tr>

                    {/* Expandable Field Diff Viewer */}
                    {isExpanded && log.diff && (
                      <tr className="bg-slateCanvas border-b border-slateBorder">
                        <td colSpan={7} className="p-4 pl-12 space-y-2">
                          <div className="font-heading font-bold text-xs text-brandNavy uppercase tracking-wider">
                            Field-Level State Diff:
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-3xl">
                            {Object.entries(log.diff).map(([fieldName, diff]) => (
                              <div
                                key={fieldName}
                                className="p-2.5 rounded-lg border border-slateBorder bg-white font-mono text-[11px] space-y-1"
                              >
                                <div className="font-bold text-slate-700">{fieldName}</div>
                                <div className="text-red-600 bg-red-50 p-1 rounded">
                                  - Before:{' '}
                                  {diff.before !== undefined
                                    ? JSON.stringify(diff.before)
                                    : '<none>'}
                                </div>
                                <div className="text-emerald-700 bg-emerald-50 p-1 rounded">
                                  + After:{' '}
                                  {diff.after !== undefined
                                    ? JSON.stringify(diff.after)
                                    : '<none>'}
                                </div>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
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
                {Math.min((currentPage - 1) * pageSize + 1, logs.length)}-
                {Math.min(currentPage * pageSize, logs.length)}
              </strong>{' '}
              of <strong className="text-slate-700">{logs.length}</strong> entries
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
  );
}
