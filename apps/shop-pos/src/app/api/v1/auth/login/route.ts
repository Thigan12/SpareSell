import { NextRequest } from 'next/server';
import { shopLoginSchema } from '@sparesell/shared';
import {
  authenticateShopStaff,
  getSessionCookieOptions,
  signShopSession,
} from '@/server/auth/session';
import { noStoreJson } from '@/server/auth/api-auth';
import { recordAuditLog } from '@/server/services/tenant-store';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = shopLoginSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        {
          error: parsed.error.issues[0]?.message ?? 'Invalid login credentials',
        },
        400
      );
    }

    const authResult = await authenticateShopStaff(
      parsed.data.email,
      parsed.data.password
    );

    if (!authResult.success) {
      if (authResult.locked) {
        recordAuditLog({
          shopId: 'SYSTEM',
          actorId: 'anonymous',
          actorName: parsed.data.email,
          actorRole: 'SHOP_CASHIER',
          action: 'AUTH_LOCKOUT',
          entityType: 'AUTH',
          entityId: parsed.data.email,
          summary: `Account locked after consecutive failed login attempts (${parsed.data.email})`,
        });

        const resp = noStoreJson(
          {
            error: authResult.error,
            locked: true,
            retryAfterSeconds: authResult.retryAfterSeconds,
          },
          429
        );
        resp.headers.set('Retry-After', String(authResult.retryAfterSeconds));
        return resp;
      }

      return noStoreJson(
        {
          error: authResult.error,
          remainingAttempts: authResult.remainingAttempts,
        },
        401
      );
    }

    const { user } = authResult;
    const token = signShopSession(user);
    const isHttps =
      request.nextUrl.protocol === 'https:' ||
      request.headers.get('x-forwarded-proto') === 'https';

    recordAuditLog({
      shopId: user.shopId,
      actorId: user.userId,
      actorName: user.name,
      actorRole: user.role,
      action: 'AUTH_LOGIN',
      entityType: 'AUTH',
      entityId: user.userId,
      summary: `${user.name} (${user.role}) signed in successfully`,
    });

    const response = noStoreJson({ user }, 200);
    response.cookies.set({
      ...getSessionCookieOptions(isHttps),
      value: token,
    });
    return response;
  } catch {
    return noStoreJson({ error: 'Invalid request body' }, 400);
  }
}
