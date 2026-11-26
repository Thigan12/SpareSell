import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthPortalClient } from '@/components/auth/auth-portal-client';

export const metadata: Metadata = {
  title: 'Login, Register & Partner Shop Onboarding',
  description:
    'Sign in to your SpareSell customer account, register a vehicle profile, or apply to connect your Sri Lankan spare parts shop.',
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-4 py-16 text-sm text-[#6B7280]">
          Loading SpareSell Account portal...
        </div>
      }
    >
      <AuthPortalClient defaultTab="login" />
    </Suspense>
  );
}
