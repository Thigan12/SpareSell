import { recordLiveAudit } from './live-audit';
import { randomUUID } from 'node:crypto';
import {
  deliveryUpdateEmail,
  Prisma,
  prisma,
  sendTransactionalEmail,
} from '@sparesell/database';
import type { SuperAdminSessionUser, WarehouseDispatchBatch } from '@sparesell/shared';

const include = { subOrders: { select: { id: true } } } satisfies Prisma.WarehouseDispatchBatchInclude;
const cleared = ['SLIP_APPROVED', 'COD_CONFIRMED'] as const;
const ready = ['READY_FOR_COURIER', 'AT_CENTRAL_HUB'] as const;

function toBatch(row: Prisma.WarehouseDispatchBatchGetPayload<{ include: typeof include }>): WarehouseDispatchBatch {
  return {
    id: row.id, batchCode: row.batchCode, courierPartner: row.courierPartner,
    subOrderIds: row.subOrders.map((entry) => entry.id), totalParcelsCount: row.totalParcelsCount,
    status: row.status === 'DISPATCHED_TO_COURIER' ? row.status : 'PREPARING',
    manifestPdfUrl: `/api/v1/warehouse/manifest?batchId=${encodeURIComponent(row.id)}`,
    createdAt: row.createdAt.toISOString(), dispatchedAt: row.dispatchedAt?.toISOString(),
    dispatchedBy: row.dispatchedBy ?? undefined,
  };
}

export async function listLiveBatches() {
  return (await prisma.warehouseDispatchBatch.findMany({ include, orderBy: { createdAt: 'desc' } })).map(toBatch);
}

export function listDispatchEligible() {
  return prisma.adminSubOrder.findMany({
    where: { dispatchBatchId: null, status: { in: [...ready] }, masterOrder: { paymentStatus: { in: [...cleared] } } },
    select: { id: true, subOrderNumber: true }, orderBy: { createdAt: 'asc' }, take: 200,
  });
}

export async function createLiveBatch(courierPartner: string, ids: string[], actor: SuperAdminSessionUser) {
  if (ids.length > 200 || new Set(ids).size !== ids.length) throw new Error('Select up to 200 unique sub-orders');
  return prisma.$transaction(async (tx) => {
    const id = randomUUID();
    const batchCode = `DISP-${id}`;
    await tx.warehouseDispatchBatch.create({
      data: { id, batchCode, courierPartner, totalParcelsCount: ids.length },
    });
    for (const [index, subId] of [...ids].sort().entries()) {
      const result = await tx.adminSubOrder.updateMany({
        where: { id: subId, dispatchBatchId: null,
          status: { in: [...ready] }, masterOrder: { paymentStatus: { in: [...cleared] } } },
        data: { dispatchBatchId: id, status: 'READY_FOR_COURIER', courierPartner, waybillCode: `${batchCode}-${index + 1}` },
      });
      if (!result.count) throw new Error('A sub-order is already assigned or no longer ready for dispatch');
    }
    await recordLiveAudit(tx, actor, { action: 'DISPATCH_MANIFEST_CREATE', entityType: 'WAREHOUSE',
      entityId: id, summary: `Created batch ${batchCode} with ${ids.length} parcels` });
    return toBatch(await tx.warehouseDispatchBatch.findUniqueOrThrow({ where: { id }, include }));
  });
}

export async function dispatchLiveBatch(id: string, actor: SuperAdminSessionUser) {
  const { batch, dispatchedSubs } = await prisma.$transaction(async (tx) => {
    const currentBatch = await tx.warehouseDispatchBatch.findUnique({ where: { id }, include });
    if (!currentBatch) throw new Error('Dispatch batch not found');
    if (currentBatch.status === 'DISPATCHED_TO_COURIER') {
      return { batch: toBatch(currentBatch), dispatchedSubs: [] };
    }
    const result = await tx.adminSubOrder.updateMany({
      where: { dispatchBatchId: id, status: 'READY_FOR_COURIER',
        masterOrder: { paymentStatus: { in: [...cleared] } } },
      data: { status: 'DISPATCHED' },
    });
    if (result.count !== currentBatch.totalParcelsCount) {
      const handedOver = await tx.adminSubOrder.count({ where: { dispatchBatchId: id,
        status: { in: ['DISPATCHED', 'DELIVERED'] }, masterOrder: { paymentStatus: { in: [...cleared] } } } });
      if (handedOver !== currentBatch.totalParcelsCount) throw new Error('One or more parcels are no longer eligible to dispatch');
    }
    await recordLiveAudit(tx, actor, { action: 'SUB_ORDER_STATUS_UPDATE', entityType: 'WAREHOUSE',
      entityId: id, summary: `Dispatched warehouse batch ${currentBatch.batchCode}` });
    const updatedBatch = await tx.warehouseDispatchBatch.update({
      where: { id, status: 'PREPARING' },
      data: { status: 'DISPATCHED_TO_COURIER', dispatchedAt: new Date(), dispatchedBy: actor.name }, include,
    });
    const subs = await tx.adminSubOrder.findMany({
      where: { dispatchBatchId: id },
      select: {
        subOrderNumber: true,
        courierPartner: true,
        waybillCode: true,
        masterOrder: {
          select: { id: true, orderNumber: true, customerName: true, customerEmail: true },
        },
      },
    });
    return { batch: toBatch(updatedBatch), dispatchedSubs: subs };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  for (const sub of dispatchedSubs) {
    if (!sub.masterOrder.customerEmail) continue;
    const tpl = deliveryUpdateEmail({
      orderNumber: sub.masterOrder.orderNumber,
      subOrderNumber: sub.subOrderNumber,
      customerName: sub.masterOrder.customerName,
      status: 'DISPATCHED',
      courierPartner: sub.courierPartner,
      waybillCode: sub.waybillCode,
    });
    await sendTransactionalEmail({
      to: sub.masterOrder.customerEmail,
      ...tpl,
      entityId: sub.masterOrder.id,
    });
  }
  return batch;
}
