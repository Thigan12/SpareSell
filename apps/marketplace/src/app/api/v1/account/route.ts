import { NextRequest, NextResponse } from 'next/server';
import { Prisma, prisma } from '@sparesell/database';
import {
  accountProfileSchema,
  SUPPORTED_DISTRICTS,
  type SavedAddress,
} from '@sparesell/shared';
import {
  getCustomerSession,
  isSameOriginRequest,
} from '@/server/customer-session';

function parseSavedAddresses(raw: Prisma.JsonValue | null): SavedAddress[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (entry): entry is SavedAddress & Prisma.JsonObject =>
      Boolean(entry) &&
      typeof entry === 'object' &&
      !Array.isArray(entry) &&
      typeof (entry as Record<string, unknown>).id === 'string' &&
      typeof (entry as Record<string, unknown>).address === 'string'
  );
}

export async function GET(request: NextRequest) {
  const session = await getCustomerSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }
  const { customer } = session;
  return NextResponse.json(
    {
      account: {
        email: customer.email,
        fullName: customer.fullName,
        phone: customer.phone,
        emailVerifiedAt: customer.emailVerifiedAt?.toISOString() ?? null,
        savedAddresses: parseSavedAddresses(customer.savedAddressesJson),
      },
    },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}

export async function PATCH(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const session = await getCustomerSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const parsed = accountProfileSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid account update' },
      { status: 400 }
    );
  }

  const { fullName, phone, savedAddresses } = parsed.data;
  if (savedAddresses) {
    for (const entry of savedAddresses) {
      if (!SUPPORTED_DISTRICTS.some((d) => d === entry.district)) {
        return NextResponse.json(
          { error: `District "${entry.district}" is not supported` },
          { status: 400 }
        );
      }
    }
  }

  try {
    const updated = await prisma.marketplaceCustomer.update({
      where: { id: session.customerId },
      data: {
        ...(fullName !== undefined ? { fullName } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(savedAddresses !== undefined
          ? { savedAddressesJson: savedAddresses as unknown as Prisma.InputJsonValue }
          : {}),
      },
      select: {
        email: true,
        fullName: true,
        phone: true,
        emailVerifiedAt: true,
        savedAddressesJson: true,
      },
    });

    return NextResponse.json({
      account: {
        email: updated.email,
        fullName: updated.fullName,
        phone: updated.phone,
        emailVerifiedAt: updated.emailVerifiedAt?.toISOString() ?? null,
        savedAddresses: parseSavedAddresses(updated.savedAddressesJson),
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to update account settings' },
      { status: 503 }
    );
  }
}
