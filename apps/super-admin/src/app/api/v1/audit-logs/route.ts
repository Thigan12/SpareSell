import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { auditService } from '@/server/services/audit-service';
import type { SuperAdminAuditAction, SuperAdminEntityType } from '@sparesell/shared';

export async function GET(request: NextRequest) {
  // Only SUPER_ADMIN and FINANCE_AUDITOR can inspect systemic audit logs
  const auth = authenticateAdminApi(request, ['SUPER_ADMIN', 'FINANCE_AUDITOR']);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { searchParams } = request.nextUrl;
  const action = searchParams.get('action') as SuperAdminAuditAction | null;
  const entityType = searchParams.get('entityType') as SuperAdminEntityType | null;
  const actorId = searchParams.get('actorId') ?? undefined;
  const search = searchParams.get('search') ?? undefined;
  const limit = parseInt(searchParams.get('limit') ?? '50', 10);
  const offset = parseInt(searchParams.get('offset') ?? '0', 10);

  const result = auditService.queryLogs({
    action: action ?? undefined,
    entityType: entityType ?? undefined,
    actorId,
    search,
    limit,
    offset,
  });

  return NextResponse.json(result);
}
