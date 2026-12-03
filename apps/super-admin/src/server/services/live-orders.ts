import { recordLiveAudit } from './live-audit';
import {
  deliveryUpdateEmail,
  paymentStatusEmail,
  Prisma,
  prisma,
  sendTransactionalEmail,
} from '@sparesell/database';
import type { BankSlipRecord, BankSlipRejectionReason, MasterCustomerOrder, SuperAdminSessionUser } from '@sparesell/shared';

const orderInclude = {
  bankSlip: { select: { id: true } },
  subOrders: { include: { shop: true, items: true } },
} satisfies Prisma.MasterCustomerOrderInclude;
const slipSelect = {
  id: true, orderId: true, orderNumber: true, customerName: true, customerPhone: true,
  depositBankName: true, depositAmountLkr: true, expectedOrderTotalLkr: true, bankReference: true,
  slipFileUrl: true, slipFileName: true, fileMimeType: true, fileSizeBytes: true,
  verificationStatus: true, isDuplicateReference: true, rejectionReason: true, rejectionNotes: true,
  verifiedBy: true, verifiedAt: true, uploadedAt: true,
} satisfies Prisma.BankSlipRecordSelect;

function toOrder(row: Prisma.MasterCustomerOrderGetPayload<{ include: typeof orderInclude }>): MasterCustomerOrder {
  return {
    id: row.id, orderNumber: row.orderNumber, customerName: row.customerName, customerPhone: row.customerPhone,
    customerEmail: row.customerEmail ?? undefined, deliveryAddress: row.deliveryAddress,
    deliveryDistrict: row.deliveryDistrict, deliveryPostalCode: row.deliveryPostalCode ?? undefined,
    deliveryNotes: row.deliveryNotes ?? undefined, subtotalLkr: row.subtotalLkr,
    deliveryFeeLkr: row.deliveryFeeLkr, totalLkr: row.totalLkr,
    paymentMethod: row.paymentMethod === 'BANK_TRANSFER' ? 'BANK_SLIP' : 'COD',
    paymentStatus: row.paymentStatus,
    bankSlipRecordId: row.bankSlip?.id, isCrossDockConsolidation: row.isCrossDockConsolidation,
    createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
    subOrders: row.subOrders.map((sub) => ({
      id: sub.id, subOrderNumber: sub.subOrderNumber, masterOrderId: row.id,
      fulfillmentType: 'PARTNER_SHOP', shopId: sub.shopId, shopName: sub.shop.name, shopCity: sub.shop.city,
      customerSubtotalLkr: sub.customerSubtotalLkr, basePayoutTotalLkr: sub.basePayoutTotalLkr,
      platformGrossMarginLkr: sub.platformGrossMarginLkr, status: sub.status,
      courierPartner: sub.courierPartner ?? undefined, waybillCode: sub.waybillCode ?? undefined,
      assignedAt: sub.createdAt.toISOString(), updatedAt: sub.updatedAt.toISOString(),
      items: sub.items.map((item) => ({
        productId: item.productId, sku: item.sku, name: item.name, brand: item.brand ?? '',
        qty: item.qty, customerUnitPriceLkr: item.customerUnitPriceLkr, customerLineTotalLkr: item.customerLineTotalLkr,
        shopBaseUnitCostLkr: item.qty > 0 ? item.lineBasePayoutLkr / item.qty : 0,
        lineBasePayoutLkr: item.lineBasePayoutLkr, linePlatformGrossMarginLkr: item.linePlatformGrossMarginLkr,
      })),
    })),
  };
}

function toSlip(row: Prisma.BankSlipRecordGetPayload<{ select: typeof slipSelect }>): BankSlipRecord {
  return {
    ...row, rejectionReason: (row.rejectionReason ?? undefined) as BankSlipRejectionReason | undefined,
    rejectionNotes: row.rejectionNotes ?? undefined, verifiedBy: row.verifiedBy ?? undefined,
    verifiedAt: row.verifiedAt?.toISOString(), uploadedAt: row.uploadedAt.toISOString(),
  };
}

