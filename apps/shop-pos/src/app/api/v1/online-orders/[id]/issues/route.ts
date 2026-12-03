import { prisma } from '@sparesell/database';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { noStoreJson, requireShopSession } from '@/server/auth/api-auth';

const issueSchema = z.object({
  category: z.enum(['Missing stock', 'Damaged item', 'Wrong part or fitment', 'Courier issue']),
  description: z.string().trim().min(10).max(2000),
});

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await params;
  const issues = await prisma.marketplaceSupportTicket.findMany({
    where: { shopId: auth.session.shopId, subOrderId: id, source: 'SHOP' },
    select: { id: true, status: true, category: true, description: true,
      replies: { select: { id: true, message: true }, orderBy: { createdAt: 'asc' }, take: 200 } },
    orderBy: { createdAt: 'desc' }, take: 50,
  });
  return noStoreJson({ issues });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireShopSession();
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await params;
  const input = issueSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return noStoreJson({ error: 'Select an issue and enter at least 10 characters' }, 400);
  const order = await prisma.adminSubOrder.findFirst({
    where: { id, shopId: auth.session.shopId, status: { notIn: ['CANCELLED', 'PENDING_APPROVAL'] } },
    select: { masterOrder: { select: { orderNumber: true } } },
  });
  if (!order) return noStoreJson({ error: 'Shop order not found' }, 404);

  const issue = await prisma.marketplaceSupportTicket.create({ data: {
    ...input.data, source: 'SHOP', shopId: auth.session.shopId, subOrderId: id, orderNumber: order.masterOrder.orderNumber,
  }, select: { id: true, status: true, category: true, description: true } });
  return noStoreJson({ issue }, 201);
}
