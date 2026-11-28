'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Boxes,
  Contact2,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  ReceiptText,
  ScanBarcode,
  Settings,
  Store,
  X,
} from 'lucide-react';
import type { ShopProfile, ShopSessionUser } from '@sparesell/shared';

interface DashboardShellProps {
  session: ShopSessionUser;
  shop: ShopProfile;
  pendingOnlineCount: number;
  lowStockCount: number;
  children: React.ReactNode;
}

export function DashboardShell({
  session,
  shop,
  pendingOnlineCount,
  lowStockCount,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // 5 streamlined primary navigation tabs
  const navItems = [
    {
      href: '/overview',
      label: 'Overview',
      icon: LayoutDashboard,
    },
    {
      href: '/pos-billing',
      label: 'POS Billing',
      icon: ScanBarcode,
      highlight: true,
    },
    {
      href: '/stock',
      label: 'Stock & Arrivals',
      icon: Boxes,
      badge: lowStockCount > 0 ? lowStockCount : undefined,
      badgeColor: 'amber' as const,
    },
    {
      href: '/online-orders',
      label: 'Online Orders',
      icon: PackageCheck,
      badge: pendingOnlineCount > 0 ? pendingOnlineCount : undefined,
      badgeColor: 'red' as const,
    },
    {
      href: '/invoices',
      label: 'Invoices',
      icon: ReceiptText,
    },
    {
      href: '/customers',
      label: 'Customers',
      icon: Contact2,
    },
  ];

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch('/api/v1/auth/logout', { method: 'POST' });
    } finally {
      router.push('/login');
      router.refresh();
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#08264B] text-white">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <Link
          href="/overview"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
            <img
              src="/brand/sparesell-emblem-navy.webp"
              alt="SpareSell"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <div className="font-heading text-base font-extrabold tracking-tight text-white">
              Spare<span className="text-[#EF1717]">Sell</span>
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#E6F0FF]/80">
              Partner POS
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation drawer"
          className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Clean Shop Identity Card */}
      <div className="mx-4 mt-3 rounded-xl border border-white/10 bg-white/5 p-3">
        <div className="flex items-center gap-2 text-white/60">
          <Store className="h-3.5 w-3.5 text-[#E6F0FF]" />
          <span className="text-[11px] font-medium tracking-wide">Branch</span>
        </div>
        <p className="mt-1 font-heading text-sm font-bold text-white truncate">
          {shop.name}
        </p>
        <p className="text-xs text-white/70">{shop.city}</p>
      </div>

      {/* 5-Item Navigation */}
      <nav className="mt-4 flex-1 space-y-1 px-3 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== '/overview' && pathname.startsWith(`${item.href}/`)) ||
            (item.href === '/stock' && pathname.startsWith('/arrivals'));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#EF1717] text-white font-semibold shadow-sm'
                  : item.highlight
                  ? 'bg-white/10 text-white hover:bg-white/15'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={`inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    item.badgeColor === 'red'
                      ? 'bg-[#EF1717] text-white border border-white/30'
                      : 'bg-amber-400 text-[#08264B]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom User Profile + Settings + Sign Out */}
      <div className="border-t border-white/10 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">
              {session.name}
            </p>
            <p className="truncate text-[11px] text-white/70">
              {session.role === 'SHOP_OWNER' ? 'Owner' : 'Cashier'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Link
              href="/settings"
              title="Shop Settings"
              className={`rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white transition-colors ${
                pathname === '/settings' ? 'bg-white/15 text-white' : ''
              }`}
            >
              <Settings className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              title="Sign Out"
              className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-60 transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div id="shop-pos-shell" className="min-h-screen flex bg-white text-[#08264B]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-60 xl:w-64 shrink-0 border-r border-[#E5E7EB]">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#08264B]/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Workspace Column */}
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-lg border border-[#E5E7EB] p-2 text-[#08264B] hover:bg-[#E6F0FF] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-heading text-sm sm:text-base font-bold text-[#08264B] truncate">
              {shop.name}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {pathname !== '/pos-billing' && (
              <Link
                href="/pos-billing"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#EF1717] px-3.5 py-1.5 font-heading text-xs font-bold text-white hover:bg-[#D61212] transition-colors"
              >
                <ScanBarcode className="h-3.5 w-3.5" />
                <span>New Bill</span>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 bg-slate-50/50 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1400px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
