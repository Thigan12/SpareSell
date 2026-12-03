import * as React from 'react';
import { requireRole } from '@/server/auth/session';
import { listLiveOrders } from '@/server/services/live-orders';
import { OrdersManagerClient } from '@/components/orders/orders-manager-client';

export default async function OrdersPage() {
  await requireRole([
    'SUPER_ADMIN',
    'CATALOG_CURATOR',
    'FINANCE_AUDITOR',
    'WAREHOUSE_DISPATCHER',
  ]);

  const orders = await listLiveOrders();

  return <OrdersManagerClient initialOrders={orders} />;
}
