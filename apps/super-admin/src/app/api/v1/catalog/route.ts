import { fitmentRulesSchema, partDetailsSchema } from '@sparesell/shared';
import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { listLiveProducts, createLiveProduct } from '@/server/services/live-catalog';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'CATALOG_CURATOR',
    'FINANCE_AUDITOR',
    'WAREHOUSE_DISPATCHER',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { searchParams } = request.nextUrl;
  const category = searchParams.get('category') ?? undefined;
  const brand = searchParams.get('brand') ?? undefined;
  const search = searchParams.get('search') ?? undefined;
  const publishedParam = searchParams.get('published');
  const published =
    publishedParam === 'true' ? true : publishedParam === 'false' ? false : undefined;

  const products = await listLiveProducts({
    category,
    brand,
    search,
    published,
  });

  return NextResponse.json({ products, total: products.length });
}

export async function POST(request: NextRequest) {
  const auth = authenticateAdminApi(request, ['SUPER_ADMIN', 'CATALOG_CURATOR']);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  try {
    const body = await request.json();
    const {
      name,
      sku,
      mpn,
      brand,
      category,
      condition,
      shortDescription,
      salePriceLkr,
      regularPriceLkr,
      primaryShopId,
      primaryShopName,
      primaryCity,
      primaryShopBasePriceLkr,
      primaryStockQty,
      imageWebp,
      compatibleVehicles,
      specifications,
    } = body ?? {};

    if (!name || !sku || !brand || !category || typeof salePriceLkr !== 'number') {
      return NextResponse.json(
        { error: 'Missing mandatory fields: name, sku, brand, category, salePriceLkr.' },
        { status: 400 }
      );
    }

    const fitment = fitmentRulesSchema.safeParse(body.fitmentRules ?? []);
    const details = partDetailsSchema.optional().safeParse(body.partDetails);
    if (!fitment.success || !details.success) {
      return NextResponse.json({ error: 'Check vehicle fitment and part details' }, { status: 400 });
    }

    const created = await createLiveProduct(
      {
        name,
        sku,
        mpn: mpn ?? sku,
        brand,
        category,
        condition: condition ?? 'NEW_OEM',
        shortDescription: shortDescription ?? '',
        salePriceLkr,
        regularPriceLkr: regularPriceLkr ?? salePriceLkr,
        discountType: 'NONE',
        discountValue: 0,
        isPublished: typeof body.isPublished === 'boolean' ? body.isPublished : false,
        primaryShopId: primaryShopId ?? 'SHP-01',
        primaryShopName: primaryShopName ?? 'Colombo Genuine Motors',
        primaryCity: primaryCity ?? 'Pettah',
        primaryShopBasePriceLkr: primaryShopBasePriceLkr ?? Math.round(salePriceLkr * 0.8),
        primaryStockQty: primaryStockQty ?? 0,
        secondaryOffers: [],
        compatibleVehicles: Array.isArray(compatibleVehicles) ? compatibleVehicles : [],
        compatibleEngines: [],
        fitmentNote: typeof body.fitmentNote === 'string' ? body.fitmentNote : '',
        fitmentRules: fitment.data,
        partDetails: details.data,
        specifications: Array.isArray(specifications) ? specifications : [],
        imageWebp: imageWebp ?? '/images/products/oil-filter-90915.webp',
        galleryImages: [imageWebp ?? '/images/products/oil-filter-90915.webp'],
      },
      auth.user,
      typeof body.feedItemId === 'string' ? body.feedItemId : undefined
    );

    return NextResponse.json({ success: true, product: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Invalid request payload' },
      { status: 400 }
    );
  }
}
