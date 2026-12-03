import { posFailure } from '@/server/services/persistent-pos';
import { NextRequest } from 'next/server';
import { voidInvoiceSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { voidPosInvoice } from '@/server/services/persistent-pos';

interface Context {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, context: Context) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = voidInvoiceSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        { error: parsed.error.issues[0]?.message ?? 'Invalid void payload' },
        400
      );
    }

    const result = await voidPosInvoice(
      auth.session.shopId,
      id,
      parsed.data.reason,
      parsed.data.restoreStock,
      auth.session.userId,
      auth.session.name,
      auth.session.role
    );

    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson(result.data);
  } catch (error) {
    const failure = posFailure(error);
    return noStoreJson({ error: failure.error }, failure.status);
  }
}
