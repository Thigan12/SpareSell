import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { marginService } from '@/server/services/margin-service';
import type { MarginStatus } from '@sparesell/shared';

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
  const status = (searchParams.get('status') as MarginStatus) || undefined;
  const isAckParam = searchParams.get('isAcknowledged');
  const isAcknowledged =
    isAckParam === 'true' ? true : isAckParam === 'false' ? false : undefined;
  const search = searchParams.get('search') || undefined;

  const alerts = marginService.getAlerts({
    status,
    isAcknowledged,
    search,
  });
  const summary = marginService.getSummary();

  return NextResponse.json({
    alerts,
    summary,
  });
}