export async function listLiveOrders(filters?: { paymentStatus?: string; search?: string }) {
  const search = filters?.search?.trim().slice(0, 150);
  const status = filters?.paymentStatus;
  const where: Prisma.MasterCustomerOrderWhereInput = search ? {
    OR: [{ orderNumber: { contains: search, mode: 'insensitive' } },
      { customerName: { contains: search, mode: 'insensitive' } }, { customerPhone: { contains: search } }],
  } : {};
  if (status) {
    const valid = ['AWAITING_SLIP_VERIFICATION', 'SLIP_APPROVED', 'SLIP_REJECTED', 'COD_PENDING_CONFIRMATION', 'COD_CONFIRMED'] as const;
    const match = valid.find((value) => value === status);
    if (!match) return [];
    where.paymentStatus = match;
  }
  return (await prisma.masterCustomerOrder.findMany({ where, include: orderInclude, orderBy: { createdAt: 'desc' }, take: 200 })).map(toOrder);
}

export async function getLiveOrder(id: string) {
  const row = await prisma.masterCustomerOrder.findUnique({ where: { id }, include: orderInclude });
  return row && toOrder(row);
}

export async function listLiveSlips(filters?: { status?: string; search?: string }) {
  const search = filters?.search?.trim().slice(0, 150);
  const where: Prisma.BankSlipRecordWhereInput = search ? {
    OR: [{ orderNumber: { contains: search, mode: 'insensitive' } },
      { customerName: { contains: search, mode: 'insensitive' } },
      { bankReference: { contains: search, mode: 'insensitive' } }],
  } : {};
  if (filters?.status) {
    const match = (['PENDING_REVIEW', 'APPROVED', 'REJECTED', 'SUSPECTED_FRAUD'] as const)
      .find((status) => status === filters.status);
    if (!match) return [];
    where.verificationStatus = match;
  }
  return (await prisma.bankSlipRecord.findMany({ where, select: slipSelect, orderBy: { uploadedAt: 'desc' }, take: 200 })).map(toSlip);
}

export async function getLiveSlip(id: string) {
  const row = await prisma.bankSlipRecord.findUnique({ where: { id }, select: slipSelect });
  return row && toSlip(row);
}

export async function getLivePaymentSummary() {
  const [slips, orders] = await Promise.all([
    prisma.bankSlipRecord.groupBy({ by: ['verificationStatus'], _count: { _all: true } }),
    prisma.masterCustomerOrder.groupBy({ by: ['paymentStatus'], _count: { _all: true } }),
  ]);
  const countSlip = (status: string) => slips.find((row) => row.verificationStatus === status)?._count._all ?? 0;
  const countOrder = (status: string) => orders.find((row) => row.paymentStatus === status)?._count._all ?? 0;
  return {
    pendingSlipsCount: countSlip('PENDING_REVIEW'), approvedSlipsCount: countSlip('APPROVED'),
    rejectedSlipsCount: countSlip('REJECTED'), suspectedFraudCount: countSlip('SUSPECTED_FRAUD'),
    pendingCodCount: countOrder('COD_PENDING_CONFIRMATION'), confirmedCodCount: countOrder('COD_CONFIRMED'),
  };
}

async function releaseOrderStock(
  tx: Prisma.TransactionClient,
  order: Prisma.MasterCustomerOrderGetPayload<{ include: typeof orderInclude }>
) {
  if (!order.checkoutKey) return;
  const lines = order.subOrders.flatMap((sub) => sub.items.map((item) => ({
    shopId: sub.shopId, productId: item.productId, qty: item.qty,
  }))).sort((a, b) => a.shopId.localeCompare(b.shopId) || a.productId.localeCompare(b.productId));
  for (const line of lines) {
    await tx.shopPartOffer.update({
      where: { productId_shopId: { productId: line.productId, shopId: line.shopId } },
      data: { stockQty: { increment: line.qty } },
    });
  }
}

