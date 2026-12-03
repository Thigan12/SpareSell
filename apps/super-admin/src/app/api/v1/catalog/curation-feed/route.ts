import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminApi } from '@/server/auth/api-auth';
import { dismissLiveFeed, linkLiveFeed, listLiveFeed } from '@/server/services/live-curation';

export async function GET(request: NextRequest) {
  const auth = authenticateAdminApi(request, ['SUPER_ADMIN', 'CATALOG_CURATOR']);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { searchParams } = request.nextUrl;
  const status = searchParams.get('status') ?? undefined;

  const items = await listLiveFeed(status);
  return NextResponse.json({ items, total: items.length });
}

export async function POST(request: NextRequest) {
  const auth = authenticateAdminApi(request, ['SUPER_ADMIN', 'CATALOG_CURATOR']);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  try {
    const body = await request.json();
    const { feedItemId: id, action } = body ?? {};

    if (typeof id !== 'string' || !id) {
      return NextResponse.json({ error: 'Feed item ID is required' }, { status: 400 });
    }

    if (action === 'LINK' && typeof body.productId === 'string') {
      await linkLiveFeed(id, body.productId, auth.user);
      return NextResponse.json({ success: true });
    }

    if (action === 'DISMISS') {
      const ok = await dismissLiveFeed(id);
      return NextResponse.json(ok ? { success: true } : { error: 'Feed item is no longer pending' }, { status: ok ? 200 : 409 });
    }

    return NextResponse.json({ error: 'Unsupported feed action' }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Invalid request payload' },
      { status: 400 }
    );
  }
}
