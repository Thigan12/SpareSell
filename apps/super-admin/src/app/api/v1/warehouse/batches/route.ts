import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { createLiveBatch, dispatchLiveBatch, listDispatchEligible, listLiveBatches } from '@/server/services/live-dispatch';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'WAREHOUSE_DISPATCHER',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const [batches, eligibleSubOrders] = await Promise.all([listLiveBatches(), listDispatchEligible()]);
  return NextResponse.json({ batches, eligibleSubOrders });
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

    if (typeof courierPartner !== 'string' || !courierPartner.trim() ||
        !Array.isArray(subOrderIds) || subOrderIds.length === 0 ||
        subOrderIds.some((id) => typeof id !== 'string' || !id.trim())) {
      return NextResponse.json(
        { error: 'courierPartner and non-empty subOrderIds array are required' },
        { status: 400 }
      );
    }

    const batch = await createLiveBatch(courierPartner.trim(), subOrderIds, auth.user);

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

export async function PATCH(request: NextRequest) {
  const auth = authenticateAdminApi(request, ['SUPER_ADMIN', 'WAREHOUSE_DISPATCHER']);
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const { batchId } = await request.json();
    if (typeof batchId !== 'string' || !batchId.trim()) {
      return NextResponse.json({ error: 'Batch ID is required' }, { status: 400 });
    }
    const batch = await dispatchLiveBatch(batchId, auth.user);
    return NextResponse.json({ batch });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to dispatch batch' },
      { status: 400 }
    );
  }
}
