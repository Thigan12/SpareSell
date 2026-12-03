import { getCustomerAccountId } from '@/server/customer-session';
import { expireStaleCodOrders, prisma } from '@sparesell/database';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { orderInclude, receipt } from '@/server/order-receipts';

const trackingRequest = z.object({ keys: z.array(z.string().uuid()).max(50) });

export async function POST(request: NextRequest) {
  const parsed = trackingRequest.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid tracking request' },
      { status: 400 }
    );
  }
  await expireStaleCodOrders().catch(() => 0);
  const orders = await prisma.masterCustomerOrder.findMany({
    where: { checkoutKey: { in: parsed.data.keys }, marketplaceCustomerId: null },
    include: orderInclude,
  });
  return NextResponse.json(
    { orders: orders.map(receipt) },
    {
      headers: { 'Cache-Control': 'private, no-store' },
    }
  );
}

export async function GET(request: NextRequest) {
  await expireStaleCodOrders().catch(() => 0);
  const customerId = await getCustomerAccountId(request);
  const orders = customerId
    ? await prisma.masterCustomerOrder.findMany({
        where: { marketplaceCustomerId: customerId },
        include: orderInclude,
        orderBy: { createdAt: 'desc' },
        take: 100,
      })
    : [];
  return NextResponse.json(
    { orders: orders.map(receipt) },
    {
      headers: { 'Cache-Control': 'private, no-store' },
    }
  );
}
