import { Prisma, prisma } from '@sparesell/database';
import type { OnlineSubOrderStatus, ShopOnlineSubOrder, ShopRole } from '@sparesell/shared';

const include = { masterOrder: true, items: true } satisfies Prisma.AdminSubOrderInclude;
const approvedPayments = ['SLIP_APPROVED', 'COD_CONFIRMED'] as const;
const routeStatuses = ['ROUTED_TO_SHOP', 'PACKING', 'READY_FOR_COURIER', 'DISPATCHED',
  'CROSS_DOCK_TRANSIT', 'AT_CENTRAL_HUB', 'DELIVERED'] as const;

function toShopOrder(row: Prisma.AdminSubOrderGetPayload<{ include: typeof include }>, role: ShopRole,
  offers: Array<{ id: string; productId: string; rackLocation: string | null; product: { brand: string; mpn: string } }>): ShopOnlineSubOrder {
  return {
    id: row.id, subOrderNumber: row.subOrderNumber, parentOrderNumber: row.masterOrder.orderNumber,
    shopId: row.shopId, customerCity: row.masterOrder.deliveryDistrict,
    courierPartner: row.courierPartner ?? 'SpareSell Courier', waybillCode: row.waybillCode ?? undefined,
    paymentBadge: row.masterOrder.paymentStatus === 'SLIP_APPROVED' ? 'ADMIN_VERIFIED_SLIP' : 'COD_APPROVED',
    status: row.status === 'ROUTED_TO_SHOP' ? 'NEW_ORDER' :
      row.status === 'PACKING' || row.status === 'READY_FOR_COURIER' ? row.status : 'HANDED_OVER',
    lines: row.items.map((item) => {
      const offer = offers.find((entry) => entry.productId === item.productId);
      return {
        stockItemId: offer?.id ?? item.productId, sku: item.sku, partName: item.name,
        brand: item.brand ?? offer?.product.brand,
        manufacturerPartNumber: item.manufacturerPartNumber ?? offer?.product.mpn,
        unitsPerPack: item.unitsPerPack ?? undefined,
        rackLocation: offer?.rackLocation ?? '', qty: item.qty,
        ...(role === 'SHOP_OWNER' ? {
          shopBaseUnitLkr: item.qty > 0 ? item.lineBasePayoutLkr / item.qty : 0,
          lineBasePayoutLkr: item.lineBasePayoutLkr,
        } : {}),
      };
    }),
    ...(role === 'SHOP_OWNER' ? { shopBasePayoutLkr: row.basePayoutTotalLkr } : {}),
    assignedAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
    dispatchDeadline: new Date(row.createdAt.getTime() + 24 * 60 * 60 * 1000).toISOString(),
  };
}

export async function listLiveShopOrders(shopId: string, role: ShopRole) {
  const [rows, offers] = await Promise.all([
    prisma.adminSubOrder.findMany({
      where: { shopId, masterOrder: { paymentStatus: { in: [...approvedPayments] } },
        status: { in: [...routeStatuses] } },
      include, orderBy: { createdAt: 'desc' }, take: 200,
    }),
    prisma.shopPartOffer.findMany({ where: { shopId }, select: { id: true, productId: true, rackLocation: true, product: { select: { brand: true, mpn: true } } } }),
  ]);
  return rows.map((row) => toShopOrder(row, role, offers));
}

export async function advanceLiveShopOrder(shopId: string, id: string, role: ShopRole,
  input: { status: Exclude<OnlineSubOrderStatus, 'NEW_ORDER'>; waybillCode?: string }) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.adminSubOrder.findFirst({
      where: { id, shopId, masterOrder: { paymentStatus: { in: [...approvedPayments] } } },
    });
    if (!order) return { ok: false as const, status: 404, error: 'Online order not found' };
    const transitions = {
      PACKING: { from: 'ROUTED_TO_SHOP', to: 'PACKING' },
      READY_FOR_COURIER: { from: 'PACKING', to: 'READY_FOR_COURIER' },
      HANDED_OVER: { from: 'READY_FOR_COURIER', to: 'DISPATCHED' },
    } as const;
    const { from, to } = transitions[input.status];
    if (order.status !== from) return { ok: false as const, status: 409, error: 'Order status already changed' };
    if (input.status === 'HANDED_OVER' && !(order.waybillCode || input.waybillCode)) {
      return { ok: false as const, status: 400, error: 'Enter the courier waybill before handover' };
    }
    const updated = await tx.adminSubOrder.update({
      where: { id, shopId, status: from }, data: { status: to, waybillCode: order.waybillCode ?? input.waybillCode },
      include,
    });
    const offers = await tx.shopPartOffer.findMany({ where: { shopId },
      select: { id: true, productId: true, rackLocation: true, product: { select: { brand: true, mpn: true } } } });
    return { ok: true as const, data: toShopOrder(updated, role, offers) };
  });
}
