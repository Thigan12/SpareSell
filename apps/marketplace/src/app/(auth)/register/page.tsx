import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthPortalClient } from '@/components/auth/auth-portal-client';

export const metadata: Metadata = {
  title: 'Create Customer Account',
  description:
    'Create a SpareSell Sri Lanka customer account to save vehicles in My Garage and track multi-merchant spare parts orders.',
};

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-4 py-16 text-sm text-[#6B7280]">
          Loading registration form...
        </div>
      }
    >
      <AuthPortalClient defaultTab="register" />
    </Suspense>
  );
}
