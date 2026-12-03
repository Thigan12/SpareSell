import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { updateLiveSubOrder } from '@/server/services/live-orders';
import type { AdminSubOrderStatus } from '@sparesell/shared';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ subId: string }> }
) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'WAREHOUSE_DISPATCHER',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { subId } = await params;

  try {
    const body = await request.json();
    const { status, courierPartner, waybillCode } = body;

    if (typeof status !== 'string' ||
        (courierPartner !== undefined && typeof courierPartner !== 'string') ||
        (waybillCode !== undefined && typeof waybillCode !== 'string')) {
      return NextResponse.json({ error: 'Invalid sub-order status or courier details' }, { status: 400 });
    }

    const ipAddress =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      '127.0.0.1';

    const subOrder = await updateLiveSubOrder(
      subId,
      status as AdminSubOrderStatus,
      auth.user,
      ipAddress,
      courierPartner,
      waybillCode
    );

    return NextResponse.json({
      success: true,
      subOrder,
      message: `Sub-order ${subOrder.subOrderNumber} updated to ${status}`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to update sub-order' },
      { status: 400 }
    );
  }
}
