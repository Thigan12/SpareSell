import React from 'react';
import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { getServerShopSession } from '@/server/auth/session';
import { getDashboardSummary } from '@/server/services/persistent-pos';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerShopSession();
  if (!session) {
    redirect('/login');
  }

  const summary = await getDashboardSummary(session.shopId);
  if (!summary) {
    redirect('/login');
  }

  return (
    <DashboardShell
      session={session}
      shop={summary.shop}
      pendingOnlineCount={summary.pendingOnlineSubOrdersCount}
      lowStockCount={summary.lowStockCount + summary.outOfStockCount}
    >
      {children}
    </DashboardShell>
  );
}
