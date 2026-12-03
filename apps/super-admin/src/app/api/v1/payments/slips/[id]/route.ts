import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { getLiveSlip, getLiveOrder } from '@/server/services/live-orders';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'FINANCE_AUDITOR',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { id } = await params;
  const slip = await getLiveSlip(id);
  if (!slip) {
    return NextResponse.json(
      { error: 'Bank slip record not found' },
      { status: 404 }
    );
  }

  const order = await getLiveOrder(slip.orderId);

  return NextResponse.json({
    slip,
    order,
  });
}
