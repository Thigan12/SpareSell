import { NextRequest } from 'next/server';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import {
  checkCustomerPartPreviousPurchase,
  findCustomerByPhoneOrVehicle,
} from '@/server/services/persistent-pos';

export async function GET(request: NextRequest) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const query = searchParams.get('query');
  const stockItemId = searchParams.get('stockItemId');

  if (!query || query.trim().length === 0) {
    return noStoreJson({ error: 'Query parameter is required' }, 400);
  }

  const customer = await findCustomerByPhoneOrVehicle(auth.session.shopId, query);
  if (!customer) {
    return noStoreJson({ customer: null });
  }

  let previousPurchase = null;
  if (stockItemId) {
    previousPurchase = await checkCustomerPartPreviousPurchase(
      auth.session.shopId,
      customer.phone,
      stockItemId
    );
  }

  return noStoreJson({
    customer,
    previousPurchase,
  });
}
