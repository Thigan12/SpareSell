import { posFailure } from '@/server/services/persistent-pos';
import { NextRequest } from 'next/server';
import { updateArrivalStatusSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { updateArrivalBatchStatus } from '@/server/services/persistent-pos';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateArrivalStatusSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        { error: parsed.error.issues[0]?.message ?? 'Invalid batch update' },
        400
      );
    }

    const result = await updateArrivalBatchStatus(
      auth.session.shopId,
      id,
      auth.session.role,
      parsed.data.status,
      parsed.data.arrivalDate,
      auth.session.userId,
      auth.session.name
    );
    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson(result.data);
  } catch (error) {
    const failure = posFailure(error);
    return noStoreJson({ error: failure.error }, failure.status);
  }
}
