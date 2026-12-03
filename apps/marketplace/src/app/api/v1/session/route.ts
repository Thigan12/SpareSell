import {
  isSameOriginRequest,
  readSessionTokenHash,
} from '@/server/customer-session';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@sparesell/database';

const cookieName = 'sparesell_customer';

export async function GET(request: NextRequest) {
  const tokenHash = readSessionTokenHash(request);
  const session = tokenHash
    ? await prisma.marketplaceSession.findUnique({
        where: { tokenHash },
        select: {
          expiresAt: true,
          customer: {
            select: {
              fullName: true,
              email: true,
              emailVerifiedAt: true,
            },
          },
        },
      })
    : null;

  const active =
    session && session.expiresAt.getTime() > Date.now()
      ? {
          fullName: session.customer.fullName,
          email: session.customer.email,
          emailVerified: Boolean(session.customer.emailVerifiedAt),
        }
      : null;

  return NextResponse.json(
    { customer: active },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}

export async function DELETE(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  const tokenHash = readSessionTokenHash(request);
  if (tokenHash) {
    await prisma.marketplaceSession.deleteMany({ where: { tokenHash } });
  }
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(cookieName);
  return response;
}
