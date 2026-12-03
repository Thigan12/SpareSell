import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { listLiveSlips, getLivePaymentSummary } from '@/server/services/live-orders';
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

  const [slips, summary] = await Promise.all([listLiveSlips({ status, search }), getLivePaymentSummary()]);

  return NextResponse.json({
    slips,
    summary,
  });
}
