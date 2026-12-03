import { NextRequest } from 'next/server';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { deleteParkedBill } from '@/server/services/persistent-pos';

interface Context {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: NextRequest, context: Context) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const deleted = await deleteParkedBill(auth.session.shopId, id);
  if (!deleted) {
    return noStoreJson({ error: 'Parked bill not found' }, 404);
  }

  return noStoreJson({ ok: true, deletedId: id });
}
