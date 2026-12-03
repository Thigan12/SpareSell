import { NextRequest } from 'next/server';
import { updateOnlineSubOrderSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { advanceLiveShopOrder } from '@/server/services/live-online-orders';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateOnlineSubOrderSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        { error: parsed.error.issues[0]?.message ?? 'Invalid sub-order update' },
        400
      );
    }

    const result = await advanceLiveShopOrder(auth.session.shopId, id, auth.session.role, parsed.data);
    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson({ order: result.data });
  } catch {
    return noStoreJson({ error: 'Invalid JSON payload' }, 400);
  }
}
