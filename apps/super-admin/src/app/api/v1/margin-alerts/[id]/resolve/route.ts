import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { marginService } from '@/server/services/margin-service';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'CATALOG_CURATOR',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const { action, targetMarginPercent, targetShopId, notes } = body;

    if (
      !action ||
      !['AUTO_ADJUST_PRICE', 'SWITCH_SHOP', 'UNPUBLISH', 'ACKNOWLEDGE'].includes(
        action
      )
    ) {
      return NextResponse.json(
        {
          error:
            'Invalid action. Must be AUTO_ADJUST_PRICE, SWITCH_SHOP, UNPUBLISH, or ACKNOWLEDGE',
        },
        { status: 400 }
      );
    }

    const ipAddress =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      '127.0.0.1';

    const result = marginService.resolveAlert(
      id,
      action,
      {
        targetMarginPercent: targetMarginPercent
          ? Number(targetMarginPercent)
          : undefined,
        targetShopId,
        notes,
      },
      auth.user,
      ipAddress
    );

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to resolve margin alert' },
      { status: 400 }
    );
  }
}
