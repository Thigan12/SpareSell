import { NextRequest, NextResponse } from 'next/server';

const SHOP_SESSION_COOKIE = process.env.NODE_ENV === 'production'
  ? 'sparesell_pos_session_v2'
  : 'sparesell_pos_session';

const SESSION_SECRET =
  process.env.SPARESELL_POS_SECRET ??
  'sparesell-lk-pos-dev-secret-2026-change-in-prod';

const textEncoder = new TextEncoder();

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i]!.toString(16).padStart(2, '0');
  }
  return hex;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hasValidEdgeSession(token?: string): Promise<boolean> {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return false;

  try {
    const key = await crypto.subtle.importKey(
      'raw',
      textEncoder.encode(SESSION_SECRET),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sigBuffer = await crypto.subtle.sign(
      'HMAC',
      key,
      textEncoder.encode(encoded)
    );
    const expectedSig = toHex(sigBuffer);
    if (!constantTimeEqualHex(providedSig, expectedSig)) {
      return false;
    }

    const payloadBytes = base64UrlToUint8Array(encoded);
    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      exp?: number;
      shopId?: string;
    };
    return (
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now() &&
      typeof parsed.shopId === 'string' &&
      parsed.shopId.length > 0
    );
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SHOP_SESSION_COOKIE)?.value;
  const isAuthenticated = await hasValidEdgeSession(token);

  if (pathname === '/login') {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL('/overview', request.url));
    }
    return NextResponse.next();
  }

  if (!isAuthenticated) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|brand|icon\\.png|favicon\\.ico).*)',
  ],
};
