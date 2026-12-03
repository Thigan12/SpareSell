import { posFailure } from '@/server/services/persistent-pos';
import { NextRequest } from 'next/server';
import { stockAdjustmentSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { adjustStockItemQty } from '@/server/services/persistent-pos';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = stockAdjustmentSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        {
          error:
            parsed.error.issues[0]?.message ??
            'Invalid stock adjustment payload',
        },
        400
      );
    }

    const result = await adjustStockItemQty(
      auth.session.shopId,
      id,
      parsed.data,
      auth.session.userId,
      auth.session.name,
      auth.session.role
    );
    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson(result.data, 200);
  } catch (error) {
    const failure = posFailure(error);
    return noStoreJson({ error: failure.error }, failure.status);
  }
}
