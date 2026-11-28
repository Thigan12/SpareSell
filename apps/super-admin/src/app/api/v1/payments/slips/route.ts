import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { orderPaymentStore } from '@/server/services/order-payment-store';
import type { BankSlipVerificationStatus } from '@sparesell/shared';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'FINANCE_AUDITOR',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { searchParams } = new URL(request.url);
  const status =
    (searchParams.get('status') as BankSlipVerificationStatus) || undefined;
  const search = searchParams.get('search') || undefined;

  const slips = orderPaymentStore.getAllSlips({ status, search });
  const summary = orderPaymentStore.getPaymentSummary();

  return NextResponse.json({
    slips,
    summary,
  });
}
