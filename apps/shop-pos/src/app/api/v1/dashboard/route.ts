import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { getDashboardSummary } from '@/server/services/persistent-pos';

export async function GET() {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const summary = await getDashboardSummary(auth.session.shopId);
  if (!summary) {
    return noStoreJson({ error: 'Partner shop not found' }, 404);
  }
  return noStoreJson({ summary });
}
