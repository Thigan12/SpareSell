import { NextRequest } from 'next/server';
import { createStockItemSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import {
  createShopStockItem,
  listShopStock,
} from '@/server/services/tenant-store';

export async function GET() {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const items = listShopStock(auth.session.shopId, auth.session.role);
  return noStoreJson({
    shopId: auth.session.shopId,
    items,
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = createStockItemSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        { error: parsed.error.issues[0]?.message ?? 'Invalid stock payload' },
        400
      );
    }

    const result = createShopStockItem(
      auth.session.shopId,
      parsed.data,
      auth.session.role,
      auth.session.userId,
      auth.session.name
    );
    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson({ item: result.data }, 201);
  } catch {
    return noStoreJson({ error: 'Invalid JSON payload' }, 400);
  }
}
