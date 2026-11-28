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
    const { newBinLocation } = body;

    if (!newBinLocation || typeof newBinLocation !== 'string') {
      return NextResponse.json(
        { error: 'Valid bin location code is required (e.g. WH-A-03-B2)' },
        { status: 400 }
      );
    }

    const ipAddress =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      '127.0.0.1';

    const item = warehouseService.reassignBinLocation(
      id,
      newBinLocation,
      auth.user,
      ipAddress
    );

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
