import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { listAuditLogs } from '@/server/services/persistent-pos';

export async function GET() {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  if (auth.session.role !== 'SHOP_OWNER') {
    return noStoreJson(
      { error: 'Only Shop Owner can inspect shop audit logs' },
      403
    );
  }

  const logs = await listAuditLogs(auth.session.shopId);
  return noStoreJson({
    shopId: auth.session.shopId,
    logs,
  });
}
