import { posFailure } from '@/server/services/persistent-pos';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { createStockItemSchema } from '@sparesell/shared';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';
import { bulkImportStockItems } from '@/server/services/persistent-pos';

const bulkStockImportSchema = z.object({
  items: z.array(createStockItemSchema).min(1, 'At least 1 item is required for import').max(500, 'Maximum 500 items per import batch'),
});

export async function POST(request: NextRequest) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;

  if (auth.session.role !== 'SHOP_OWNER') {
    return noStoreJson(
      { error: 'Only Shop Owner can perform bulk stock imports' },
      403
    );
  }

  try {
    const body = await request.json();
    const parsed = bulkStockImportSchema.safeParse(body);
    if (!parsed.success) {
      return noStoreJson(
        { error: parsed.error.issues[0]?.message ?? 'Invalid bulk import payload' },
        400
      );
    }

    const result = await bulkImportStockItems(
      auth.session.shopId,
      parsed.data.items,
      auth.session.role,
      auth.session.userId,
      auth.session.name
    );

    if (!result.ok) {
      return noStoreJson({ error: result.error }, result.status);
    }

    return noStoreJson(result.data, 201);
  } catch (error) {
    const failure = posFailure(error);
    return noStoreJson({ error: failure.error }, failure.status);
  }
}
