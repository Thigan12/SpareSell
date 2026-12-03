'use client';

import * as React from 'react';
import { vehicleSelectionLabel } from '@sparesell/shared';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  CarFront,
  ChevronDown,
  LayoutGrid,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { useMarketplace } from '@/components/cart/marketplace-context';

const PRIMARY_NAV = [
  { href: '/', label: 'Home' },
  { href: '/shop', label: 'Shop' },
  { href: '/categories', label: 'Categories' },
  { href: '/compatibility', label: 'Compatibility' },
  // Phase 2: Connected Partner Shops directory
  // { href: '/shops', label: 'Shops' },
  { href: '/support', label: 'Support' },
] as const;

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { activeVehicleFilter, cartCount, setIsCartOpen, showToast, clearAccountOrders } = useMarketplace();
  const [customer, setCustomer] = React.useState<{ fullName: string } | null>(null);

  React.useEffect(() => {
    const controller = new AbortController();
    fetch('/api/v1/session', { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!controller.signal.aborted) setCustomer(data?.customer ?? null);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [pathname]);

  async function signOut() {
    try {
      const response = await fetch('/api/v1/session', { method: 'DELETE' });
      if (!response.ok) throw new Error();
      setCustomer(null);
      clearAccountOrders();
      setAccountOpen(false);
      setMobileOpen(false);
    } catch {
      showToast('Could not sign out. Please try again.');
    }
  }

  const [searchValue, setSearchValue] = React.useState('');
  const [accountOpen, setAccountOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const accountRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setAccountOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccountOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
  };

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-gray-100 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-3 lg:gap-6">
        {/* Left: Official SpareSell Logo */}
        <Link
          href="/"
          className="flex items-center shrink-0 focus:outline-none"
          aria-label="SpareSell Home"
        >
          <Image
            src="/brand/sparesell-logo.webp"
            alt="SpareSell — Genuine Parts. Smart Prices."
            width={190}
            height={50}
            priority
            className="h-8 sm:h-11 w-auto max-w-[140px] sm:max-w-none object-contain"
          />
        </Link>

        {/* Center: Clean Single-Row Navigation (Zero Scrollbar) */}
        <nav
          aria-label="Main Navigation"
          className="hidden lg:flex items-center gap-1"
        >
          {PRIMARY_NAV.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-1.5 rounded-full text-sm font-heading whitespace-nowrap transition ${
                  isActive
                    ? 'bg-[#08264B] text-white font-semibold shadow-sm'
                    : 'text-[#08264B] hover:bg-[#E6F0FF]/70 font-medium'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Pill Search + Account Menu + Cart + Mobile Toggle */}
        <div className="flex items-center gap-2 sm:gap-3">
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:block relative"
            role="search"
          >
            <Search
              className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search spare parts..."
              aria-label="Search spare parts"
              className="w-44 xl:w-60 pl-9 pr-3.5 py-2 rounded-full border border-gray-200 bg-gray-50 focus:bg-white text-xs text-[#08264B] placeholder-[#6B7280] focus:outline-none focus:border-[#08264B] focus:ring-2 focus:ring-[#E6F0FF] transition"
            />
          </form>

          {/* Account Popover Menu */}
          <div className="relative" ref={accountRef}>
            <button
              type="button"
              onClick={() => setAccountOpen((prev) => !prev)}
              aria-expanded={accountOpen}
              aria-label="Account, My Garage, and Orders Menu"
              className="h-10 px-2.5 sm:px-3 rounded-full border border-gray-200 hover:bg-[#E6F0FF]/70 text-[#08264B] transition flex items-center gap-1.5"
            >
              <User className="w-4 h-4" aria-hidden="true" />
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#6B7280] transition-transform ${
                  accountOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {accountOpen ? (
              <div className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-2rem)] bg-white border border-gray-200 rounded-2xl shadow-xl py-2 z-50">
                <div className="px-4 py-2 border-b border-gray-100">
                  <p className="text-[11px] font-heading font-bold uppercase tracking-wider text-[#6B7280]">
                    Active Garage Vehicle
                  </p>
                  <p className="text-xs font-heading font-semibold text-[#08264B] mt-0.5 flex items-center gap-1.5">
                    <CarFront className="w-3.5 h-3.5 text-[#EF1717]" aria-hidden="true" />
                    {vehicleSelectionLabel(activeVehicleFilter) || 'Select vehicle'}
                  </p>
                </div>

                <Link
                  href="/garage"
                  className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-heading font-semibold text-[#08264B] hover:bg-[#E6F0FF]/60 transition"
                >
                  <CarFront className="w-4 h-4 text-[#08264B]" aria-hidden="true" />
                  My Garage
                </Link>
                <Link
                  href="/orders"
                  className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-heading font-semibold text-[#08264B] hover:bg-[#E6F0FF]/60 transition"
                >
                  <Package className="w-4 h-4 text-[#08264B]" aria-hidden="true" />
                  My Orders &amp; Tracking
                </Link>
                {customer ? (
                  <>
                    <Link
                      href="/account"
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-heading font-semibold text-[#08264B] hover:bg-[#E6F0FF]/60 transition"
                    >
                      <User className="w-4 h-4 text-[#08264B]" aria-hidden="true" />
                      Account Settings
                    </Link>
                    <button type="button" onClick={() => void signOut()}
                      className="block w-full px-4 py-2.5 text-left text-xs font-semibold text-[#EF1717] hover:bg-red-50 transition">
                      Sign out · {customer.fullName}
                    </button>
                  </>
                ) : (
                  <Link
                  href="/login"
                  className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-heading font-semibold text-[#08264B] hover:bg-[#E6F0FF]/60 transition"
                >
                  <User className="w-4 h-4 text-[#08264B]" aria-hidden="true" />
                  Login / Register
                </Link>
                )}
                <Link
                  href="/terms"
                  className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-heading font-semibold text-[#08264B] hover:bg-[#E6F0FF]/60 transition"
                >
                  <ShieldCheck className="w-4 h-4 text-[#08264B]" aria-hidden="true" />
                  Terms &amp; Refund Policy
                </Link>
                <div className="my-1 border-t border-gray-100" />
              </div>
            ) : null}
          </div>

          {/* Cart Button with Racing Red Badge */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-10 h-10 rounded-full border border-gray-200 hover:bg-[#E6F0FF]/70 text-[#08264B] transition relative flex items-center justify-center shrink-0"
            aria-label="Open Multi-Merchant Shopping Cart"
          >
            <ShoppingCart className="w-4 h-4" aria-hidden="true" />
            <span className="absolute -top-1 -right-1 bg-[#EF1717] text-white text-[10px] font-heading font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow">
              {cartCount}
            </span>
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Toggle Mobile Menu"
            className="lg:hidden w-10 h-10 rounded-full border border-gray-200 hover:bg-[#E6F0FF]/70 text-[#08264B] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileOpen ? (
        <div className="lg:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-3 shadow-lg">
          <form onSubmit={handleSearchSubmit} className="relative" role="search">
            <Search
              className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search part name, MPN, or vehicle..."
              aria-label="Search spare parts"
              className="w-full pl-9 pr-4 py-2.5 rounded-full border border-gray-200 bg-gray-50 text-xs text-[#08264B] focus:outline-none focus:border-[#08264B]"
            />
          </form>

          <div className="grid grid-cols-2 gap-2">
            {PRIMARY_NAV.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-heading font-semibold flex items-center gap-2 ${
                    isActive
                      ? 'bg-[#08264B] text-white'
                      : 'bg-[#F4F7FC] text-[#08264B]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/garage"
              className="px-3.5 py-2.5 rounded-xl text-xs font-heading font-semibold bg-[#F4F7FC] text-[#08264B]"
            >
              My Garage
            </Link>
            <Link
              href="/orders"
              className="px-3.5 py-2.5 rounded-xl text-xs font-heading font-semibold bg-[#F4F7FC] text-[#08264B]"
            >
              My Orders
            </Link>
            {customer ? (
              <>
                <Link
                  href="/account"
                  className="px-3.5 py-2.5 rounded-xl text-xs font-heading font-semibold bg-[#E6F0FF] text-[#08264B]"
                >
                  Account Settings
                </Link>
                <button type="button" onClick={() => void signOut()}
                  className="px-3.5 py-2.5 rounded-xl text-left text-xs font-semibold bg-red-50 text-[#EF1717]">
                  Sign out · {customer.fullName}
                </button>
              </>
            ) : (
                  <Link
              href="/login"
              className="px-3.5 py-2.5 rounded-xl text-xs font-heading font-semibold bg-[#E6F0FF] text-[#08264B]"
            >
              Login / Register
            </Link>
                )}
            <Link
              href="/terms"
              className="px-3.5 py-2.5 rounded-xl text-xs font-heading font-semibold bg-[#F4F7FC] text-[#08264B]"
            >
              Terms &amp; Refund
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
