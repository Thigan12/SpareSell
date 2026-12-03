'use client';

import * as React from 'react';
import Link from 'next/link';
import { forgotPasswordSchema } from '@sparesell/shared';
import { Button, Card, Input } from '@sparesell/ui';

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState('');
  const [error, setError] = React.useState('');
  const [sent, setSent] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a valid email address');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? 'Could not send reset email');
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <Card className="p-8 space-y-5">
        <div>
          <h1 className="font-heading font-bold text-2xl text-[#08264B]">
            Reset Your Password
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            Enter your customer account email and we will send a single-use password
            reset link valid for 1 hour.
          </p>
        </div>

        {sent ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              If an account exists for <strong>{email}</strong>, a password reset link
              has been sent. Check your inbox and spam folder.
            </div>
            <Link
              href="/login"
              className="inline-block text-sm font-heading font-semibold text-[#08264B] underline"
            >
              Return to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <Input
              label="Account Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.lk"
              required
            />
            <Button type="submit" disabled={busy} variant="primary" size="md" fullWidth>
              {busy ? 'Sending Reset Link...' : 'Send Password Reset Link'}
            </Button>
            <div className="text-center">
              <Link href="/login" className="text-xs text-[#6B7280] hover:text-[#08264B] underline">
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
