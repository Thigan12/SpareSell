import { NextRequest, NextResponse } from 'next/server';
import type { SuperAdminRole } from '@sparesell/shared';

const ADMIN_SESSION_COOKIE = process.env.NODE_ENV === 'production'
  ? 'sparesell_admin_session_v2'
  : 'sparesell_admin_session';

const SESSION_SECRET =
  process.env.SPARESELL_SUPER_ADMIN_SECRET ??
  'sparesell-super-admin-dev-secret-key-2026-min-32-chars';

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

interface ParsedEdgeSession {
  userId: string;
  email: string;
  role: SuperAdminRole;
  exp: number;
}

async function verifyEdgeSession(token?: string): Promise<ParsedEdgeSession | null> {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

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
      return null;
    }

    const payloadBytes = base64UrlToUint8Array(encoded);
    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as ParsedEdgeSession;

    if (!parsed.exp || parsed.exp < Date.now() || !parsed.userId || !parsed.role) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

// Role-Based Access Matrix for console sections
const ROUTE_ROLE_PERMISSIONS: Array<{
  prefix: string;
  allowedRoles: SuperAdminRole[];
}> = [
  {
    prefix: '/catalog',
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR'],
  },
  {
    prefix: '/pricing-discounts',
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR'],
  },
  {
    prefix: '/shops',
    allowedRoles: ['SUPER_ADMIN', 'CATALOG_CURATOR', 'FINANCE_AUDITOR'],
  },
  {
    prefix: '/payments',
    allowedRoles: ['SUPER_ADMIN', 'FINANCE_AUDITOR'],
  },
  {
    prefix: '/warehouse',
    allowedRoles: ['SUPER_ADMIN', 'WAREHOUSE_DISPATCHER'],
  },
  {
    prefix: '/audit-logs',
    allowedRoles: ['SUPER_ADMIN', 'FINANCE_AUDITOR'],
  },
  {
    prefix: '/settings',
    allowedRoles: ['SUPER_ADMIN'],
  },
  {
    prefix: '/orders',
    allowedRoles: [
      'SUPER_ADMIN',
      'CATALOG_CURATOR',
      'FINANCE_AUDITOR',
      'WAREHOUSE_DISPATCHER',
    ],
  },
  {
    prefix: '/overview',
    allowedRoles: [
      'SUPER_ADMIN',
      'CATALOG_CURATOR',
      'FINANCE_AUDITOR',
      'WAREHOUSE_DISPATCHER',
    ],
  },
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Bypassed paths (static assets, public logos, Next.js chunks, api auth endpoints)
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/brand') ||
    pathname === '/icon.png' ||
    pathname === '/favicon.ico' ||
    pathname === '/api/v1/auth/login'
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const session = await verifyEdgeSession(token);

  // If user visits /login
  if (pathname === '/login') {
    if (session) {
      return NextResponse.redirect(new URL('/overview', request.url));
    }
    return NextResponse.next();
  }

  // If user visits root path /
  if (pathname === '/') {
    if (session) {
      return NextResponse.redirect(new URL('/overview', request.url));
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // For Console Pages
  if (!session) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Check RBAC route permissions
  for (const rule of ROUTE_ROLE_PERMISSIONS) {
    if (pathname.startsWith(rule.prefix)) {
      if (!rule.allowedRoles.includes(session.role)) {
        // Redirect to overview with forbidden query flag
        const forbiddenUrl = new URL('/overview', request.url);
        forbiddenUrl.searchParams.set('forbidden', '1');
        forbiddenUrl.searchParams.set('role', session.role);
        forbiddenUrl.searchParams.set('target', pathname);
        return NextResponse.redirect(forbiddenUrl);
      }
      break;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|brand|icon\\.png|favicon\\.ico).*)',
  ],
};
