import { NextRequest } from 'next/server';
import { posCheckoutSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { checkoutPosSale } from '@/server/services/tenant-store';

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

    const result = checkoutPosSale(
      auth.session.shopId,
      auth.session.name,
      parsed.data,
      auth.session.role,
      auth.session.userId
    );
    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson(result.data, 201);
  } catch {
    return noStoreJson({ error: 'Invalid JSON payload' }, 400);
  }
}
