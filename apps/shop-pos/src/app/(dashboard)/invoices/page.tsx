import React from 'react';
import { redirect } from 'next/navigation';
import { InvoicesListClient } from '@/components/pos/invoices-list-client';
import { getServerShopSession } from '@/server/auth/session';
import { listInvoices } from '@/server/services/persistent-pos';

export const dynamic = 'force-dynamic';

export default async function InvoicesPage() {
  const session = await getServerShopSession();
  if (!session) {
    redirect('/login');
  }

  const invoices = await listInvoices(session.shopId);

  return (
    <InvoicesListClient
      shopId={session.shopId}
      shopName={session.shopName}
      initialInvoices={invoices}
      canManageReturns={session.role === 'SHOP_OWNER'}
    />
  );
}
