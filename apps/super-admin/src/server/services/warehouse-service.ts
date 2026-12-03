import { randomUUID } from 'node:crypto';
import type {
  CentralWarehouseStockItem,
  SuperAdminSessionUser,
  WarehouseDispatchBatch,
} from '@sparesell/shared';
import { auditService } from './audit-service';
import { orderPaymentStore } from './order-payment-store';

const INITIAL_WAREHOUSE_INVENTORY: CentralWarehouseStockItem[] = [
  {
    id: 'wh-item-001',
    sku: 'FLT-TOY-001',
    barcode: '4957907100032',
    name: 'Denso Oil Filter Toyota (1NZ-FE / 2NZ-FE)',
    brand: 'Denso',
    category: 'Filters',
    binLocation: 'WH-A-01-R02-S1-B04',
    onHandQty: 84,
    reservedQty: 12,
    availableQty: 72,
    lowStockThreshold: 20,
    unitCostLkr: 1850,
    lastRestockDate: '2026-11-20T08:00:00.000Z',
    updatedAt: '2026-11-28T09:00:00.000Z',
  },
  {
    id: 'wh-item-002',
    sku: 'IGN-DEN-003',
    barcode: '4957907240035',
    name: 'Denso Iridium Tough Spark Plugs (Pack of 4)',
    brand: 'Denso',
    category: 'Engine Parts',
    binLocation: 'WH-A-03-R01-S2-B08',
    onHandQty: 60,
    reservedQty: 8,
    availableQty: 52,
    lowStockThreshold: 15,
    unitCostLkr: 14800,
    lastRestockDate: '2026-11-22T10:30:00.000Z',
    updatedAt: '2026-11-28T09:00:00.000Z',
  },
  {
    id: 'wh-item-003',
    sku: 'BRK-BREM-02',
    barcode: '8020584028075',
    name: 'Brembo Ceramic Front Brake Pads Set',
    brand: 'Brembo',
    category: 'Brake Parts',
    binLocation: 'WH-B-02-R04-S3-B02',
    onHandQty: 28,
    reservedQty: 4,
    availableQty: 24,
    lowStockThreshold: 10,
    unitCostLkr: 12200,
    lastRestockDate: '2026-11-18T14:00:00.000Z',
    updatedAt: '2026-11-28T09:00:00.000Z',
  },
  {
    id: 'wh-item-004',
    sku: 'LUB-MOB-004',
    barcode: '071924149755',
    name: 'Mobil 1 0W-20 Advanced Fuel Economy Full Synthetic 4L',
    brand: 'Mobil 1',
    category: 'Accessories',
    binLocation: 'WH-C-01-R01-S1-B01',
    onHandQty: 42,
    reservedQty: 6,
    availableQty: 36,
    lowStockThreshold: 12,
    unitCostLkr: 16500,
    lastRestockDate: '2026-11-25T11:15:00.000Z',
    updatedAt: '2026-11-28T09:00:00.000Z',
  },
  {
    id: 'wh-item-005',
    sku: 'LGT-OSR-005',
    barcode: '4052899037984',
    name: 'Osram LEDriving FOG PL Projector Lamp Set',
    brand: 'Osram',
    category: 'Lighting',
    binLocation: 'WH-D-02-R02-S2-B05',
    onHandQty: 16,
    reservedQty: 3,
    availableQty: 13,
    lowStockThreshold: 8,
    unitCostLkr: 5900,
    lastRestockDate: '2026-11-15T09:00:00.000Z',
    updatedAt: '2026-11-28T09:00:00.000Z',
  },
  {
    id: 'wh-item-006',
    sku: 'LUB-TOY-006',
    barcode: '00272SLLC2',
    name: 'Toyota Super Long Life Coolant 50/50 Pre-Mixed 4L',
    brand: 'Toyota Genuine',
    category: 'Accessories',
    binLocation: 'WH-C-02-R03-S1-B03',
    onHandQty: 7,
    reservedQty: 4,
    availableQty: 3,
    lowStockThreshold: 10,
    unitCostLkr: 4800,
    lastRestockDate: '2026-11-10T12:00:00.000Z',
    updatedAt: '2026-11-28T09:00:00.000Z',
  },
];

