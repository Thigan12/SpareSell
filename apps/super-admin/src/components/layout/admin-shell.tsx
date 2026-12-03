'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Boxes,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  FileText,
  History,
  Home,
  Layers,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { CommandPalette } from './command-palette';
import { NotificationHub } from './notification-hub';
import type { SuperAdminRole, SuperAdminSessionUser } from '@sparesell/shared';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  allowedRoles: SuperAdminRole[];
  badgeKey?: 'marginAlerts' | 'pendingSlips' | 'activeOrders';
  badgeType?: 'danger' | 'warning' | 'info';
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Overview',
    href: '/overview',
    icon: <Home className="w-5 h-5" />,
    allowedRoles: [
      'SUPER_ADMIN',
      'CATALOG_CURATOR',
      'FINANCE_AUDITOR',
      'WAREHOUSE_DISPATCHER',
    ],
  },
  {
    label: 'Catalog Curation',
    href: '/catalog',
    icon: <Layers className="w-5 h-5" />,
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR'],
  },
  {
    label: 'Pricing & Margins',
    href: '/pricing-discounts',
    icon: <Tag className="w-5 h-5" />,
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR'],
    badgeKey: 'marginAlerts',
    badgeType: 'danger',
  },
  {
    label: 'Bank Slips & COD',
    href: '/payments',
    icon: <FileCheck2 className="w-5 h-5" />,
    allowedRoles: ['SUPER_ADMIN', 'FINANCE_AUDITOR'],
    badgeKey: 'pendingSlips',
    badgeType: 'warning',
  },
  {
    label: 'Orders & Fulfillment',
    href: '/orders',
    icon: <ShoppingBag className="w-5 h-5" />,
    allowedRoles: [
      'SUPER_ADMIN',
      'CATALOG_CURATOR',
      'FINANCE_AUDITOR',
      'WAREHOUSE_DISPATCHER',
    ],
    badgeKey: 'activeOrders',
    badgeType: 'info',
  },
  {
    label: 'Central Warehouse',
    href: '/warehouse',
    icon: <Boxes className="w-5 h-5" />,
    allowedRoles: ['SUPER_ADMIN', 'WAREHOUSE_DISPATCHER'],
  },
  {
    label: 'Partner Shops',
    href: '/shops',
    icon: <Store className="w-5 h-5" />,
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR', 'FINANCE_AUDITOR'],
  },
  {
    label: 'Support Cases',
    href: '/support-cases',
    icon: <FileText className="w-5 h-5" />,
    allowedRoles: ['SUPER_ADMIN'],
  },
  {
    label: 'System Audit Log',
    href: '/audit-logs',
    icon: <History className="w-5 h-5" />,
    allowedRoles: ['SUPER_ADMIN', 'FINANCE_AUDITOR'],
  },
];

const ROLE_STYLES: Record<
  SuperAdminRole,
  { label: string; badge: string; bg: string }
