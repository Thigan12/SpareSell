import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { getShopProfile } from '@/server/services/persistent-pos';

export async function GET() {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const shop = await getShopProfile(auth.session.shopId);
  return noStoreJson({
    user: auth.session,
    shop,
  });
}
