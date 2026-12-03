import { posFailure } from '@/server/services/persistent-pos';
import { NextRequest } from 'next/server';
import { parkBillSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import {
  listParkedBills,
  parkPosBill,
} from '@/server/services/persistent-pos';

export async function GET() {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const parkedBills = await listParkedBills(auth.session.shopId);
  return noStoreJson({
    shopId: auth.session.shopId,
    parkedBills,
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = parkBillSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        { error: parsed.error.issues[0]?.message ?? 'Invalid park bill payload' },
        400
      );
    }

    const result = await parkPosBill(
      auth.session.shopId,
      parsed.data,
      auth.session.name
    );

    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson({ parkedBill: result.data }, 201);
  } catch (error) {
    const failure = posFailure(error);
    return noStoreJson({ error: failure.error }, failure.status);
  }
}
