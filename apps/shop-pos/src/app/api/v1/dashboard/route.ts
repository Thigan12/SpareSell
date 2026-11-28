import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { getDashboardSummary } from '@/server/services/tenant-store';

export async function GET() {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const summary = getDashboardSummary(auth.session.shopId);
  if (!summary) {
    return noStoreJson({ error: 'Partner shop not found' }, 404);
  }
  return noStoreJson({ summary });
}
