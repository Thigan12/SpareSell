import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { listInvoices } from '@/server/services/persistent-pos';

export async function GET() {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const invoices = await listInvoices(auth.session.shopId);
  return noStoreJson({
    shopId: auth.session.shopId,
    invoices,
  });
}
