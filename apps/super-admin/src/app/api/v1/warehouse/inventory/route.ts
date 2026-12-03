import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { getLiveWarehouseInventory } from '@/server/services/live-warehouse';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, [
    'SUPER_ADMIN',
    'WAREHOUSE_DISPATCHER',
  ]);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { searchParams } = new URL(request.url);
  const lowStockOnly = searchParams.get('lowStockOnly') === 'true';
  const search = searchParams.get('search') || undefined;

  const { inventory, summary } = await getLiveWarehouseInventory({
    lowStockOnly,
    search,
  });

  return NextResponse.json({
    inventory,
    summary,
  });
}
