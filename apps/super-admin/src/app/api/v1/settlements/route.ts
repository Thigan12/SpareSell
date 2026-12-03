import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { getLiveSettlements, confirmLiveSettlements } from '@/server/services/settlement-service';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'FINANCE_AUDITOR',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { settlements, summary } = await getLiveSettlements();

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

  try {
    const { batchId, bankReference } = await request.json();
    if (typeof batchId !== 'string' || typeof bankReference !== 'string' ||
        !bankReference.trim() || bankReference.length > 100) {
      return NextResponse.json({ error: 'An exported batch ID and bank confirmation reference are required' }, { status: 400 });
    }
    const result = await confirmLiveSettlements(batchId, bankReference.trim(), auth.user, ipAddress);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Settlement failed' }, { status: 400 });
  }
}
