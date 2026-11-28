import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { warehouseService } from '@/server/services/warehouse-service';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'WAREHOUSE_DISPATCHER',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const batches = warehouseService.getAllBatches();
  return NextResponse.json({ batches });
}

export async function POST(request: NextRequest) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'WAREHOUSE_DISPATCHER',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  try {
    const body = await request.json();
    const { courierPartner, subOrderIds } = body;

    if (!courierPartner || !Array.isArray(subOrderIds) || subOrderIds.length === 0) {
      return NextResponse.json(
        { error: 'courierPartner and non-empty subOrderIds array are required' },
        { status: 400 }
      );
    }

    const ipAddress =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      '127.0.0.1';

    const batch = warehouseService.createDispatchBatch(
      courierPartner,
      subOrderIds,
      auth.user,
      ipAddress
    );

    return NextResponse.json({
      success: true,
      batch,
      message: `Created dispatch manifest ${batch.batchCode} with ${batch.totalParcelsCount} parcels`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to create dispatch batch' },
      { status: 400 }
    );
  }
}
