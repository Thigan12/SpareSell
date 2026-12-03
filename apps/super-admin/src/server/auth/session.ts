import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import type {
  SuperAdminRole,
  SuperAdminSessionPayload,
  SuperAdminSessionUser,
  SuperAdminUser,
} from '@sparesell/shared';

export const ADMIN_SESSION_COOKIE = process.env.NODE_ENV === 'production'
  ? 'sparesell_admin_session_v2'
  : 'sparesell_admin_session';

const IS_PROD = process.env.NODE_ENV === 'production';
const IS_BUILD = process.env.NEXT_PHASE === 'phase-production-build';
const ENV_SECRET = process.env.SPARESELL_SUPER_ADMIN_SECRET;

// Fail startup if secret is missing or insecure in production mode (excluding next build phase)
if (IS_PROD && !IS_BUILD && (!ENV_SECRET || ENV_SECRET.length < 32)) {
  throw new Error(
    'FATAL: SPARESELL_SUPER_ADMIN_SECRET environment variable is missing or insecure in production mode. Must be at least 32 characters.'
  );
}

export const ADMIN_SESSION_SECRET =
  ENV_SECRET ?? 'sparesell-super-admin-dev-secret-key-2026-min-32-chars';

// 8 hours session TTL
const SESSION_TTL_MS = 1000 * 60 * 60 * 8;

export function hashPassword(password: string, salt: string): string {
  return `${salt}:${scryptSync(password, salt, 32).toString('hex')}`;
}

export function verifyPassword(password: string, storedHashWithSalt: string): boolean {
  try {
    const parts = storedHashWithSalt.split(':');
    if (parts.length !== 2) return false;
    const [salt, expectedHash] = parts;
    if (!salt || !expectedHash) return false;
    const computedHash = scryptSync(password, salt, 32).toString('hex');
    const computedBuf = Buffer.from(computedHash, 'utf8');
    const expectedBuf = Buffer.from(expectedHash, 'utf8');
    if (computedBuf.length !== expectedBuf.length) return false;
    return timingSafeEqual(computedBuf, expectedBuf);
  } catch {
    return false;
  }
}

interface SuperAdminCredentialRecord extends SuperAdminUser {
  passwordHash: string;
}

// Seeded official staff directory for all four operational roles
const SEEDED_SUPER_ADMINS: SuperAdminCredentialRecord[] = [
  {
    id: 'usr-admin-anura',
    name: 'Anura Jayasinghe',
    email: 'admin@sparesell.lk',
    role: 'SUPER_ADMIN',
    avatarUrl: '/brand/admin-avatar.webp',
    status: 'ACTIVE',
    passwordHash: hashPassword('SuperAdmin1@2026', 'salt_admin_anura_2026'),
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'usr-curator-dilshan',
    name: 'Dilshan Silva',
    email: 'catalog@sparesell.lk',
    role: 'CATALOG_CURATOR',
    avatarUrl: '/brand/curator-avatar.webp',
    status: 'ACTIVE',
    passwordHash: hashPassword('Curator1@2026', 'salt_curator_dilshan_2026'),
    createdAt: '2026-01-10T00:00:00.000Z',
  },
  {
    id: 'usr-finance-sachini',
    name: 'Sachini Gamage',
    email: 'finance@sparesell.lk',
    role: 'FINANCE_AUDITOR',
    avatarUrl: '/brand/finance-avatar.webp',
    status: 'ACTIVE',
    passwordHash: hashPassword('Finance1@2026', 'salt_finance_sachini_2026'),
    createdAt: '2026-01-15T00:00:00.000Z',
  },
  {
    id: 'usr-warehouse-rohan',
    name: 'Rohan Bandara',
    email: 'warehouse@sparesell.lk',
    role: 'WAREHOUSE_DISPATCHER',
    avatarUrl: '/brand/warehouse-avatar.webp',
    status: 'ACTIVE',
    passwordHash: hashPassword('Warehouse1@2026', 'salt_warehouse_rohan_2026'),
    createdAt: '2026-01-20T00:00:00.000Z',
  },
];

// In-memory rate limiting and account lockout
interface LockoutState {
  failedAttempts: number;
  lockedUntil: number;
}

