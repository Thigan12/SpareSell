import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { reassignLiveWarehouseBin } from '@/server/services/live-warehouse';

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
    const { newBinLocation } = body;

    if (!newBinLocation || typeof newBinLocation !== 'string') {
      return NextResponse.json(
        { error: 'Valid bin location code is required (e.g. WH-A-03-B2)' },
        { status: 400 }
      );
    }

    const item = await reassignLiveWarehouseBin(id, newBinLocation, auth.user);

    return NextResponse.json({
      success: true,
      item,
      message: `Bin location for ${item.name} reassigned to ${item.binLocation}`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || 'Bin reassignment failed' },
      { status: 400 }
    );
  }
}
