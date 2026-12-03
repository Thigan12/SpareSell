import {
  getCustomerSession,
  hashPasswordScrypt,
  isSameOriginRequest,
  issueCustomerAuthToken,
  verifyPasswordScrypt,
} from '@/server/customer-session';
import { createHash, randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  emailVerificationEmail,
  Prisma,
  prisma,
  sendTransactionalEmail,
  supportNotificationEmail,
} from '@sparesell/database';
import {
  customerLoginSchema,
  customerRegisterSchema,
  merchantApplySchema,
  supportTicketSchema,
} from '@sparesell/shared';

const sessionLifetimeSeconds = 7 * 24 * 60 * 60;

async function sessionResponse(customerId: string, status: number) {
  const token = randomBytes(32).toString('hex');
  await prisma.marketplaceSession.create({
    data: {
      customerId,
      tokenHash: createHash('sha256').update(token).digest('hex'),
      expiresAt: new Date(Date.now() + sessionLifetimeSeconds * 1000),
    },
  });

  const response = NextResponse.json({ success: true }, { status });
  response.cookies.set('sparesell_customer', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: sessionLifetimeSeconds,
  });
  return response;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ action: string }> }
) {
  const { action } = await params;
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return NextResponse.json({ error: 'JSON request required' }, { status: 415 });
  }

  const rawBody = await request.text();
  if (rawBody.length > 16_384) {
    return NextResponse.json({ error: 'Request is too large' }, { status: 413 });
  }
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  try {
    if (action === 'login') {
      const parsed = customerLoginSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid login details' }, { status: 400 });
      }
      const customer = await prisma.marketplaceCustomer.findUnique({
        where: { email: parsed.data.email.toLowerCase() },
      });
      const valid = await verifyPasswordScrypt(
        parsed.data.password,
        customer?.passwordHash
      );
      if (!customer || !valid) {
        return NextResponse.json(
          { error: 'Invalid email or password' },
          { status: 401 }
        );
      }
      return await sessionResponse(customer.id, 200);
    }

    if (action === 'register') {
      const parsed = customerRegisterSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Invalid registration details' },
          { status: 400 }
        );
      }
      const { password, email, ...profile } = parsed.data;
      const passwordHash = await hashPasswordScrypt(password);
      const customer = await prisma.marketplaceCustomer.create({
        data: {
          ...profile,
          email: email.toLowerCase(),
          passwordHash,
        },
      });

      const verifyToken = await issueCustomerAuthToken(
        customer.id,
        'EMAIL_VERIFY',
        24 * 60 * 60 * 1000
      );
      const verifyUrl = `${request.nextUrl.origin}/verify-email?token=${verifyToken}`;
      const tpl = emailVerificationEmail(customer.fullName, verifyUrl);
      await sendTransactionalEmail({
        to: customer.email,
        ...tpl,
        entityId: customer.id,
      });

      return NextResponse.json(
        { success: true, customerId: customer.id },
        { status: 201 }
      );
    }

    if (action === 'merchant') {
      const parsed = merchantApplySchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Invalid merchant application' },
          { status: 400 }
        );
      }
      const application = await prisma.merchantApplication.create({
        data: {
          ...parsed.data,
          ownerEmail: parsed.data.ownerEmail.toLowerCase(),
          brNumber: parsed.data.brNumber.toUpperCase(),
        },
      });
      return NextResponse.json({ id: application.id }, { status: 201 });
    }

    if (action === 'support') {
      const parsed = supportTicketSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Invalid support request' },
          { status: 400 }
        );
      }
      const {
        orderKey,
        orderNumber,
        orderItemId,
        customerEmail: inputEmail,
        category,
        description,
      } = parsed.data;
      const session = await getCustomerSession(request);
      const customerId = session?.customerId ?? null;
      const order =
        orderNumber && (orderKey || customerId)
          ? await prisma.masterCustomerOrder.findFirst({
              where: {
                orderNumber,
                OR: [
                  ...(customerId ? [{ marketplaceCustomerId: customerId }] : []),
                  ...(orderKey
                    ? [{ checkoutKey: orderKey, marketplaceCustomerId: null }]
                    : []),
                ],
              },
              select: {
                orderNumber: true,
                customerEmail: true,
                subOrders: {
                  select: {
                    id: true,
                    shopId: true,
                    items: { select: { id: true } },
                  },
                },
              },
            })
          : null;
      if (orderNumber && !order) {
        return NextResponse.json(
          { error: 'Order could not be verified' },
          { status: 404 }
        );
      }
      const subOrder = order?.subOrders.find((sub) =>
        sub.items.some((item) => item.id === orderItemId)
      );
      if (orderItemId && !subOrder) {
        return NextResponse.json(
          { error: 'Order item could not be verified' },
          { status: 404 }
        );
      }

      const resolvedEmail =
        (inputEmail?.trim() ||
          order?.customerEmail ||
          session?.customer.email ||
          undefined)?.toLowerCase();

      const key = randomBytes(32).toString('hex');
      const accessTokenHash = createHash('sha256').update(key).digest('hex');
      const ticket = await prisma.marketplaceSupportTicket.create({
        data: {
          orderNumber: order?.orderNumber ?? '',
          category,
          description,
          orderItemId,
          customerEmail: resolvedEmail,
          subOrderId: subOrder?.id,
          shopId: subOrder?.shopId,
          accessTokenHash,
        },
      });

      if (resolvedEmail) {
        const tpl = supportNotificationEmail({
          ticketId: ticket.id,
          category,
          message: description,
          isReply: false,
        });
        await sendTransactionalEmail({
          to: resolvedEmail,
          ...tpl,
          entityId: ticket.id,
        });
      }

      return NextResponse.json(
        { id: ticket.id, key },
        {
          status: 201,
          headers: { 'Cache-Control': 'private, no-store' },
        }
      );
    }

    return NextResponse.json({ error: 'Unknown form' }, { status: 404 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return NextResponse.json(
        { error: 'A record with these details already exists' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Service temporarily unavailable' },
      { status: 503 }
    );
  }
}
