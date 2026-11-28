import { NextResponse } from 'next/server';
import type { ShopSessionUser } from '@sparesell/shared';
import { getServerShopSession } from './session';

export function noStoreJson(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}

export async function requireShopSession(): Promise<
  | { session: ShopSessionUser; errorResponse?: never }
  | { session?: never; errorResponse: NextResponse }
> {
  const session = await getServerShopSession();
  if (!session) {
    return {
      errorResponse: noStoreJson(
        { error: 'Authentication required. Please sign in to your partner shop.' },
        401
      ),
    };
  }
  return { session };
}
