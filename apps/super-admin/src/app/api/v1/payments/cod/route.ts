import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { listLiveOrders, getLivePaymentSummary } from '@/server/services/live-orders';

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

  const [pending, confirmed, summary] = await Promise.all([
    listLiveOrders({ paymentStatus: 'COD_PENDING_CONFIRMATION', search }),
    searchParams.get('includeConfirmed') === 'true'
      ? listLiveOrders({ paymentStatus: 'COD_CONFIRMED', search }) : [],
    getLivePaymentSummary(),
  ]);
  const orders = pending.concat(confirmed);

  return NextResponse.json({
    orders,
    summary,
  });
}