export async function cancelPendingCod(id: string, actor: SuperAdminSessionUser) {
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.masterCustomerOrder.findUnique({ where: { id }, include: orderInclude });
    if (!existing || existing.paymentMethod !== 'CASH_ON_DELIVERY') throw new Error('COD order not found');
    if (existing.paymentStatus === 'CANCELLED') return { order: toOrder(existing), newlyCancelled: false };
    if (existing.paymentStatus !== 'COD_PENDING_CONFIRMATION') {
      throw new Error('Only unconfirmed COD orders can be cancelled here');
    }
    await tx.masterCustomerOrder.update({
      where: { id, paymentStatus: 'COD_PENDING_CONFIRMATION' }, data: { paymentStatus: 'CANCELLED', cancelledReason: 'ADMIN_CANCELLED' },
    });
    await releaseOrderStock(tx, existing);
    await tx.adminSubOrder.updateMany({
      where: { masterOrderId: id, status: 'PENDING_APPROVAL' }, data: { status: 'CANCELLED' },
    });
    await recordLiveAudit(tx, actor, { action: 'SYSTEM_SETTINGS_UPDATE', entityType: 'ORDER',
      entityId: id, summary: `Cancelled pending COD order ${existing.orderNumber} and released its reservation` });
    const updated = await tx.masterCustomerOrder.findUniqueOrThrow({ where: { id }, include: orderInclude });
    return { order: toOrder(updated), newlyCancelled: true };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  if (result.newlyCancelled && result.order.customerEmail) {
    const tpl = paymentStatusEmail({
      orderNumber: result.order.orderNumber,
      customerName: result.order.customerName,
      status: 'CANCELLED',
      details: 'Your Cash on Delivery order has been cancelled and reserved stock has been released.',
    });
    await sendTransactionalEmail({ to: result.order.customerEmail, ...tpl, entityId: result.order.id });
  }
  return result.order;
}

export async function verifyLiveSlip(
  id: string, action: 'APPROVE' | 'REJECT', actor: SuperAdminSessionUser,
  ipAddress?: string, rejectionReason?: BankSlipRejectionReason, rejectionNotes?: string, confirmedAmount?: number
) {
  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.bankSlipRecord.findUnique({
      where: { id }, select: { ...slipSelect, order: { include: orderInclude } },
    });
    if (!current || current.order.paymentStatus !== 'AWAITING_SLIP_VERIFICATION') {
      throw new Error('Slip is missing or already processed');
    }
    const approved = action === 'APPROVE';
    if (approved && (current.isDuplicateReference || confirmedAmount !== current.expectedOrderTotalLkr)) {
      throw new Error('Approval requires a unique bank reference and a verified amount matching the order total');
    }
    const slip = await tx.bankSlipRecord.update({
      where: { id, verificationStatus: { in: ['PENDING_REVIEW', 'SUSPECTED_FRAUD'] } },
      data: {
        verificationStatus: approved ? 'APPROVED' : 'REJECTED',
        depositAmountLkr: approved ? confirmedAmount : undefined,
        verifiedBy: actor.name, verifiedAt: new Date(), rejectionReason, rejectionNotes,
      }, select: slipSelect,
    });
    if (!approved) await releaseOrderStock(tx, current.order);
    await tx.adminSubOrder.updateMany({
      where: { masterOrderId: current.orderId, status: 'PENDING_APPROVAL' },
      data: { status: approved ? 'ROUTED_TO_SHOP' : 'CANCELLED' },
    });
    const order = await tx.masterCustomerOrder.update({
      where: { id: current.orderId, paymentStatus: 'AWAITING_SLIP_VERIFICATION' },
      data: { paymentStatus: approved ? 'SLIP_APPROVED' : 'SLIP_REJECTED' }, include: orderInclude,
    });
    await recordLiveAudit(tx, actor, {
      action: approved ? 'BANK_SLIP_APPROVE' : 'BANK_SLIP_REJECT', entityType: 'PAYMENT',
      entityId: id, summary: `${approved ? 'Approved' : 'Rejected'} bank slip for ${order.orderNumber}`, ipAddress,
    });
    return { slip: toSlip(slip), order: toOrder(order) };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  if (result.order.customerEmail) {
    const approved = action === 'APPROVE';
    const tpl = paymentStatusEmail({
      orderNumber: result.order.orderNumber,
      customerName: result.order.customerName,
      status: approved ? 'SLIP_APPROVED' : 'SLIP_REJECTED',
      details: approved
        ? 'Your bank transfer has been verified and your order has been routed to the partner shop for packing.'
        : `Your bank slip was rejected (${rejectionReason ?? 'verification failed'})${rejectionNotes ? `: ${rejectionNotes}` : ''}. Open My Orders to upload a replacement bank slip.`,
    });
    await sendTransactionalEmail({ to: result.order.customerEmail, ...tpl, entityId: result.order.id });
  }
  return result;
}

