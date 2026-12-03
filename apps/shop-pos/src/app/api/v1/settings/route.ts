import { posFailure } from '@/server/services/persistent-pos';
import { NextRequest } from 'next/server';
import { updateShopSettingsSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { isShopOwner } from '@/server/auth/session';
import {
  getShopProfile,
  updateShopSettings,
} from '@/server/services/persistent-pos';

export async function GET() {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const shop = await getShopProfile(auth.session.shopId);
  if (!shop) {
    return noStoreJson({ error: 'Partner shop not found' }, 404);
  }
  return noStoreJson({ shop });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  if (!isShopOwner(auth.session.role)) {
    return noStoreJson(
      { error: 'Only Shop Owner can modify partner shop settings' },
      403
    );
  }

  try {
    const body = await request.json();
    const parsed = updateShopSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        { error: parsed.error.issues[0]?.message ?? 'Invalid shop settings' },
        400
      );
    }

    const result = await updateShopSettings(
      auth.session.shopId,
      parsed.data,
      auth.session.userId,
      auth.session.name,
      auth.session.role
    );
    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson({ shop: result.data });
  } catch (error) {
    const failure = posFailure(error);
    return noStoreJson({ error: failure.error }, failure.status);
  }
}
