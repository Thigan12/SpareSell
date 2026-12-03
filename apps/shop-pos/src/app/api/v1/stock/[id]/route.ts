import { posFailure } from '@/server/services/persistent-pos';
import { NextRequest } from 'next/server';
import { updateStockItemSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import {
  getShopStockItem,
  updateShopStockItem,
} from '@/server/services/persistent-pos';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const item = await getShopStockItem(
    auth.session.shopId,
    id,
    auth.session.role
  );
  if (!item) {
    return noStoreJson({ error: 'Stock item not found' }, 404);
  }
  return noStoreJson({ item });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateStockItemSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        { error: parsed.error.issues[0]?.message ?? 'Invalid stock update' },
        400
      );
    }

    const result = await updateShopStockItem(
      auth.session.shopId,
      id,
      parsed.data,
      auth.session.role,
      auth.session.userId,
      auth.session.name
    );
    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson({ item: result.data });
  } catch (error) {
    const failure = posFailure(error);
    return noStoreJson({ error: failure.error }, failure.status);
  }
}
