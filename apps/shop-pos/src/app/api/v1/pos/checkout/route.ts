import { createHash } from 'node:crypto';
import { NextRequest } from 'next/server';
import { posCheckoutSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { checkoutPosSale, posFailure } from '@/server/services/persistent-pos';

export async function POST(request: NextRequest) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = posCheckoutSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        { error: parsed.error.issues[0]?.message ?? 'Invalid POS checkout data' },
        400
      );
    }

    const requestKey = request.headers.get('Idempotency-Key');
    if (!requestKey || !/^[a-zA-Z0-9_-]{1,128}$/.test(requestKey)) {
      return noStoreJson({ error: 'A valid Idempotency-Key header is required' }, 400);
    }
    const key = JSON.stringify([auth.session.userId, requestKey]);
    const { ownerPin: _ownerPin, ...sale } = parsed.data;
    const fingerprint = createHash('sha256').update(JSON.stringify(sale)).digest('hex');
    const result = await checkoutPosSale([
      auth.session.shopId,
      auth.session.name,
      parsed.data,
      auth.session.role,
      auth.session.userId,
    ], key, fingerprint);
    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson(result.data, 201);
  } catch (error) {
    const failure = posFailure(error);
    return noStoreJson({ error: failure.error }, failure.status);
  }
}
