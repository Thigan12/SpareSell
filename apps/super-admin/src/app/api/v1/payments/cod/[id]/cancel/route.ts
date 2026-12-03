import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { cancelPendingCod } from '@/server/services/live-orders';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = authenticateAdminApi(request, ['SUPER_ADMIN', 'FINANCE_AUDITOR']);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { id } = await params;
    const order = await cancelPendingCod(id, auth.user);
    return NextResponse.json({ order });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Cancellation failed' }, { status: 409 });
  }
}
