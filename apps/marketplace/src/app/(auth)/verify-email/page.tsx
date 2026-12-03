'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, MailWarning, ShieldCheck } from 'lucide-react';
import { Card, getButtonClasses } from '@sparesell/ui';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [status, setStatus] = React.useState<'verifying' | 'verified' | 'error'>(
    token ? 'verifying' : 'error'
  );
  const [message, setMessage] = React.useState(
    token ? 'Confirming your email address...' : 'Missing verification token.'
  );

  React.useEffect(() => {
    if (!token) return;
    let active = true;
    fetch('/api/v1/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as {
          success?: boolean;
          error?: string;
        } | null;
        if (!active) return;
        if (res.ok && data?.success) {
          setStatus('verified');
          setMessage('Your email address has been verified.');
        } else {
          setStatus('error');
          setMessage(
            data?.error ?? 'This verification link is invalid or has expired.'
          );
        }
      })
      .catch(() => {
        if (!active) return;
        setStatus('error');
        setMessage('Could not verify your email right now.');
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="max-w-lg mx-auto px-4 py-14">
      <Card className="p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-[#E6F0FF] text-[#08264B] flex items-center justify-center mx-auto">
          {status === 'verified' ? (
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          ) : status === 'error' ? (
            <MailWarning className="w-6 h-6 text-[#EF1717]" />
          ) : (
            <ShieldCheck className="w-6 h-6" />
          )}
        </div>
        <h1 className="font-heading font-bold text-2xl text-[#08264B]">
          {status === 'verified'
            ? 'Email Verified'
            : status === 'error'
            ? 'Verification Issue'
            : 'Verifying Email'}
        </h1>
        <p className="text-sm text-[#6B7280]">{message}</p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/account"
            className={getButtonClasses({ variant: 'primary', size: 'md' })}
          >
            Go to Account Settings
          </Link>
          <Link
            href="/login"
            className={getButtonClasses({ variant: 'outline', size: 'md' })}
          >
            Sign In
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <React.Suspense
      fallback={
        <div className="max-w-lg mx-auto px-4 py-14 text-sm text-[#6B7280]">
          Verifying email...
        </div>
      }
    >
      <VerifyEmailContent />
    </React.Suspense>
  );
}
