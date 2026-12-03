import { posFailure } from '@/server/services/persistent-pos';
import { NextRequest } from 'next/server';
import { createSupplierSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import {
  createShopSupplier,
  listShopSuppliers,
} from '@/server/services/persistent-pos';

export async function GET() {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const suppliers = await listShopSuppliers(auth.session.shopId);
  return noStoreJson({
    shopId: auth.session.shopId,
    suppliers,
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = createSupplierSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        { error: parsed.error.issues[0]?.message ?? 'Invalid supplier payload' },
        400
      );
    }

    const result = await createShopSupplier(
      auth.session.shopId,
      parsed.data,
      auth.session.userId,
      auth.session.name,
      auth.session.role
    );

    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson({ supplier: result.data }, 201);
  } catch (error) {
    const failure = posFailure(error);
    return noStoreJson({ error: failure.error }, failure.status);
  }
}
