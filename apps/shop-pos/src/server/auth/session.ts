import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import type { ShopRole, ShopSessionUser } from '@sparesell/shared';

export const SHOP_SESSION_COOKIE = process.env.NODE_ENV === 'production'
  ? 'sparesell_pos_session_v2'
  : 'sparesell_pos_session';

const IS_PROD = process.env.NODE_ENV === 'production';
const IS_BUILD = process.env.NEXT_PHASE === 'phase-production-build';
const ENV_SECRET = process.env.SPARESELL_POS_SECRET;

// Fail startup if secret is missing or insecure in production mode (excluding next build phase)
if (IS_PROD && !IS_BUILD && (!ENV_SECRET || ENV_SECRET.length < 32)) {
  throw new Error(
    'FATAL: SPARESELL_POS_SECRET environment variable is missing or insecure in production mode.'
  );
}

const SESSION_SECRET =
  ENV_SECRET ?? 'sparesell-lk-pos-dev-secret-2026-change-in-prod';

const SESSION_TTL_MS = 1000 * 60 * 60 * 12;

function hashPassword(password: string, salt: string): string {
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

interface StaffCredentialRecord extends ShopSessionUser {
  passwordHash: string;
  ownerPin?: string;
}

// Passwords securely hashed with salt (never stored in plain text)
const SEEDED_STAFF: StaffCredentialRecord[] = [
  {
    userId: 'usr-cmb-owner',
    shopId: 'SHP-01',
    shopCode: 'CMB-01',
    shopName: 'Colombo Genuine Motors',
    name: 'Kasun Perera',
    email: 'owner@colombomotors.lk',
    role: 'SHOP_OWNER',
    passwordHash: hashPassword('Shop1@2026', 's1_salt_cmb_owner_2026'),
    ownerPin: '2026',
  },
  {
    userId: 'usr-cmb-cashier',
    shopId: 'SHP-01',
    shopCode: 'CMB-01',
    shopName: 'Colombo Genuine Motors',
    name: 'Nimali Silva',
    email: 'cashier@colombomotors.lk',
    role: 'SHOP_CASHIER',
    passwordHash: hashPassword('Cashier1@2026', 's1_salt_cmb_cashier_2026'),
  },
  {
    userId: 'usr-jaf-owner',
    shopId: 'SHP-02',
    shopCode: 'JAF-02',
    shopName: 'Jaffna Auto Spares',
    name: 'Suresh Kumar',
    email: 'owner@jaffnaauto.lk',
    role: 'SHOP_OWNER',
    passwordHash: hashPassword('Shop2@2026', 's2_salt_jaf_owner_2026'),
    ownerPin: '2026',
  },
  {
    userId: 'usr-jaf-cashier',
    shopId: 'SHP-02',
    shopCode: 'JAF-02',
    shopName: 'Jaffna Auto Spares',
    name: 'Kajan Nathan',
    email: 'cashier@jaffnaauto.lk',
    role: 'SHOP_CASHIER',
    passwordHash: hashPassword('Cashier2@2026', 's2_salt_jaf_cashier_2026'),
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

interface SignedSessionPayload extends ShopSessionUser {
  exp: number;
}

function computeSignature(encodedPayload: string): string {
  return createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('hex');
}

export function signShopSession(user: ShopSessionUser): string {
  const payload: SignedSessionPayload = {
    ...user,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const sig = computeSignature(encoded);
  return `${encoded}.${sig}`;
}

export function verifyShopSessionToken(
  token?: string | null
): ShopSessionUser | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = computeSignature(encoded);
  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as Partial<SignedSessionPayload>;

    if (
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now() ||
      !parsed.userId ||
      !parsed.shopId ||
      !parsed.shopCode ||
      !parsed.shopName ||
      !parsed.name ||
      !parsed.email ||
      (parsed.role !== 'SHOP_OWNER' && parsed.role !== 'SHOP_CASHIER')
    ) {
      return null;
    }

    return {
      userId: parsed.userId,
      shopId: parsed.shopId,
      shopCode: parsed.shopCode,
      shopName: parsed.shopName,
      name: parsed.name,
      email: parsed.email,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}

export type AuthResult =
  | { success: true; user: ShopSessionUser }
  | { success: false; locked: true; retryAfterSeconds: number; error: string }
  | { success: false; locked: false; remainingAttempts: number; error: string };

export async function authenticateShopStaff(
  email: string,
  password: string
): Promise<AuthResult> {
  const normalized = email.trim().toLowerCase();
  const now = Date.now();

  const attemptState = loginAttempts.get(normalized);
  if (attemptState && attemptState.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((attemptState.lockedUntil - now) / 1000);
    return {
      success: false,
      locked: true,
      retryAfterSeconds,
      error: `Account is temporarily locked due to excessive failed attempts. Please try again in ${retryAfterSeconds} seconds.`,
    };
  }

  const staff = SEEDED_STAFF.find(
    (entry) => entry.email.toLowerCase() === normalized
  );

  const key = staff?.userId.toUpperCase().replaceAll('-', '_');
  const passwordHash = process.env.NODE_ENV === 'production'
    ? process.env[`SHOP_POS_PASSWORD_HASH_${key}`]
    : staff?.passwordHash;
  const isValidPassword = staff && passwordHash &&
    verifyPassword(password, passwordHash) &&
    (process.env.NODE_ENV !== 'production' || !verifyPassword(password, staff.passwordHash));

  if (!isValidPassword) {
    // Artificial delay on failed attempt to mitigate timing/brute-force attacks
    await new Promise((r) => setTimeout(r, 400));

    const currentAttempts = (attemptState?.failedAttempts ?? 0) + 1;
    if (currentAttempts >= MAX_FAILED_ATTEMPTS) {
      const lockedUntil = now + LOCKOUT_DURATION_MS;
      loginAttempts.set(normalized, {
        failedAttempts: currentAttempts,
        lockedUntil,
      });
      return {
        success: false,
        locked: true,
        retryAfterSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
        error: `Too many failed login attempts. Account locked for 15 minutes.`,
      };
    } else {
      loginAttempts.set(normalized, {
        failedAttempts: currentAttempts,
        lockedUntil: 0,
      });
      return {
        success: false,
        locked: false,
        remainingAttempts: MAX_FAILED_ATTEMPTS - currentAttempts,
        error: 'Invalid shop staff email or password',
      };
    }
  }

  // Clear failed attempts counter on successful login
  loginAttempts.delete(normalized);

  return {
    success: true,
    user: {
      userId: staff.userId,
      shopId: staff.shopId,
      shopCode: staff.shopCode,
      shopName: staff.shopName,
      name: staff.name,
      email: staff.email,
      role: staff.role,
    },
  };
}

export function verifyOwnerPin(shopId: string, pin?: string): boolean {
  if (!pin) return false;
  const normalizedPin = pin.trim();
  const owner = SEEDED_STAFF.find(
    (s) => s.shopId === shopId && s.role === 'SHOP_OWNER'
  );
  if (!owner || !owner.ownerPin) return false;
  if (process.env.NODE_ENV !== 'production') return normalizedPin === owner.ownerPin;
  const shopKey = shopId.toUpperCase().replaceAll('-', '_');
  const pinHash = process.env[`SHOP_POS_OWNER_PIN_HASH_${shopKey}`];
  return normalizedPin !== owner.ownerPin && Boolean(pinHash && verifyPassword(normalizedPin, pinHash));
}

export async function getServerShopSession(): Promise<ShopSessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SHOP_SESSION_COOKIE)?.value;
  return verifyShopSessionToken(token);
}

export function isShopOwner(role: ShopRole): boolean {
  return role === 'SHOP_OWNER';
}

export function getSessionCookieOptions(isHttps = false, maxAgeSeconds = 60 * 60 * 12) {
  return {
    name: SHOP_SESSION_COOKIE,
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
    secure: isHttps || process.env.SPARESELL_COOKIE_SECURE === 'true',
  };
}
