import React from 'react';
import { redirect } from 'next/navigation';
import { StockManagerClient } from '@/components/stock/stock-manager-client';
import { getServerShopSession } from '@/server/auth/session';
import {
  listArrivalBatches,
  listShopStock,
} from '@/server/services/tenant-store';

export const dynamic = 'force-dynamic';

export default async function StockPage() {
  const session = await getServerShopSession();
  if (!session) {
    redirect('/login');
  }

  const items = listShopStock(session.shopId, session.role);
  const batches = listArrivalBatches(session.shopId);

  return (
    <StockManagerClient
      shopId={session.shopId}
      shopName={session.shopName}
      userRole={session.role}
      initialItems={items}
      initialBatches={batches}
    />
  );
}