const INITIAL_BATCHES: WarehouseDispatchBatch[] = [
  {
    id: 'batch-kmb-20261128-01',
    batchCode: 'DISP-KMB-20261128-01',
    courierPartner: 'Koombiyo Delivery',
    subOrderIds: ['sub-8891-cgm', 'sub-8891-jas'],
    totalParcelsCount: 2,
    status: 'PREPARING',
    manifestPdfUrl: '/api/v1/warehouse/manifest?batchId=' + encodeURIComponent('batch-kmb-20261128-01'),
    createdAt: '2026-11-28T10:00:00.000Z',
  },
];

class WarehouseService {
  private inventory: CentralWarehouseStockItem[] = [...INITIAL_WAREHOUSE_INVENTORY];
  private batches: WarehouseDispatchBatch[] = [...INITIAL_BATCHES];

  public getAllInventory(filters?: {
    lowStockOnly?: boolean;
    search?: string;
  }): CentralWarehouseStockItem[] {
    let list = [...this.inventory];

    if (filters?.lowStockOnly) {
      list = list.filter((i) => i.availableQty <= i.lowStockThreshold);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.sku.toLowerCase().includes(q) ||
          i.barcode.includes(q) ||
          i.binLocation.toLowerCase().includes(q) ||
          i.brand.toLowerCase().includes(q)
      );
    }

