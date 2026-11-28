import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { marginService } from '@/server/services/margin-service';

export async function POST(request: NextRequest) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'CATALOG_CURATOR',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  try {
    const body = await request.json();
    const { productId, shopId, newBasePriceLkr, trigger } = body;

    if (!productId || !shopId || typeof newBasePriceLkr !== 'number') {
      return NextResponse.json(
        {
          error:
            'Missing required fields: productId, shopId, newBasePriceLkr (number)',
        },
        { status: 400 }
      );
    }

    const ipAddress =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      '127.0.0.1';

    const alert = marginService.simulateShopPriceHike(
      productId,
      shopId,
      newBasePriceLkr,
      trigger ?? 'ARRIVAL_PRICE_HIKE',
      auth.user,
      ipAddress
    );

    return NextResponse.json({
      success: true,
      alert,
      message: `Simulated price hike triggered alert for ${alert.productName}`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to simulate price hike' },
      { status: 400 }
    );
  }
}
