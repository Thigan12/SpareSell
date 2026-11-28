import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { catalogStore } from '@/server/services/catalog-store';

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
  const product = catalogStore.getProductById(id);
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
    if (body.newPrimaryShopId) {
      const switched = catalogStore.setPrimaryMerchant(
        id,
        body.newPrimaryShopId,
        auth.user
      );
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
      const toggled = catalogStore.togglePublish(id, auth.user);
      if (!toggled) {
        return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, ...toggled });
    }

    const updated = catalogStore.updateProduct(id, body, auth.user);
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
