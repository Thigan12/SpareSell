import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { getShopProfile } from '@/server/services/tenant-store';

export async function GET() {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const shop = getShopProfile(auth.session.shopId);
  return noStoreJson({
    user: auth.session,
    shop,
  });
}
