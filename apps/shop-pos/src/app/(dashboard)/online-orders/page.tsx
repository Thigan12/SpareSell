import React from 'react';
import { redirect } from 'next/navigation';
import { OnlineOrdersClient } from '@/components/stock/online-orders-client';
import { getServerShopSession } from '@/server/auth/session';
import { listLiveShopOrders } from '@/server/services/live-online-orders';

export const dynamic = 'force-dynamic';

export default async function OnlineOrdersPage() {
  const session = await getServerShopSession();
  if (!session) {
    redirect('/login');
  }

  const orders = await listLiveShopOrders(session.shopId, session.role);

  return (
    <OnlineOrdersClient
      shopId={session.shopId}
      shopName={session.shopName}
      userRole={session.role}
      initialOrders={orders}
    />
  );
}
