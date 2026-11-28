import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { orderPaymentStore } from '@/server/services/order-payment-store';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'FINANCE_AUDITOR',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || undefined;

  const orders = orderPaymentStore
    .getAllOrders({ paymentStatus: 'COD_PENDING_CONFIRMATION', search })
    .concat(
      searchParams.get('includeConfirmed') === 'true'
        ? orderPaymentStore.getAllOrders({
            paymentStatus: 'COD_CONFIRMED',
            search,
          })
        : []
    );

  const summary = orderPaymentStore.getPaymentSummary();

  return NextResponse.json({
    orders,
    summary,
  });
}
