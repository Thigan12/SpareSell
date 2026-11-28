import { NextRequest } from 'next/server';
import { updateCustomerSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import {
  getCustomerPurchaseHistory,
  getShopCustomer,
  updateShopCustomer,
} from '@/server/services/tenant-store';

interface Context {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, context: Context) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const customer = getShopCustomer(auth.session.shopId, id);
  if (!customer) {
    return noStoreJson({ error: 'Customer not found' }, 404);
  }

  const purchaseHistory = getCustomerPurchaseHistory(
    auth.session.shopId,
    customer.phone
  );

  return noStoreJson({
    customer,
    purchaseHistory,
  });
}

export async function PATCH(request: NextRequest, context: Context) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;

  try {
    const body = await request.json();
    if (!body || typeof body !== 'object' || Object.keys(body).length === 0) {
      return noStoreJson({ error: 'Request body cannot be empty' }, 400);
    }

    const parsed = updateCustomerSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        { error: parsed.error.issues[0]?.message ?? 'Invalid customer update payload' },
        400
      );
    }

    const result = updateShopCustomer(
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

    return noStoreJson({ customer: result.data });
  } catch {
    return noStoreJson({ error: 'Invalid JSON payload' }, 400);
  }
}
