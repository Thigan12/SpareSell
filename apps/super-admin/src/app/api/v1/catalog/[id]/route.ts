import { fitmentRulesSchema, partDetailsSchema } from '@sparesell/shared';
import { z } from 'zod';
import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { getLiveProduct, updateLiveProduct } from '@/server/services/live-catalog';

const productPatch = z.object({
  name: z.string().trim().min(1),
  sku: z.string().trim().min(1),
  mpn: z.string(),
  brand: z.string().trim().min(1),
  category: z.enum(['Engine Parts', 'Brake Parts', 'Filters', 'Battery', 'Suspension', 'Lighting', 'Tyres & Rims', 'Accessories']),
  condition: z.enum(['NEW_OEM', 'NEW_AFTERMARKET', 'RECONDITIONED']),
  shortDescription: z.string(),
  fitmentRules: fitmentRulesSchema,
  partDetails: partDetailsSchema,
  specifications: z.array(z.object({ label: z.string(), value: z.string() })),
  compatibleVehicles: z.array(z.string()),
  compatibleEngines: z.array(z.string()),
  fitmentNote: z.string(),
  imageWebp: z.string(),
  galleryImages: z.array(z.string()),
  salePriceLkr: z.number().finite().nonnegative(),
  regularPriceLkr: z.number().finite().nonnegative(),
  discountType: z.enum(['NONE', 'PERCENTAGE', 'FIXED_LKR']),
  discountValue: z.number().finite().nonnegative(),
  discountBadge: z.string(),
  isPublished: z.boolean(),
  primaryShopBasePriceLkr: z.number().finite().nonnegative(),
  primaryStockQty: z.number().int().nonnegative(),
}).partial().strict();

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'CATALOG_CURATOR',
    'FINANCE_AUDITOR',
    'WAREHOUSE_DISPATCHER',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { id } = await params;
  const product = await getLiveProduct(id);
  if (!product) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }

  return NextResponse.json({ product });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = authenticateAdminApi(request, ['SUPER_ADMIN', 'CATALOG_CURATOR']);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  try {
    const { id } = await params;
    const body = await request.json();

    if (!body || Object.keys(body).length === 0) {
      return NextResponse.json({ error: 'Empty patch body' }, { status: 400 });
    }

    // Special handler if switching primary merchant
    if (typeof body.newPrimaryShopId === 'string' && body.newPrimaryShopId.trim()) {
      const switched = await updateLiveProduct(id, auth.user, { newPrimaryShopId: body.newPrimaryShopId });
      if (!switched) {
        return NextResponse.json(
          { error: 'Failed to switch primary merchant. Shop offer not found.' },
          { status: 400 }
        );
      }
      return NextResponse.json({ success: true, product: switched });
    }

    // Special handler for toggle publish
    if (body.action === 'TOGGLE_PUBLISH') {
      const toggled = await updateLiveProduct(id, auth.user, { togglePublish: true });
      if (!toggled) {
        return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, product: toggled, isPublished: toggled.isPublished });
    }

    const parsed = productPatch.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const current = await getLiveProduct(id);
    if (current &&
        (parsed.data.discountType ?? current.discountType) === 'PERCENTAGE' &&
        (parsed.data.discountValue ?? current.discountValue) > 100) {
      return NextResponse.json({ error: 'Percentage discount cannot exceed 100' }, { status: 400 });
    }

    const updated = await updateLiveProduct(id, auth.user, { patch: parsed.data });
    if (!updated) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, product: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Invalid request payload' },
      { status: 400 }
    );
  }
}
