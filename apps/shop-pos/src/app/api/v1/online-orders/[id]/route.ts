import { NextRequest } from 'next/server';
import { updateOnlineSubOrderSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { updateOnlineSubOrderStatus } from '@/server/services/tenant-store';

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

    const result = updateOnlineSubOrderStatus(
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

    return noStoreJson({ order: result.data });
  } catch {
    return noStoreJson({ error: 'Invalid JSON payload' }, 400);
  }
}
