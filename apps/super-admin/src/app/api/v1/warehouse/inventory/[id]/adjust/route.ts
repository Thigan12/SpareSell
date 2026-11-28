import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { warehouseService } from '@/server/services/warehouse-service';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'WAREHOUSE_DISPATCHER',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const { delta, reason } = body;

    if (typeof delta !== 'number' || delta === 0) {
      return NextResponse.json(
        { error: 'Valid non-zero integer delta is required' },
        { status: 400 }
      );
    }

    if (!reason || typeof reason !== 'string') {
      return NextResponse.json(
        { error: 'Mandatory reason is required for warehouse inventory adjustments' },
        { status: 400 }
      );
    }

    const ipAddress =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      '127.0.0.1';

    const item = warehouseService.adjustStock(
      id,
      delta,
      reason,
      auth.user,
      ipAddress
    );

    return NextResponse.json({
      success: true,
      item,
      message: `Stock adjusted for ${item.name} (${delta > 0 ? '+' : ''}${delta} units). New Available: ${item.availableQty}`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || 'Stock adjustment failed' },
      { status: 400 }
    );
  }
}