export async function confirmLiveCod(id: string, actor: SuperAdminSessionUser, ipAddress?: string) {
  const order = await prisma.$transaction(async (tx) => {
    const current = await tx.masterCustomerOrder.findUnique({ where: { id }, select: { paymentStatus: true, paymentMethod: true } });
    if (current?.paymentStatus !== 'COD_PENDING_CONFIRMATION' || current.paymentMethod !== 'CASH_ON_DELIVERY') {
      throw new Error('Order is missing or no longer awaiting COD confirmation');
    }
    await tx.adminSubOrder.updateMany({
      where: { masterOrderId: id, status: 'PENDING_APPROVAL' }, data: { status: 'ROUTED_TO_SHOP' },
    });
    const updated = await tx.masterCustomerOrder.update({
      where: { id, paymentStatus: 'COD_PENDING_CONFIRMATION' },
      data: { paymentStatus: 'COD_CONFIRMED' }, include: orderInclude,
    });
    await recordLiveAudit(tx, actor, { action: 'COD_ORDER_CONFIRM', entityType: 'ORDER',
      entityId: id, summary: `Confirmed COD for ${updated.orderNumber}`, ipAddress });
    return toOrder(updated);
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  if (order.customerEmail) {
    const tpl = paymentStatusEmail({
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      status: 'COD_CONFIRMED',
      details: 'Your Cash on Delivery order is confirmed and has been routed to the partner shop for packing.',
    });
    await sendTransactionalEmail({ to: order.customerEmail, ...tpl, entityId: order.id });
  }
  return order;
}

export async function updateLiveSubOrder(
  id: string, target: MasterCustomerOrder['subOrders'][number]['status'],
  actor: SuperAdminSessionUser, ipAddress?: string, courierPartner?: string, waybillCode?: string
) {
  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.adminSubOrder.findUnique({ where: { id }, include: {
      masterOrder: { select: { paymentStatus: true } },
    } });
    if (!current || !['SLIP_APPROVED', 'COD_CONFIRMED'].includes(current.masterOrder.paymentStatus)) {
      throw new Error('Sub-order must have approved payment before fulfillment');
    }
    const transitions: Record<typeof current.status, string[]> = {
      PENDING_APPROVAL: [], ROUTED_TO_SHOP: ['PACKING'], PACKING: ['READY_FOR_COURIER'],
      READY_FOR_COURIER: ['DISPATCHED', 'CROSS_DOCK_TRANSIT'],
      CROSS_DOCK_TRANSIT: ['AT_CENTRAL_HUB'], AT_CENTRAL_HUB: ['READY_FOR_COURIER'],
      DISPATCHED: ['DELIVERED'], DELIVERED: [], CANCELLED: [],
    };
    if (!transitions[current.status].includes(target)) throw new Error('Invalid fulfillment transition');
    if (current.dispatchBatchId && (target === 'DISPATCHED' || courierPartner || waybillCode)) {
      throw new Error('Use the assigned dispatch batch to dispatch this order');
    }
    if (target === 'DISPATCHED' && !(current.waybillCode || waybillCode)) {
      throw new Error('A waybill is required before dispatch');
    }
    await tx.adminSubOrder.update({ where: { id, status: current.status },
      data: { status: target, courierPartner, waybillCode } });
    const order = await tx.masterCustomerOrder.findUniqueOrThrow({ where: { id: current.masterOrderId }, include: orderInclude });
    await recordLiveAudit(tx, actor, { action: 'SUB_ORDER_STATUS_UPDATE', entityType: 'SUB_ORDER', entityId: id,
      summary: `Updated sub-order ${current.subOrderNumber} from ${current.status} to ${target}`, ipAddress },
    { status: { before: current.status, after: target },
      waybillCode: { before: current.waybillCode, after: waybillCode ?? current.waybillCode } });
    const formattedOrder = toOrder(order);
    return {
      order: formattedOrder,
      subOrder: formattedOrder.subOrders.find((sub) => sub.id === id)!,
    };
  });

  if (result.order.customerEmail && ['DISPATCHED', 'DELIVERED'].includes(target)) {
    const tpl = deliveryUpdateEmail({
      orderNumber: result.order.orderNumber,
      subOrderNumber: result.subOrder.subOrderNumber,
      customerName: result.order.customerName,
      status: target,
      courierPartner: result.subOrder.courierPartner,
      waybillCode: result.subOrder.waybillCode,
    });
    await sendTransactionalEmail({
      to: result.order.customerEmail,
      ...tpl,
      entityId: result.order.id,
    });
  }
  return result.subOrder;
}
