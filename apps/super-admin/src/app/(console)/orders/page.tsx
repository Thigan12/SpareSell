import * as React from 'react';
import { requireRole } from '@/server/auth/session';
import { orderPaymentStore } from '@/server/services/order-payment-store';
import { OrdersManagerClient } from '@/components/orders/orders-manager-client';

export default async function OrdersPage() {
  await requireRole([
    'SUPER_ADMIN',
    'CATALOG_CURATOR',
    'FINANCE_AUDITOR',
    'WAREHOUSE_DISPATCHER',
  ]);

  const orders = orderPaymentStore.getAllOrders();

  return <OrdersManagerClient initialOrders={orders} />;
}
