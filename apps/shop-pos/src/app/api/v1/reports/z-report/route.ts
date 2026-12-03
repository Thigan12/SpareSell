import { NextRequest } from 'next/server';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { generateDailyZReport } from '@/server/services/persistent-pos';

export async function GET(request: NextRequest) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date') || undefined;

  const report = await generateDailyZReport(auth.session.shopId, date);
  if (!report) {
    return noStoreJson({ error: 'Failed to generate Z-Report' }, 500);
  }

  return noStoreJson({ report });
}