    return list;
  }

  public getStockItemById(id: string): CentralWarehouseStockItem | null {
    return this.inventory.find((i) => i.id === id) ?? null;
  }

  public getWarehouseSummary(): {
    totalSkusCount: number;
    totalOnHandQty: number;
    totalReservedQty: number;
    totalAvailableQty: number;
    totalValuationLkr: number;
    lowStockAlertsCount: number;
    activeDispatchBatchesCount: number;
  } {
    const totalSkusCount = this.inventory.length;
    const totalOnHandQty = this.inventory.reduce((sum, i) => sum + i.onHandQty, 0);
    const totalReservedQty = this.inventory.reduce((sum, i) => sum + i.reservedQty, 0);
    const totalAvailableQty = this.inventory.reduce((sum, i) => sum + i.availableQty, 0);
    const totalValuationLkr = this.inventory.reduce(
      (sum, i) => sum + i.onHandQty * i.unitCostLkr,
      0
    );
    const lowStockAlertsCount = this.inventory.filter(
      (i) => i.availableQty <= i.lowStockThreshold
    ).length;
    const activeDispatchBatchesCount = this.batches.filter(
      (b) => b.status === 'PREPARING'
    ).length;

    return {
      totalSkusCount,
      totalOnHandQty,
      totalReservedQty,
      totalAvailableQty,
      totalValuationLkr,
      lowStockAlertsCount,
      activeDispatchBatchesCount,
    };
  }

  public adjustStock(
    id: string,
    delta: number,
    reason: string,
    user: SuperAdminSessionUser,
    ipAddress?: string
  ): CentralWarehouseStockItem {
    const item = this.getStockItemById(id);
    if (!item) throw new Error(`Stock item ${id} not found`);

    const prevOnHand = item.onHandQty;
    const newOnHand = Math.max(0, item.onHandQty + delta);
    item.onHandQty = newOnHand;
    item.availableQty = Math.max(0, newOnHand - item.reservedQty);
    item.updatedAt = new Date().toISOString();

    auditService.recordLog({
      actor: user,
      action: 'WAREHOUSE_STOCK_ADJUST',
      entityType: 'WAREHOUSE',
      entityId: item.id,
      summary: `Adjusted inventory for ${item.name} (${item.sku}) by ${delta > 0 ? '+' : ''}${delta} units. Reason: ${reason}`,
      ipAddress,
      diff: {
        onHandQty: { before: prevOnHand, after: newOnHand },
        availableQty: { before: prevOnHand - item.reservedQty, after: item.availableQty },
      },
    });

    return item;
  }

  public reassignBinLocation(
    id: string,
    newBinLocation: string,
    user: SuperAdminSessionUser,
    ipAddress?: string
  ): CentralWarehouseStockItem {
    const item = this.getStockItemById(id);
    if (!item) throw new Error(`Stock item ${id} not found`);

    const prevBin = item.binLocation;
    item.binLocation = newBinLocation.trim().toUpperCase();
    item.updatedAt = new Date().toISOString();

    auditService.recordLog({
      actor: user,
      action: 'WAREHOUSE_BIN_REASSIGN',
      entityType: 'WAREHOUSE',
      entityId: item.id,
      summary: `Reassigned bin location for ${item.name} from ${prevBin} to ${item.binLocation}`,
      ipAddress,
      diff: {
        binLocation: { before: prevBin, after: item.binLocation },
      },
    });

    return item;
  }

  public getAllBatches(): WarehouseDispatchBatch[] {
    return [...this.batches].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  public getEligibleSubOrders() {
    const assigned = new Set(this.batches.flatMap((batch) => batch.subOrderIds));
    return orderPaymentStore.getAllOrders()
      .filter((order) => ['SLIP_APPROVED', 'COD_CONFIRMED', 'PAID_ONLINE'].includes(order.paymentStatus))
      .flatMap((order) => order.subOrders)
      .filter((order) => !assigned.has(order.id) &&
        ['PACKING', 'AT_CENTRAL_HUB', 'READY_FOR_COURIER'].includes(order.status))
      .map(({ id, subOrderNumber }) => ({ id, subOrderNumber }));
  }

  public createDispatchBatch(
    courierPartner: string,
    subOrderIds: string[],
    user: SuperAdminSessionUser,
    ipAddress?: string
  ): WarehouseDispatchBatch {
    if (new Set(subOrderIds).size !== subOrderIds.length) {
      throw new Error('A dispatch batch cannot contain duplicate sub-orders');
    }
    const assignedIds = new Set(this.batches.flatMap((batch) => batch.subOrderIds));
    for (const subId of subOrderIds) {
      if (assignedIds.has(subId)) {
        throw new Error(`Sub-order ${subId} is already assigned to a batch`);
      }
      orderPaymentStore.validateSubOrderTransition(subId, 'READY_FOR_COURIER');
    }

    const batchId = randomUUID();
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = courierPartner.slice(0, 3).toUpperCase();
    const batchCode = `DISP-${prefix}-${dateStr}-${batchId}`;

    const newBatch: WarehouseDispatchBatch = {
      id: batchId,
      batchCode,
      courierPartner,
      subOrderIds,
      totalParcelsCount: subOrderIds.length,
      status: 'PREPARING',
      manifestPdfUrl: `/api/v1/warehouse/manifest?batchId=${encodeURIComponent(batchId)}`,
      createdAt: new Date().toISOString(),
    };

    this.batches.unshift(newBatch);

    // Update waybill code on sub-orders
    subOrderIds.forEach((subId, idx) => {
      const waybill = `${batchCode}-${idx + 1}`;
      orderPaymentStore.updateSubOrderStatus(
        subId,
        'READY_FOR_COURIER',
        user,
        ipAddress,
        courierPartner,
        waybill
      );
    });

    auditService.recordLog({
      actor: user,
      action: 'DISPATCH_MANIFEST_CREATE',
      entityType: 'WAREHOUSE',
      entityId: newBatch.id,
      summary: `Created ${courierPartner} courier manifest (${batchCode}) with ${subOrderIds.length} parcels`,
      ipAddress,
      diff: {
        batchCode: { before: null, after: batchCode },
        parcelsCount: { before: 0, after: subOrderIds.length },
      },
    });

    return newBatch;
  }

  public markBatchDispatched(
    batchId: string,
    user: SuperAdminSessionUser,
    ipAddress?: string
  ): WarehouseDispatchBatch {
    const batch = this.batches.find((b) => b.id === batchId);
    if (!batch) throw new Error(`Dispatch batch ${batchId} not found`);

    if (batch.status !== 'PREPARING') return batch;
    for (const subId of batch.subOrderIds) {
      orderPaymentStore.validateSubOrderTransition(subId, 'DISPATCHED');
    }

    batch.status = 'DISPATCHED_TO_COURIER';
    batch.dispatchedAt = new Date().toISOString();
    batch.dispatchedBy = user.name;

    batch.subOrderIds.forEach((subId) => {
      orderPaymentStore.updateSubOrderStatus(
        subId,
        'DISPATCHED',
        user,
        ipAddress
      );
    });

    return batch;
  }

  public receiveCrossDockSubOrder(
    subOrderId: string,
    user: SuperAdminSessionUser,
    ipAddress?: string
  ) {
    return orderPaymentStore.updateSubOrderStatus(
      subOrderId,
      'AT_CENTRAL_HUB',
      user,
      ipAddress
    );
  }
}

export const warehouseService = new WarehouseService();
