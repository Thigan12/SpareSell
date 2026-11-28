import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { catalogStore } from '@/server/services/catalog-store';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, ['SUPER_ADMIN', 'CATALOG_CURATOR']);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { searchParams } = request.nextUrl;
  const status = searchParams.get('status') ?? undefined;

  const items = catalogStore.getRawFeed({ status });
  return NextResponse.json({ items, total: items.length });
}

export async function POST(request: NextRequest) {
  const auth = authenticateAdminApi(request, ['SUPER_ADMIN', 'CATALOG_CURATOR']);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  try {
    const body = await request.json();
    const { id, action } = body ?? {};

    if (!id) {
      return NextResponse.json({ error: 'Feed item ID is required' }, { status: 400 });
    }

    if (action === 'DISMISS') {
      const ok = catalogStore.dismissRawFeedItem(id);
      return NextResponse.json({ success: ok });
    }

    return NextResponse.json({ success: true, message: 'Processed feed item' });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Invalid request payload' },
      { status: 400 }
    );
  }
}
