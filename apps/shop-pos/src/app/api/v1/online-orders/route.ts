import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { listLiveShopOrders } from '@/server/services/live-online-orders';

export async function GET() {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const orders = await listLiveShopOrders(auth.session.shopId, auth.session.role);
  return noStoreJson({
    shopId: auth.session.shopId,
    orders,
  });
}
