'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  FileCheck2,
  Layers,
  Lock,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { SuperAdminRole } from '@sparesell/shared';

interface SeededAccount {
  label: string;
  role: SuperAdminRole;
  email: string;
  pass: string;
  badge: string;
  icon: React.ReactNode;
}

const SEEDED_ROLES: SeededAccount[] = [
  {
    label: 'Platform Director',
    role: 'SUPER_ADMIN',
    email: 'admin@sparesell.lk',
    pass: 'SuperAdmin1@2026',
    badge: 'Full Access & Settings',
    icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
  },
  {
    label: 'Catalog Curator',
    role: 'CATALOG_CURATOR',
    email: 'catalog@sparesell.lk',
    pass: 'Curator1@2026',
    badge: 'Pricing & Listings',
    icon: <Layers className="w-4 h-4 text-sky-400" />,
  },
  {
    label: 'Finance Auditor',
    role: 'FINANCE_AUDITOR',
    email: 'finance@sparesell.lk',
    pass: 'Finance1@2026',
    badge: 'Bank Slips & COD',
    icon: <FileCheck2 className="w-4 h-4 text-amber-400" />,
  },
  {
    label: 'Warehouse Dispatcher',
    role: 'WAREHOUSE_DISPATCHER',
    email: 'warehouse@sparesell.lk',
    pass: 'Warehouse1@2026',
    badge: 'Central Stock & Parcels',
    icon: <Boxes className="w-4 h-4 text-indigo-400" />,
  },
];

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState('admin@sparesell.lk');
  const [password, setPassword] = React.useState('SuperAdmin1@2026');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [lockedSec, setLockedSec] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (!lockedSec || lockedSec <= 0) return;
    const timer = setInterval(() => {
      setLockedSec((prev) => (prev && prev > 1 ? prev - 1 : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockedSec]);

  function fillSeeded(account: SeededAccount) {
    setEmail(account.email);
    setPassword(account.pass);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (lockedSec && lockedSec > 0) return;

    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 429) {
          setLockedSec(data.retryAfterSec ?? 900);
        }
        setError(data.error ?? 'Authentication failed');
        setLoading(false);
        return;
      }

      router.push('/overview');
      router.refresh();
    } catch {
      setError('Network communication failure. Please verify server status.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-brandNavy text-white flex flex-col justify-center py-12 sm:px-6 lg:px-8 selection:bg-racingRed selection:text-white">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        {/* Brand Crest */}
        <div className="inline-flex items-center gap-3 bg-brandNavyDark px-4 py-2 rounded-full border border-slate-700 shadow-lg mb-6">
          <div className="w-7 h-7 rounded-full bg-racingRed flex items-center justify-center font-heading font-black text-white text-sm shadow-md shadow-racingRed/30">
            S
          </div>
          <span className="font-heading font-extrabold tracking-wider text-sm uppercase text-slate-200">
            SpareSell Super Admin
          </span>
          <span className="bg-racingRed/20 text-racingRed text-[10px] font-bold px-2 py-0.5 rounded border border-racingRed/30">
            CENTRAL CONSOLE
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-heading font-bold text-white tracking-tight">
          Administrative Sign-In
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-slate-400">
          Sovereign catalog pricing, margin security & warehouse operations
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 shadow-2xl rounded-2xl sm:px-10 text-slateText border border-slateBorder">
          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 bg-racingRedLight border-l-4 border-racingRed rounded-lg flex items-start gap-3 text-xs text-red-900 font-medium"
            >
              <ShieldAlert className="w-5 h-5 text-racingRed shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-racingRed">Security Alert</p>
                <p>{error}</p>
                {lockedSec && lockedSec > 0 && (
                  <p className="mt-1 font-bold text-racingRed">
                    Cool-down active: {lockedSec}s remaining
                  </p>
                )}
              </div>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Official Staff Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@sparesell.lk"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slateBorder text-slateText text-sm focus:outline-none focus:ring-2 focus:ring-brandNavy focus:border-transparent transition-all placeholder:text-slate-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
                >
                  Password
                </label>
              </div>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slateBorder text-slateText text-sm focus:outline-none focus:ring-2 focus:ring-brandNavy focus:border-transparent transition-all placeholder:text-slate-400"
              />
            </div>

            <button
              type="submit"
              disabled={loading || Boolean(lockedSec && lockedSec > 0)}
              className="w-full py-2.5 px-4 rounded-lg bg-brandNavy hover:bg-brandNavyDark text-white font-heading font-semibold text-sm transition-all duration-150 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <span>Authenticating Credentials...</span>
              ) : (
                <>
                  <Lock className="w-4 h-4 text-racingRed" />
                  <span>Authorize & Enter Console</span>
                </>
              )}
            </button>
          </form>

          {/* Development Quick Role Switcher */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-brandNavy" />
              <span>Role-Based Test Profiles (Click to fill)</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {SEEDED_ROLES.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => fillSeeded(acc)}
                  className={`text-left p-2.5 rounded-lg border text-xs transition-all ${
                    email === acc.email
                      ? 'border-brandNavy bg-brandNavy/5 text-brandNavy font-semibold'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-0.5">
                    {acc.icon}
                    <span className="font-heading font-semibold truncate">
                      {acc.label}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {acc.badge}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Protected by SpareSell Central Cryptographic Security &bull; Asia/Colombo
        </p>
      </div>
    </div>
  );
}
