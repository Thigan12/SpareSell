import { posFailure } from '@/server/services/persistent-pos';
import { NextRequest } from 'next/server';
import { createArrivalSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import {
  createArrivalBatch,
  listArrivalBatches,
} from '@/server/services/persistent-pos';

export async function GET() {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const batches = await listArrivalBatches(auth.session.shopId);
  return noStoreJson({
    shopId: auth.session.shopId,
    batches,
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = createArrivalSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        { error: parsed.error.issues[0]?.message ?? 'Invalid arrival payload' },
        400
      );
    }

    const result = await createArrivalBatch(
      auth.session.shopId,
      auth.session.name,
      auth.session.role,
      parsed.data,
      auth.session.userId
    );
    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson(result.data, 201);
  } catch (error) {
    const failure = posFailure(error);
    return noStoreJson({ error: failure.error }, failure.status);
  }
}
