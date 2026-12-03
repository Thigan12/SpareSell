import { Prisma, prisma, type CentralWarehouseItem } from '@sparesell/database';
import type { CentralWarehouseStockItem, SuperAdminSessionUser } from '@sparesell/shared';

function inventoryItem(row: CentralWarehouseItem, lastRestock?: Date): CentralWarehouseStockItem {
  return {
    ...row, category: row.category as CentralWarehouseStockItem['category'],
    lastRestockDate: (lastRestock ?? row.createdAt).toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getLiveWarehouseInventory(filters?: { lowStockOnly?: boolean; search?: string }) {
  const [rows, activeDispatchBatchesCount] = await Promise.all([
    prisma.centralWarehouseItem.findMany({
      include: { stockAdjustments: { where: { delta: { gt: 0 } }, orderBy: { createdAt: 'desc' }, take: 1,
        select: { createdAt: true } } }, orderBy: { sku: 'asc' },
    }),
    prisma.warehouseDispatchBatch.count({ where: { status: 'PREPARING' } }),
  ]);
  const search = filters?.search?.trim().toLowerCase();
  const summary = {
    totalSkusCount: rows.length, totalOnHandQty: rows.reduce((sum, row) => sum + row.onHandQty, 0),
    totalReservedQty: rows.reduce((sum, row) => sum + row.reservedQty, 0),
    totalAvailableQty: rows.reduce((sum, row) => sum + row.availableQty, 0),
    totalValuationLkr: rows.reduce((sum, row) => sum + row.onHandQty * row.unitCostLkr, 0),
    lowStockAlertsCount: rows.filter((row) => row.availableQty <= row.lowStockThreshold).length,
    activeDispatchBatchesCount,
  };
  const inventory = rows.filter((row) =>
    (!filters?.lowStockOnly || row.availableQty <= row.lowStockThreshold) &&
    (!search || [row.sku, row.barcode, row.name, row.brand, row.binLocation].some((value) => value.toLowerCase().includes(search)))
  ).map(({ stockAdjustments, ...row }) => inventoryItem(row, stockAdjustments[0]?.createdAt));
  return { inventory, summary };
}

export async function adjustLiveWarehouseItem(id: string, delta: number, reason: string, actor: SuperAdminSessionUser) {
  if (!Number.isInteger(delta) || !delta || Math.abs(delta) > 100_000 || !reason.trim() || reason.length > 500) {
    throw new Error('Enter a valid stock adjustment and reason');
  }
  return prisma.$transaction(async (tx) => {
    const previous = await tx.centralWarehouseItem.findUnique({ where: { id } });
    if (!previous) throw new Error('Warehouse item not found');
    const onHandQty = previous.onHandQty + delta;
    if (onHandQty < previous.reservedQty || onHandQty > 100_000) {
      throw new Error('Adjusted quantity must cover reservations and cannot exceed 100,000');
    }
    const row = await tx.centralWarehouseItem.update({ where: { id },
      data: { onHandQty, availableQty: onHandQty - previous.reservedQty,
        stockAdjustments: { create: { delta, reason: reason.trim(), performedBy: actor.name } } },
      include: { stockAdjustments: { where: { delta: { gt: 0 } }, orderBy: { createdAt: 'desc' },
        take: 1, select: { createdAt: true } } },
    });
    const { stockAdjustments, ...item } = row;
    return inventoryItem(item, stockAdjustments[0]?.createdAt);
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function reassignLiveWarehouseBin(id: string, location: string, actor: SuperAdminSessionUser) {
  const binLocation = location.trim().toUpperCase();
  if (!/^WH-[A-Z]-[0-9]{2}(?:-[A-Z0-9]{1,5}){1,4}$/.test(binLocation)) {
    throw new Error('Enter a valid warehouse bin code');
  }
  return prisma.$transaction(async (tx) => {
    const account = await tx.superAdminUser.findUnique({ where: { email: actor.email }, select: { id: true } });
    if (!account) throw new Error('Staff account must be provisioned in PostgreSQL');
    const previous = await tx.centralWarehouseItem.findUniqueOrThrow({ where: { id } });
    const row = await tx.centralWarehouseItem.update({ where: { id }, data: { binLocation },
      include: { stockAdjustments: { where: { delta: { gt: 0 } }, orderBy: { createdAt: 'desc' },
        take: 1, select: { createdAt: true } } } });
    await tx.superAdminAuditLog.create({ data: {
      actorId: account.id, actorName: actor.name, actorRole: actor.role, action: 'WAREHOUSE_BIN_REASSIGN',
      entityType: 'WAREHOUSE', entityId: id, summary: `Reassigned ${row.sku} to ${binLocation}`,
      diffJson: { binLocation: { before: previous.binLocation, after: binLocation } },
    } });
    const { stockAdjustments, ...item } = row;
    return inventoryItem(item, stockAdjustments[0]?.createdAt);
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
