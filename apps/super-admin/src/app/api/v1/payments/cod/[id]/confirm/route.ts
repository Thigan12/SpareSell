import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { confirmLiveCod } from '@/server/services/live-orders';

export async function POST(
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

  try {
    const ipAddress =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      '127.0.0.1';

    const order = await confirmLiveCod(id, auth.user, ipAddress);

    return NextResponse.json({
      success: true,
      message: `COD Order ${order.orderNumber} confirmed. Stock and dispatch released.`,
      order,
    });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to confirm COD order' },
      { status: 400 }
    );
  }
}
