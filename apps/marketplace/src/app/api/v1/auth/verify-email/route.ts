import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@sparesell/database';
import { z } from 'zod';
import { isSameOriginRequest } from '@/server/customer-session';

const verifySchema = z.object({
  token: z.string().trim().regex(/^[0-9a-f]{64}$/, 'Invalid verification token'),
});

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const parsed = verifySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid verification link' }, { status: 400 });
  }

  const tokenHash = createHash('sha256').update(parsed.data.token).digest('hex');
  try {
    const record = await prisma.marketplaceAuthToken.findUnique({
      where: { tokenHash },
      select: { id: true, customerId: true, purpose: true, expiresAt: true, consumedAt: true },
    });

    if (
      !record ||
      record.purpose !== 'EMAIL_VERIFY' ||
      record.consumedAt !== null ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: 'Verification link is invalid or has expired' },
        { status: 400 }
      );
    }

    const now = new Date();
    await prisma.$transaction([
      prisma.marketplaceCustomer.update({
        where: { id: record.customerId },
        data: { emailVerifiedAt: now },
      }),
      prisma.marketplaceAuthToken.update({
        where: { id: record.id },
        data: { consumedAt: now },
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: 'Unable to verify email right now' },
      { status: 503 }
    );
  }
}
