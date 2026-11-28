import React from 'react';
import { redirect } from 'next/navigation';
import { CustomersManagerClient } from '@/components/customers/customers-manager-client';
import { getServerShopSession } from '@/server/auth/session';
import { listShopCustomers } from '@/server/services/tenant-store';

export const dynamic = 'force-dynamic';

export default async function CustomersPage() {
  const session = await getServerShopSession();
  if (!session) {
    redirect('/login');
  }

  const customers = listShopCustomers(session.shopId);

  return (
    <CustomersManagerClient
      shopId={session.shopId}
      role={session.role}
      initialCustomers={customers}
    />
  );
}
