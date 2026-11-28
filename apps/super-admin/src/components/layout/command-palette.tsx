'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  FileCheck2,
  FileText,
  History,
  Home,
  Layers,
  Search,
  Settings,
  ShoppingBag,
  Store,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import type { SuperAdminRole } from '@sparesell/shared';

interface CommandItem {
  id: string;
  category: 'Navigation' | 'Action' | 'Quick Lookup';
  title: string;
  subtitle: string;
  href: string;
  icon: React.ReactNode;
  allowedRoles: SuperAdminRole[];
  badge?: string;
  badgeColor?: string;
}

const ALL_COMMANDS: CommandItem[] = [
  // Navigation
  {
    id: 'nav-overview',
    category: 'Navigation',
    title: 'Console Overview',
    subtitle: 'Platform GMV, warehouse KPIs & operations summary',
    href: '/overview',
    icon: <Home className="w-4 h-4 text-brandNavy" />,
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR', 'FINANCE_AUDITOR', 'WAREHOUSE_DISPATCHER'],
  },
  {
    id: 'nav-catalog',
    category: 'Navigation',
    title: 'Catalog Curation Workspace',
    subtitle: 'Curate vendor feeds, OEM specs & website listings',
    href: '/catalog',
    icon: <Layers className="w-4 h-4 text-sky-600" />,
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR'],
  },
  {
    id: 'nav-pricing',
    category: 'Navigation',
    title: 'Pricing & Margin Protection',
    subtitle: 'Control website sale prices, discounts & review alerts',
    href: '/pricing-discounts',
    icon: <Tag className="w-4 h-4 text-racingRed" />,
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR'],
    badge: '2 Alerts',
    badgeColor: 'bg-racingRed text-white',
  },
  {
    id: 'nav-payments',
    category: 'Navigation',
    title: 'Bank Slips & COD Queue',
    subtitle: 'Verify customer deposit slips & approve stock release',
    href: '/payments',
    icon: <FileCheck2 className="w-4 h-4 text-amber-600" />,
    allowedRoles: ['SUPER_ADMIN', 'FINANCE_AUDITOR'],
    badge: '3 Pending',
    badgeColor: 'bg-amber-500 text-white',
  },
  {
    id: 'nav-orders',
    category: 'Navigation',
    title: 'Orders & Multi-Merchant Splitting',
    subtitle: 'Manage master customer orders & shop sub-order queues',
    href: '/orders',
    icon: <ShoppingBag className="w-4 h-4 text-emerald-600" />,
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR', 'FINANCE_AUDITOR', 'WAREHOUSE_DISPATCHER'],
  },
  {
    id: 'nav-warehouse',
    category: 'Navigation',
    title: 'Central Warehouse & Dispatch',
    subtitle: 'Orugodawatta central stock, bin locations & courier manifests',
    href: '/warehouse',
    icon: <Boxes className="w-4 h-4 text-purple-600" />,
    allowedRoles: ['SUPER_ADMIN', 'WAREHOUSE_DISPATCHER'],
  },
  {
    id: 'nav-shops',
    category: 'Navigation',
    title: 'Partner Shops Directory',
    subtitle: 'View partner vendors, stock safety buffers & city coverage',
    href: '/shops',
    icon: <Store className="w-4 h-4 text-indigo-600" />,
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR'],
  },
  {
    id: 'nav-audit',
    category: 'Navigation',
    title: 'Cryptographic Audit Trail',
    subtitle: 'Inspect immutable logs of price changes, logins & slip approvals',
    href: '/audit-logs',
    icon: <History className="w-4 h-4 text-slate-700" />,
    allowedRoles: ['SUPER_ADMIN', 'FINANCE_AUDITOR'],
  },
  {
    id: 'nav-settings',
    category: 'Navigation',
    title: 'Platform System Settings',
    subtitle: 'Configure courier SLAs, commission rates & bank accounts',
    href: '/settings',
    icon: <Settings className="w-4 h-4 text-slate-700" />,
    allowedRoles: ['SUPER_ADMIN'],
  },

  // Actions
  {
    id: 'act-margin-alert',
    category: 'Action',
    title: 'Resolve Denso Oil Filter Margin Alert',
    subtitle: 'Partner base price raised to LKR 2,400 (website price LKR 2,200)',
    href: '/pricing-discounts?highlight=prod-denso-oil-01',
    icon: <AlertTriangle className="w-4 h-4 text-racingRed" />,
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR'],
    badge: 'Urgent',
    badgeColor: 'bg-racingRed text-white',
  },
  {
    id: 'act-verify-slip',
    category: 'Action',
    title: 'Verify Commercial Bank Slip #ORD-8891',
    subtitle: 'Customer Kasun Perera transferred LKR 28,450',
    href: '/payments?order=ORD-2026-8891',
    icon: <FileCheck2 className="w-4 h-4 text-emerald-600" />,
    allowedRoles: ['SUPER_ADMIN', 'FINANCE_AUDITOR'],
  },
  {
    id: 'act-dispatch-manifest',
    category: 'Action',
    title: 'Print Today’s Courier Dispatch Manifest',
    subtitle: 'Generate Koombiyo & Domex handover sheets with barcodes',
    href: '/warehouse?action=print-manifest',
    icon: <Truck className="w-4 h-4 text-brandNavy" />,
    allowedRoles: ['SUPER_ADMIN', 'WAREHOUSE_DISPATCHER'],
  },

  // Quick Lookups
  {
    id: 'lookup-order-8891',
    category: 'Quick Lookup',
    title: 'Order ORD-2026-8891 (Multi-Merchant)',
    subtitle: 'Colombo Motors + Central Warehouse &bull; LKR 28,450',
    href: '/orders?search=ORD-2026-8891',
    icon: <FileText className="w-4 h-4 text-slate-500" />,
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR', 'FINANCE_AUDITOR', 'WAREHOUSE_DISPATCHER'],
  },
  {
    id: 'lookup-colombo-motors',
    category: 'Quick Lookup',
    title: 'Colombo Genuine Motors (SHP-01)',
    subtitle: 'Panchikawatta &bull; Active &bull; 84 Stock Items &bull; Buffer 2',
    href: '/shops?id=SHP-01',
    icon: <Store className="w-4 h-4 text-slate-500" />,
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR'],
  },
];

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  userRole: SuperAdminRole;
}

