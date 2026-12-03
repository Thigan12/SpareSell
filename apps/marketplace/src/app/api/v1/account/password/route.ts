import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@sparesell/database';
import { changePasswordSchema } from '@sparesell/shared';
import {
  getCustomerSession,
  hashPasswordScrypt,
  isSameOriginRequest,
  verifyPasswordScrypt,
} from '@/server/customer-session';

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const session = await getCustomerSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const parsed = changePasswordSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid password fields' },
      { status: 400 }
    );
  }

  try {
    const customer = await prisma.marketplaceCustomer.findUnique({
      where: { id: session.customerId },
      select: { passwordHash: true },
    });
    const valid = await verifyPasswordScrypt(
      parsed.data.currentPassword,
      customer?.passwordHash
    );
    if (!valid) {
      return NextResponse.json(
        { error: 'Current password is incorrect' },
        { status: 400 }
      );
    }

    const newHash = await hashPasswordScrypt(parsed.data.newPassword);
    await prisma.$transaction([
      prisma.marketplaceCustomer.update({
        where: { id: session.customerId },
        data: { passwordHash: newHash },
      }),
      prisma.marketplaceSession.deleteMany({
        where: {
          customerId: session.customerId,
          NOT: { tokenHash: session.tokenHash },
        },
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: 'Could not update password' },
      { status: 503 }
    );
  }
}
