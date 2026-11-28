import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { orderPaymentStore } from '@/server/services/order-payment-store';
import type { MasterPaymentStatus } from '@sparesell/shared';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'CATALOG_CURATOR',
    'FINANCE_AUDITOR',
    'WAREHOUSE_DISPATCHER',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { searchParams } = new URL(request.url);
  const paymentStatus =
    (searchParams.get('paymentStatus') as MasterPaymentStatus) || undefined;
  const search = searchParams.get('search') || undefined;

  const orders = orderPaymentStore.getAllOrders({
    paymentStatus,
    search,
  });

  return NextResponse.json({
    orders,
    total: orders.length,
  });
}
