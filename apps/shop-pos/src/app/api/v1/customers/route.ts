import { posFailure } from '@/server/services/persistent-pos';
import { NextRequest } from 'next/server';
import { createCustomerSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import {
  createShopCustomer,
  listShopCustomers,
} from '@/server/services/persistent-pos';

export async function GET(request: NextRequest) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const query = searchParams.get('query') || undefined;

  const customers = await listShopCustomers(auth.session.shopId, query);
  return noStoreJson({
    shopId: auth.session.shopId,
    customers,
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = createCustomerSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        { error: parsed.error.issues[0]?.message ?? 'Invalid customer payload' },
        400
      );
    }

    const result = await createShopCustomer(
      auth.session.shopId,
      parsed.data,
      auth.session.userId,
      auth.session.name,
      auth.session.role
    );

    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson({ customer: result.data }, 201);
  } catch (error) {
    const failure = posFailure(error);
    return noStoreJson({ error: failure.error }, failure.status);
  }
}
