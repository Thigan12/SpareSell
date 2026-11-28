'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Button, Input } from '@sparesell/ui';

export default function ShopLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submitCredentials(nextEmail: string, nextPassword: string) {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: nextEmail, password: nextPassword }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? 'Invalid email or password');
        return;
      }
      router.push('/overview');
      router.refresh();
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitCredentials(email, password);
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Brand Panel */}
      <div className="lg:col-span-5 bg-[#08264B] text-white p-8 sm:p-12 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-white p-1.5 shadow-sm">
              <img
                src="/brand/sparesell-emblem-navy.webp"
                alt="SpareSell"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="font-heading text-lg font-extrabold tracking-tight">
                Spare<span className="text-[#EF1717]">Sell</span>
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#E6F0FF]/80">
                Partner POS
              </p>
            </div>
          </div>

          <div className="mt-16 sm:mt-24">
            <h1 className="font-heading text-3xl font-extrabold leading-tight text-white">
              Partner Shop POS &amp; Stock Portal
            </h1>
            <p className="mt-3 text-sm text-[#E6F0FF]/80 leading-relaxed max-w-sm">
              Fast counter billing, shelf inventory management, and incoming online dispatch handling for verified auto spare parts shops.
            </p>
          </div>
        </div>

        <p className="text-xs text-white/50 pt-8">
          SpareSell Sri Lanka
        </p>
      </div>

      {/* Right Login Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm space-y-6">
          <div>
            <h2 className="font-heading text-2xl font-extrabold text-[#08264B]">
              Staff Sign In
            </h2>
            <p className="mt-1 text-xs text-[#6B7280]">
              Enter your shop staff email and password to open the terminal.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-[#EF1717]/30 bg-red-50 px-4 py-3 text-xs font-semibold text-[#EF1717]">
              {error}
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="relative">
              <Input
                label="Email Address"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@store.lk"
                autoComplete="email"
              />
              <Mail className="pointer-events-none absolute right-3.5 top-9 h-4 w-4 text-[#6B7280]" />
            </div>

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-9 text-[#6B7280] hover:text-[#08264B] transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            <Button
              type="submit"
              variant="accent"
              size="lg"
              fullWidth
              disabled={loading}
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