> = {
  SUPER_ADMIN: {
    label: 'Super Admin',
    badge: 'SUPER ADMIN',
    bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  CATALOG_CURATOR: {
    label: 'Catalog Curator',
    badge: 'CURATOR',
    bg: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  },
  FINANCE_AUDITOR: {
    label: 'Finance Auditor',
    badge: 'FINANCE',
    bg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  WAREHOUSE_DISPATCHER: {
    label: 'Warehouse Dispatcher',
    badge: 'DISPATCH',
    bg: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  },
};

interface AdminShellProps {
  user: SuperAdminSessionUser;
  children: React.ReactNode;
}

export function AdminShell({ user, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  // Desktop sidebar collapsed state
  const [collapsed, setCollapsed] = React.useState(false);
  // Mobile / Tablet drawer open state
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);
  // Command palette modal open state
  const [paletteOpen, setPaletteOpen] = React.useState(false);

  // Dynamic live badge counters
  const [badgeCounts, setBadgeCounts] = React.useState<{
    marginAlerts?: number;
    pendingSlips?: number;
    activeOrders?: number;
  }>({});

  React.useEffect(() => {
    let cancelled = false;
    async function loadBadges() {
      try {
        const res = await fetch('/api/v1/overview/summary');
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && data.metrics) {
            setBadgeCounts({
              marginAlerts: data.metrics.marginAlertsCount,
              pendingSlips: data.metrics.pendingSlipsCount,
              activeOrders: data.metrics.activeOrdersCount,
            });
          }
        }
      } catch {}
    }
    loadBadges();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  function getBadgeText(item: NavItem): string | null {
    if (!item.badgeKey) return null;
    const count = badgeCounts[item.badgeKey];
    if (typeof count !== 'number' || count <= 0) return null;
    if (item.badgeKey === 'marginAlerts') return `${count} Alert${count > 1 ? 's' : ''}`;
    if (item.badgeKey === 'pendingSlips') return `${count} Pending`;
    if (item.badgeKey === 'activeOrders') return `${count} Active`;
    return String(count);
  }

  // Close mobile drawer on route change
  React.useEffect(() => {
    setMobileDrawerOpen(false);
  }, [pathname]);

  // Global keyboard shortcut for Command Palette (Cmd+K / Ctrl+K)
  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const allowedNav = NAV_ITEMS.filter((item) =>
    item.allowedRoles.includes(user.role)
  );

  async function handleLogout() {
    try {
      await fetch('/api/v1/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch {
      router.push('/login');
    }
  }

  const roleMeta = ROLE_STYLES[user.role] ?? ROLE_STYLES.SUPER_ADMIN;

  return (
    <div className="min-h-screen flex bg-slateCanvas text-slateText">
      {/* Command Palette Modal */}
      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        userRole={user.role}
      />

      {/* Mobile / Tablet Drawer Backdrop */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
          className="fixed inset-0 z-40 lg:hidden"
        >
          <div
            className="fixed inset-0 bg-brandNavy/80 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 max-w-xs w-full bg-brandNavy text-white z-50 flex flex-col justify-between shadow-2xl">
            <div>
              {/* Mobile Drawer Header */}
              <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800 bg-brandNavyDark">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-racingRed flex items-center justify-center font-heading font-black text-white text-base">
                    S
                  </div>
                  <div>
                    <span className="font-heading font-extrabold text-sm tracking-wide uppercase text-white">
                      SpareSell
                    </span>
                    <span className="ml-1.5 text-[9px] bg-racingRed text-white px-1.5 py-0.2 rounded font-bold">
                      ADMIN
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile Staff Profile */}
              <div className="p-4 mx-3 my-3 bg-brandNavyDark/80 rounded-xl border border-slate-700/60">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-slate-700 text-white flex items-center justify-center font-heading font-bold text-xs">
                    {user.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading font-semibold text-xs text-white truncate">
                      {user.name}
                    </p>
                    <span
                      className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded border mt-0.5 ${roleMeta.bg}`}
                    >
                      {roleMeta.badge}
                    </span>
                  </div>
                </div>
              </div>

              {/* Mobile Nav Links */}
              <nav className="px-3 space-y-1">
                {allowedNav.map((item) => {
                  const isActive = pathname === item.href;
                  const badgeText = getBadgeText(item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-heading font-semibold transition-colors ${
                        isActive
                          ? 'bg-racingRed text-white shadow-md'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={isActive ? 'text-white' : 'text-slate-400'}>
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </div>
                      {badgeText && (
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                            item.badgeType === 'danger'
                              ? 'bg-racingRedLight text-racingRed'
                              : item.badgeType === 'warning'
                              ? 'bg-amber-400/20 text-amber-300'
                              : 'bg-sky-400/20 text-sky-300'
                          }`}
                        >
                          {badgeText}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Mobile Drawer Logout */}
            <div className="p-4 border-t border-slate-800 bg-brandNavyDark">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-heading font-semibold text-white bg-racingRed hover:bg-racingRedHover rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out Console</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Fixed Sidebar (#08264B) */}
      <aside
        className={`hidden lg:flex flex-col justify-between bg-brandNavy text-white flex-shrink-0 border-r border-slate-800 shadow-xl z-20 transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div>
          {/* Header Brand Crest */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80 bg-brandNavyDark">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-racingRed flex items-center justify-center font-heading font-black text-white text-base shadow-md shadow-racingRed/30 shrink-0">
                S
              </div>
              {!collapsed && (
                <div className="truncate">
                  <div className="font-heading font-extrabold text-sm tracking-wide uppercase text-white flex items-center gap-1.5">
                    <span>SpareSell</span>
                    <span className="text-[10px] bg-racingRed text-white px-1.5 py-0.2 rounded font-bold">
                      ADMIN
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-medium truncate">
                    Central Console &bull; LK
                  </p>
                </div>
              )}
            </div>

            {/* Collapse/Expand Toggle Button */}
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* User Profile Tile */}
          <div className="p-3 mx-2 my-3 bg-brandNavyDark/60 rounded-xl border border-slate-700/60 overflow-hidden">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-slate-700 text-white flex items-center justify-center font-heading font-bold text-xs shrink-0">
                {user.name.slice(0, 2).toUpperCase()}
              </div>
              {!collapsed && (
                <div className="overflow-hidden min-w-0">
                  <div className="font-heading font-semibold text-xs text-white truncate">
                    {user.name}
                  </div>
                  <div
                    className={`mt-0.5 inline-block text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 rounded border truncate ${roleMeta.bg}`}
                  >
                    {roleMeta.badge}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="px-2 space-y-1">
            {allowedNav.map((item) => {
              const isActive = pathname === item.href;
              const badgeText = getBadgeText(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? (badgeText ? `${item.label} (${badgeText})` : item.label) : undefined}
                  className={`relative flex items-center justify-between rounded-xl text-xs font-heading font-medium transition-all group ${
                    collapsed ? 'p-3 justify-center' : 'px-3 py-2.5'
                  } ${
                    isActive
                      ? 'bg-racingRed text-white shadow-md font-bold'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`transition-colors shrink-0 ${
                        isActive
                          ? 'text-white'
                          : 'text-slate-400 group-hover:text-racingRed'
                      }`}
                    >
                      {item.icon}
                    </span>
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </div>

                  {!collapsed && badgeText && (
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-white text-racingRed'
                          : item.badgeType === 'danger'
                          ? 'bg-racingRed/20 text-racingRed border border-racingRed/40'
                          : item.badgeType === 'warning'
                          ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                          : 'bg-sky-400/20 text-sky-300 border border-sky-400/40'
                      }`}
                    >
                      {badgeText}
                    </span>
                  )}

                  {collapsed && badgeText && (
                    <span
                      className={`absolute top-2 right-2 w-2 h-2 rounded-full ring-2 ring-brandNavy ${
                        item.badgeType === 'danger'
                          ? 'bg-racingRed'
                          : item.badgeType === 'warning'
                          ? 'bg-amber-400'
                          : 'bg-sky-400'
                      }`}
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Desktop Sidebar Footer */}
        <div className="p-3 border-t border-slate-800 bg-brandNavyDark">
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Sign Out' : undefined}
            className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-heading font-semibold text-slate-300 hover:text-white bg-white/5 hover:bg-racingRed transition-all ${
              collapsed ? 'px-1' : 'px-3'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out Console</span>}
          </button>
          {!collapsed && (
            <div className="mt-2 text-center text-[10px] text-slate-500 truncate">
              Node: LK-WEST-CMB &bull; v1.0.0
            </div>
          )}
        </div>
      </aside>

      {/* Main Workspace Area (#FFFFFF / #F8FAFC) */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Global Top Bar */}
        <header className="h-16 bg-white border-b border-slateBorder px-4 sm:px-6 flex items-center justify-between shadow-sm z-10 sticky top-0">
          <div className="flex items-center gap-3">
            {/* Hamburger Button for Mobile / Tablet */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 -ml-2 rounded-lg text-slate-600 hover:text-brandNavy hover:bg-slate-100 lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Quick Search Bar Trigger (Cmd+K) */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slateBorder bg-slateCanvas hover:bg-slate-100 text-slate-500 hover:text-slate-800 text-xs font-medium transition-colors shadow-sm"
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Quick command search...</span>
              <span className="sm:hidden">Search...</span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-bold bg-white text-slate-400 rounded border border-slate-300 shadow-2xs">
                <span>⌘</span>
                <span>K</span>
              </kbd>
            </button>
          </div>

          {/* Right Header Status Indicators & Profile */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Warehouse Operational Status Pill */}
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-600 bg-slateCanvas px-3 py-1.5 rounded-lg border border-slateBorder">
              <Truck className="w-3.5 h-3.5 text-brandNavy" />
              <span>
                Orugodawatta Hub: <strong className="text-emerald-600 font-bold">Active</strong>
              </span>
            </div>

            {/* Notification Hub Popover */}
            <NotificationHub />

            {/* Staff Role Pill */}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200 text-xs">
              <div className="text-right">
                <p className="font-heading font-bold text-brandNavy text-xs leading-none">
                  {user.name}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">{roleMeta.label}</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-brandNavy text-white flex items-center justify-center font-heading font-bold text-xs shadow-sm">
                {user.name.slice(0, 2).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Workspace */}
        <main className="p-4 sm:p-6 lg:p-8 flex-1 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
