import { NextRequest } from 'next/server';
import { posReturnSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { posFailure, previewPosInvoiceReturn, returnPosInvoiceItems } from '@/server/services/persistent-pos';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await params;
  try {
    const parsed = posReturnSchema.safeParse(await request.json());
    if (!parsed.success) return noStoreJson({ error: parsed.error.issues[0]?.message ?? 'Invalid return' }, 400);
    const operation = parsed.data.preview ? previewPosInvoiceReturn : returnPosInvoiceItems;
    const result = await operation(auth.session.shopId, id, auth.session, parsed.data);
    return result.ok ? noStoreJson(result.data, parsed.data.preview ? 200 : 201) : noStoreJson({ error: result.error }, result.status);
  } catch (error) {
    const failure = posFailure(error);
    return noStoreJson({ error: failure.error }, failure.status);
  }
}
