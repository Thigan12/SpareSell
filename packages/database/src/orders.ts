import { Prisma } from '@prisma/client';
import { prisma } from './client/index';

export async function expireStaleCodOrders(limit = 25): Promise<number> {
  const now = new Date();
  const candidates = await prisma.masterCustomerOrder.findMany({
    where: {
      paymentMethod: 'CASH_ON_DELIVERY',
      paymentStatus: 'COD_PENDING_CONFIRMATION',
      expiresAt: { lt: now },
    },
    select: { id: true },
    take: limit,
    orderBy: { expiresAt: 'asc' },
  });

  let expiredCount = 0;
  for (const candidate of candidates) {
    try {
      const changed = await prisma.$transaction(
        async (tx) => {
          const order = await tx.masterCustomerOrder.findUnique({
            where: { id: candidate.id },
            include: {
              subOrders: {
                include: { items: true },
              },
            },
          });
          if (
            !order ||
            order.paymentMethod !== 'CASH_ON_DELIVERY' ||
            order.paymentStatus !== 'COD_PENDING_CONFIRMATION' ||
            !order.expiresAt ||
            order.expiresAt.getTime() >= Date.now()
          ) {
            return false;
          }

          const updated = await tx.masterCustomerOrder.updateMany({
            where: {
              id: order.id,
              paymentStatus: 'COD_PENDING_CONFIRMATION',
            },
            data: {
              paymentStatus: 'CANCELLED',
              cancelledReason: 'RESERVATION_EXPIRED',
            },
          });
          if (updated.count === 0) return false;

          if (order.checkoutKey) {
            const lines = order.subOrders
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
            where: { masterOrderId: order.id, status: 'PENDING_APPROVAL' },
            data: { status: 'CANCELLED' },
          });

          return true;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
      );
      if (changed) expiredCount += 1;
    } catch {
      // Ignore concurrent expiry conflicts; next pass will reconcile if needed
    }
  }

  return expiredCount;
}
