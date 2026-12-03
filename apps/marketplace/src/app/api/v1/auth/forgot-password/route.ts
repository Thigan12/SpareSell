import { NextRequest, NextResponse } from 'next/server';
import {
  passwordResetEmail,
  prisma,
  sendTransactionalEmail,
} from '@sparesell/database';
import { forgotPasswordSchema } from '@sparesell/shared';
import {
  isSameOriginRequest,
  issueCustomerAuthToken,
} from '@/server/customer-session';

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const parsed = forgotPasswordSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Enter a valid email address' },
      { status: 400 }
    );
  }

  try {
    const customer = await prisma.marketplaceCustomer.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
      select: { id: true, fullName: true, email: true },
    });

    if (customer) {
      const token = await issueCustomerAuthToken(
        customer.id,
        'PASSWORD_RESET',
        60 * 60 * 1000
      );
      const resetUrl = `${request.nextUrl.origin}/reset-password?token=${token}`;
      const tpl = passwordResetEmail(customer.fullName, resetUrl);
      await sendTransactionalEmail({
        to: customer.email,
        ...tpl,
        entityId: customer.id,
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: 'Unable to process password reset request' },
      { status: 503 }
    );
  }
}
