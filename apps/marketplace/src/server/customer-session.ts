import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';
import { prisma } from '@sparesell/database';
import type { NextRequest } from 'next/server';

const deriveKey = promisify(scrypt);

export function readSessionTokenHash(request: NextRequest): string | null {
  const token = request.cookies.get('sparesell_customer')?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return createHash('sha256').update(token).digest('hex');
}

export async function getCustomerAccountId(
  request: NextRequest
): Promise<string | null> {
  const tokenHash = readSessionTokenHash(request);
  if (!tokenHash) return null;
  const session = await prisma.marketplaceSession.findUnique({
    where: { tokenHash },
    select: { customerId: true, expiresAt: true },
  });
  return session && session.expiresAt.getTime() > Date.now()
    ? session.customerId
    : null;
}

export async function getCustomerSession(request: NextRequest) {
  const tokenHash = readSessionTokenHash(request);
  if (!tokenHash) return null;
  const session = await prisma.marketplaceSession.findUnique({
    where: { tokenHash },
    select: {
      tokenHash: true,
      customerId: true,
      expiresAt: true,
      customer: {
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          emailVerifiedAt: true,
          savedAddressesJson: true,
        },
      },
    },
  });
  if (!session || session.expiresAt.getTime() <= Date.now()) return null;
  return session;
}

export function isSameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (
    origin &&
    origin !== request.nextUrl.origin &&
    request.headers.get('sec-fetch-site') !== 'same-origin'
  ) {
    return false;
  }
  return true;
}

export async function hashPasswordScrypt(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const hash = (await deriveKey(password, salt, 32)) as Buffer;
  return `${salt}:${hash.toString('hex')}`;
}

export async function verifyPasswordScrypt(
  password: string,
  storedHash: string | undefined | null
): Promise<boolean> {
  const [salt, hash] = storedHash?.split(':') ?? [
    'missing-customer',
    '00'.repeat(32),
  ];
  const expected = Buffer.from(hash ?? '', 'hex');
  const entered = (await deriveKey(password, salt!, 32)) as Buffer;
  return (
    Boolean(storedHash) &&
    expected.length === entered.length &&
    timingSafeEqual(expected, entered)
  );
}

export async function issueCustomerAuthToken(
  customerId: string,
  purpose: 'EMAIL_VERIFY' | 'PASSWORD_RESET',
  ttlMs: number
): Promise<string> {
  const rawToken = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(rawToken).digest('hex');

  await prisma.marketplaceAuthToken.updateMany({
    where: { customerId, purpose, consumedAt: null },
    data: { consumedAt: new Date() },
  });

  await prisma.marketplaceAuthToken.create({
    data: {
      customerId,
      purpose,
      tokenHash,
      expiresAt: new Date(Date.now() + ttlMs),
    },
  });

  return rawToken;
}