export function CommandPalette({ isOpen, onClose, userRole }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState('');
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Filter commands by role and search query
  const filteredCommands = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_COMMANDS.filter((cmd) => {
      if (!cmd.allowedRoles.includes(userRole)) return false;
      if (!q) return true;
      return (
        cmd.title.toLowerCase().includes(q) ||
        cmd.subtitle.toLowerCase().includes(q) ||
        cmd.category.toLowerCase().includes(q)
      );
    });
  }, [query, userRole]);

  // Reset selected index when query changes
  React.useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Auto focus input when opened
  React.useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  // Global keydown listeners for arrow keys and enter
  React.useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < filteredCommands.length - 1 ? prev + 1 : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev > 0 ? prev - 1 : filteredCommands.length - 1
        );
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selected = filteredCommands[selectedIndex];
        if (selected) {
          router.push(selected.href);
          onClose();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredCommands, selectedIndex, router, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cmd-palette-title"
      className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20 flex items-start justify-center"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-brandNavy/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slateBorder overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-150">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 border-b border-slateBorder bg-slateCanvas/50">
          <Search className="w-5 h-5 text-slate-400 shrink-0 mr-3" />
          <input
            ref={inputRef}
            id="cmd-palette-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search commands, orders, parts, vendor shops, or navigate... (Esc to exit)"
            className="w-full py-4 bg-transparent text-sm text-slateText placeholder:text-slate-400 focus:outline-none font-medium"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 hover:bg-slate-200 rounded-md text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold text-slate-400 bg-slate-200/80 rounded border border-slate-300">
              ESC
            </kbd>
          )}
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-2 divide-y divide-slate-100">
          {filteredCommands.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
              <p className="text-sm font-semibold text-slate-600">No matching commands or resources found</p>
              <p className="text-xs mt-1">Try searching by keyword like &quot;margin&quot;, &quot;slip&quot;, &quot;catalog&quot;, or order &quot;8891&quot;.</p>
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={cmd.id}
                  onClick={() => {
                    router.push(cmd.href);
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-brandNavy text-white shadow-sm'
                      : 'hover:bg-slate-50 text-slateText'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {cmd.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-heading font-semibold text-xs truncate ${
                            isSelected ? 'text-white' : 'text-slateText'
                          }`}
                        >
                          {cmd.title}
                        </span>
                        {cmd.badge && (
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase tracking-wider ${
                              cmd.badgeColor ?? 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {cmd.badge}
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-[11px] truncate mt-0.5 ${
                          isSelected ? 'text-slate-300' : 'text-slate-400'
                        }`}
                      >
                        {cmd.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-4">
                    <span
                      className={`text-[10px] uppercase font-mono tracking-wider font-semibold px-2 py-0.5 rounded ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {cmd.category}
                    </span>
                    <ArrowRight
                      className={`w-3.5 h-3.5 transition-transform ${
                        isSelected ? 'translate-x-1 text-white' : 'text-slate-300'
                      }`}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Navigation Hints */}
        <div className="px-4 py-2.5 bg-slateCanvas border-t border-slateBorder flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-4">
            <span>
              <kbd className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-300 text-slate-700 font-bold mr-1">
                &uarr;
              </kbd>
              <kbd className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-300 text-slate-700 font-bold mr-1">
                &darr;
              </kbd>
              Navigate
            </span>
            <span>
              <kbd className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-300 text-slate-700 font-bold mr-1">
                &crarr;
              </kbd>
              Select
            </span>
          </div>
          <span>Active Role: <strong className="text-brandNavy">{userRole}</strong></span>
        </div>
      </div>
    </div>
  );
}