const loginAttempts = new Map<string, LockoutState>();
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export function checkLockout(identifier: string): { isLocked: boolean; remainingSec: number } {
  const state = loginAttempts.get(identifier.toLowerCase());
  if (!state) return { isLocked: false, remainingSec: 0 };
  const now = Date.now();
  if (state.lockedUntil > now) {
    const remainingSec = Math.ceil((state.lockedUntil - now) / 1000);
    return { isLocked: true, remainingSec };
  }
  if (state.failedAttempts >= MAX_FAILED_ATTEMPTS && state.lockedUntil <= now) {
    loginAttempts.delete(identifier.toLowerCase());
  }
  return { isLocked: false, remainingSec: 0 };
}

export function recordFailedLogin(identifier: string): { isLocked: boolean; attemptsLeft: number } {
  const key = identifier.toLowerCase();
  const state = loginAttempts.get(key) ?? { failedAttempts: 0, lockedUntil: 0 };
  state.failedAttempts += 1;
  if (state.failedAttempts >= MAX_FAILED_ATTEMPTS) {
    state.lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
    loginAttempts.set(key, state);
    return { isLocked: true, attemptsLeft: 0 };
  }
  loginAttempts.set(key, state);
  return { isLocked: false, attemptsLeft: MAX_FAILED_ATTEMPTS - state.failedAttempts };
}

export function resetLockout(identifier: string): void {
  loginAttempts.delete(identifier.toLowerCase());
}

// Session Token Generation & Verification
export function createSessionToken(user: SuperAdminSessionUser): string {
  const now = Date.now();
  const payload: SuperAdminSessionPayload = {
    ...user,
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const jsonStr = JSON.stringify(payload);
  const encodedPayload = Buffer.from(jsonStr, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const signature = createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(encodedPayload)
    .digest('hex');

  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token: string): SuperAdminSessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  try {
    const expectedSig = createHmac('sha256', ADMIN_SESSION_SECRET)
      .update(encodedPayload)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    const providedBuf = Buffer.from(providedSig, 'utf8');
    if (expectedBuf.length !== providedBuf.length) return null;
    if (!timingSafeEqual(expectedBuf, providedBuf)) return null;

    const padded = encodedPayload
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(encodedPayload.length + ((4 - (encodedPayload.length % 4)) % 4), '=');
    const jsonStr = Buffer.from(padded, 'base64').toString('utf8');
    const payload = JSON.parse(jsonStr) as SuperAdminSessionPayload;

    if (!payload.exp || payload.exp < Date.now()) {
      return null;
    }
    if (!payload.userId || !payload.email || !payload.role) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

// User Lookups & Authentication
export function findAdminByEmail(email: string): SuperAdminCredentialRecord | null {
  const cleanEmail = email.trim().toLowerCase();
  const staff = SEEDED_SUPER_ADMINS.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!staff) return null;
  if (process.env.NODE_ENV !== 'production') return staff;

  const key = staff.id.toUpperCase().replaceAll('-', '_');
  const passwordHash = process.env[`SUPER_ADMIN_PASSWORD_HASH_${key}`];
  if (!passwordHash || passwordHash === staff.passwordHash) return null;
  return { ...staff, passwordHash };
}

export function verifyAdminCredentials(password: string, staff: SuperAdminCredentialRecord): boolean {
  if (!verifyPassword(password, staff.passwordHash)) return false;
  if (process.env.NODE_ENV !== 'production') return true;
  const demo = SEEDED_SUPER_ADMINS.find((account) => account.id === staff.id);
  return !demo || !verifyPassword(password, demo.passwordHash);
}

export function findAdminById(id: string): SuperAdminUser | null {
  const staff = SEEDED_SUPER_ADMINS.find((u) => u.id === id);
  if (!staff) return null;
  const { passwordHash: _hash, ...safeUser } = staff;
  return safeUser;
}

export async function getCurrentAdminSession(): Promise<SuperAdminSessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;
  return {
    userId: payload.userId,
    name: payload.name,
    email: payload.email,
    role: payload.role,
  };
}

export async function requireAdminSession(): Promise<SuperAdminSessionUser> {
  const session = await getCurrentAdminSession();
  if (!session) {
    throw new Error('UNAUTHORIZED');
  }
  return session;
}

export async function requireRole(
  allowedRoles: SuperAdminRole[]
): Promise<SuperAdminSessionUser> {
  const session = await requireAdminSession();
  if (!allowedRoles.includes(session.role)) {
    throw new Error('FORBIDDEN');
  }
  return session;
}

export function getAdminSessionCookieOptions(isHttps = false, maxAgeSeconds = 60 * 60 * 8) {
  return {
    name: ADMIN_SESSION_COOKIE,
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
    secure: isHttps || process.env.SPARESELL_COOKIE_SECURE === 'true',
  };
}
