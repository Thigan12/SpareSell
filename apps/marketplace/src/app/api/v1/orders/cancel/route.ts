import { NextRequest, NextResponse } from 'next/server';
import {
  paymentStatusEmail,
  Prisma,
  prisma,
  sendTransactionalEmail,
} from '@sparesell/database';
import { z } from 'zod';
import {
  getCustomerAccountId,
  isSameOriginRequest,
} from '@/server/customer-session';
import { orderInclude, receipt } from '@/server/order-receipts';

const cancelOrderSchema = z.object({
  orderNumber: z.string().trim().min(4).max(100),
  trackingKey: z.string().uuid().optional(),
});

class CancelOrderError extends Error {
  status: number;
  constructor(message: string, status = 409) {
    super(message);
    this.status = status;
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const parsed = cancelOrderSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid cancellation request' },
      { status: 400 }
    );
  }

  const customerId = await getCustomerAccountId(request);
  const { orderNumber, trackingKey } = parsed.data;
  if (!customerId && !trackingKey) {
    return NextResponse.json(
      { error: 'Sign in or provide your private guest tracking key' },
      { status: 401 }
    );
  }

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        const existing = await tx.masterCustomerOrder.findFirst({
          where: {
            orderNumber,
            OR: [
              ...(customerId ? [{ marketplaceCustomerId: customerId }] : []),
              ...(trackingKey
                ? [{ checkoutKey: trackingKey, marketplaceCustomerId: null }]
                : []),
            ],
          },
          include: orderInclude,
        });

        if (!existing) {
          throw new CancelOrderError('Order could not be verified', 404);
        }
        if (existing.paymentMethod !== 'CASH_ON_DELIVERY') {
          throw new CancelOrderError(
            'Only Cash on Delivery orders awaiting confirmation can be self-cancelled here'
          );
        }
        if (existing.paymentStatus === 'CANCELLED') {
          return { order: existing, newlyCancelled: false };
        }
        if (existing.paymentStatus !== 'COD_PENDING_CONFIRMATION') {
          throw new CancelOrderError(
            'This order has already been confirmed for fulfillment. Submit a cancellation request via Support.'
          );
        }

        const updatedCount = await tx.masterCustomerOrder.updateMany({
          where: {
            id: existing.id,
            paymentStatus: 'COD_PENDING_CONFIRMATION',
          },
          data: {
            paymentStatus: 'CANCELLED',
            cancelledReason: 'CUSTOMER_CANCELLED',
          },
        });

        if (updatedCount.count === 0) {
          const latest = await tx.masterCustomerOrder.findUniqueOrThrow({
            where: { id: existing.id },
            include: orderInclude,
          });
          return { order: latest, newlyCancelled: false };
        }

        if (existing.checkoutKey) {
          const lines = existing.subOrders
            .flatMap((sub) =>
              sub.items.map((item) => ({
                shopId: sub.shopId,
                productId: item.productId,
                qty: item.qty,
              }))
            )
            .sort(
              (a, b) =>
                a.shopId.localeCompare(b.shopId) ||
                a.productId.localeCompare(b.productId)
            );
          for (const line of lines) {
            await tx.shopPartOffer.updateMany({
              where: { productId: line.productId, shopId: line.shopId },
              data: { stockQty: { increment: line.qty } },
            });
          }
        }

        await tx.adminSubOrder.updateMany({
          where: { masterOrderId: existing.id, status: 'PENDING_APPROVAL' },
          data: { status: 'CANCELLED' },
        });

        const updatedOrder = await tx.masterCustomerOrder.findUniqueOrThrow({
          where: { id: existing.id },
          include: orderInclude,
        });
        return { order: updatedOrder, newlyCancelled: true };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    if (result.newlyCancelled && result.order.customerEmail) {
      const tpl = paymentStatusEmail({
        orderNumber: result.order.orderNumber,
        customerName: result.order.customerName,
        status: 'CANCELLED',
        details:
          'Your Cash on Delivery order has been cancelled as requested and reserved parts have been released.',
        ordersUrl: `${request.nextUrl.origin}/orders`,
      });
      await sendTransactionalEmail({
        to: result.order.customerEmail,
        ...tpl,
        entityId: result.order.id,
      });
    }

    return NextResponse.json({ order: receipt(result.order) });
  } catch (error) {
    if (error instanceof CancelOrderError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: 'Unable to cancel order right now' },
      { status: 503 }
    );
  }
}
