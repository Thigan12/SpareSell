import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { listOnlineSubOrders } from '@/server/services/tenant-store';

export async function GET() {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const orders = listOnlineSubOrders(auth.session.shopId, auth.session.role);
  return noStoreJson({
    shopId: auth.session.shopId,
    orders,
  });
}
