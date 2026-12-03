import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { exportLiveSettlements } from '@/server/services/settlement-service';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'FINANCE_AUDITOR',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { batchId, csvContent, fileName, totalAmountLkr, recordsCount } =
    await exportLiveSettlements();

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Cache-Control': 'private, no-store',
      'X-Batch-Id': batchId,
      'X-Total-Amount': String(totalAmountLkr),
      'X-Records-Count': String(recordsCount),
    },
  });
}
