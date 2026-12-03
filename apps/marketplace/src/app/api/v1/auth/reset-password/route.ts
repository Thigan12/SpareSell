import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@sparesell/database';
import { resetPasswordSchema } from '@sparesell/shared';
import {
  hashPasswordScrypt,
  isSameOriginRequest,
} from '@/server/customer-session';

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const parsed = resetPasswordSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid password reset request' },
      { status: 400 }
    );
  }

  const tokenHash = createHash('sha256').update(parsed.data.token).digest('hex');
  try {
    const record = await prisma.marketplaceAuthToken.findUnique({
      where: { tokenHash },
      select: { id: true, customerId: true, purpose: true, expiresAt: true, consumedAt: true },
    });

    if (
      !record ||
      record.purpose !== 'PASSWORD_RESET' ||
      record.consumedAt !== null ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: 'Password reset link is invalid or has expired' },
        { status: 400 }
      );
    }

    const passwordHash = await hashPasswordScrypt(parsed.data.password);
    const now = new Date();

    await prisma.$transaction([
      prisma.marketplaceCustomer.update({
        where: { id: record.customerId },
        data: { passwordHash },
      }),
      prisma.marketplaceAuthToken.update({
        where: { id: record.id },
        data: { consumedAt: now },
      }),
      prisma.marketplaceSession.deleteMany({
        where: { customerId: record.customerId },
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: 'Could not reset password right now' },
      { status: 503 }
    );
  }
}
