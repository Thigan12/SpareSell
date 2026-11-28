import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { settlementService } from '@/server/services/settlement-service';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'FINANCE_AUDITOR',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const settlements = settlementService.getAllSettlements();
  const summary = settlementService.getSettlementSummary();

  return NextResponse.json({
    settlements,
    summary,
  });
}

export async function POST(request: NextRequest) {
  const auth = authenticateAdminApi(request, ['SUPER_ADMIN']);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const ipAddress =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '127.0.0.1';

  const result = settlementService.markBatchSettled(auth.user, ipAddress);

  return NextResponse.json(result);
}
