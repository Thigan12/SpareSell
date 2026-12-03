import { NextRequest, NextResponse } from 'next/server';
import { emailVerificationEmail, sendTransactionalEmail } from '@sparesell/database';
import {
  getCustomerSession,
  isSameOriginRequest,
  issueCustomerAuthToken,
} from '@/server/customer-session';

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const session = await getCustomerSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }
  if (session.customer.emailVerifiedAt) {
    return NextResponse.json({ success: true, alreadyVerified: true });
  }

  try {
    const token = await issueCustomerAuthToken(
      session.customerId,
      'EMAIL_VERIFY',
      24 * 60 * 60 * 1000
    );
    const verifyUrl = `${request.nextUrl.origin}/verify-email?token=${token}`;
    const tpl = emailVerificationEmail(session.customer.fullName, verifyUrl);
    await sendTransactionalEmail({
      to: session.customer.email,
      ...tpl,
      entityId: session.customerId,
    });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: 'Could not send verification email' },
      { status: 503 }
    );
  }
}
