import { Prisma, prisma } from '@sparesell/database';
import * as domain from './tenant-store';
import type { ShopStockItem } from '@sparesell/shared';

class WorkspaceError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function workspace<T>(shopId: string, write: boolean, operation: (db: domain.TenantDatabase) => T): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await prisma.$transaction(async (tx) => {
        const shop = await tx.partnerShop.findUnique({
          where: { id: shopId }, include: { posWorkspace: true },
        });
        if (!shop || shop.activeStatus !== 'ACTIVE') throw new WorkspaceError(403, 'Shop is unavailable');
        const state = shop.posWorkspace
          ? shop.posWorkspace.state as unknown as domain.TenantDatabase
          : domain.createTenantDatabase({
            id: shop.id, code: shop.code, name: shop.name, phone: shop.phone,
            address: shop.address, city: shop.city, ownerName: '', brNumber: '',
            defaultPrintFormat: 'THERMAL_80MM', onlineSafetyBufferQty: 0, status: 'ACTIVE',
          });
        const offers = await tx.shopPartOffer.findMany({ where: { shopId }, include: { product: true }, orderBy: { id: 'asc' } });
        const liveIds = new Set(offers.map((offer) => offer.id));
        const previousIds = new Set(state.linkedOfferIds ?? []);
        state.stockItems = state.stockItems.filter((item) => !previousIds.has(item.id) || liveIds.has(item.id));
        state.linkedOfferIds = [...liveIds];
        const reserved = await tx.subOrderItem.groupBy({
          by: ['productId'], _sum: { qty: true },
          where: { subOrder: { shopId,
            status: { in: ['PENDING_APPROVAL', 'ROUTED_TO_SHOP', 'PACKING', 'READY_FOR_COURIER'] },
            masterOrder: { checkoutKey: { not: null } },
          } },
        });
        const reservations = new Map(reserved.map((line) => [line.productId, line._sum.qty ?? 0]));
        for (const offer of offers) {
          const previous = state.stockItems.find((item) => item.id === offer.id);
          const reservedOnlineQty = reservations.get(offer.productId) ?? 0;
          const item: ShopStockItem = {
            id: offer.id, shopId, sku: offer.shopSku, manufacturerPartNumber: offer.product.mpn, barcode: previous?.barcode ?? offer.shopSku,
            name: offer.shopPartName, brand: offer.product.brand,
            category: offer.product.category as ShopStockItem['category'],
            rackLocation: offer.rackLocation ?? '',
            vehicleFitmentSummary: previous?.vehicleFitmentSummary ?? '',
            stockQty: offer.stockQty + reservedOnlineQty, reservedOnlineQty,
            shopBasePriceLkr: offer.shopBasePriceLkr,
            counterRetailPriceLkr: previous?.counterRetailPriceLkr ?? 0,
            lowStockThreshold: previous?.lowStockThreshold ?? 3,
            incomingQty: previous?.incomingQty ?? 0, expectedArrivalDate: previous?.expectedArrivalDate,
            lastArrivalDate: offer.lastArrivalDate.toISOString().slice(0, 10),
            syncStatus: 'SYNCED', updatedAt: previous?.updatedAt ?? offer.updatedAt.toISOString(),
            priceChangeFlaggedForAdmin: previous?.priceChangeFlaggedForAdmin,
          };
          item.syncStatus = domain.computeSyncStatus(item);
          state.stockItems = [...state.stockItems.filter((entry) => entry.id !== item.id), item];
        }
        const result = tenantOperation(state, operation);
        if (!write || (result && typeof result === 'object' && 'ok' in result && result.ok === false) || result === false) {
          return result;
        }

        for (const offer of offers) {
          const item = state.stockItems.find((entry) => entry.id === offer.id)!;
          const available = item.stockQty - item.reservedOnlineQty;
          if (available < 0) throw new WorkspaceError(409, 'Stock is reserved for online orders');
          if (available === offer.stockQty && item.shopBasePriceLkr === offer.shopBasePriceLkr &&
              item.rackLocation === (offer.rackLocation ?? '') &&
              item.lastArrivalDate === offer.lastArrivalDate.toISOString().slice(0, 10)) continue;
          const updated = await tx.shopPartOffer.updateMany({
            where: { id: offer.id, shopId, stockQty: offer.stockQty },
            data: {
              stockQty: available, shopBasePriceLkr: item.shopBasePriceLkr,
              rackLocation: item.rackLocation, lastArrivalDate: new Date(item.lastArrivalDate),
            },
          });
          if (!updated.count) throw new WorkspaceError(409, 'Available stock changed. Refresh and try again.');
        }
        for (const item of state.stockItems) {
          if (liveIds.has(item.id) || !item.manufacturerPartNumber) continue;
          const fields = {
            rawPartName: item.name, rawBrand: item.brand, suggestedOemOrMpn: item.manufacturerPartNumber,
            category: item.category, stockQty: item.stockQty, rackLocation: item.rackLocation,
            shopBasePriceLkr: item.shopBasePriceLkr ?? 0,
          };
          await tx.rawCurationFeedItem.upsert({
            where: { id: item.id }, create: { id: item.id, shopId, ...fields }, update: fields,
          });
        }
        const json = JSON.parse(JSON.stringify(state)) as Prisma.InputJsonValue;
        await tx.shopPosWorkspace.upsert({ where: { shopId }, create: { shopId, state: json }, update: { state: json } });
        return result;
      }, { isolationLevel: write ? Prisma.TransactionIsolationLevel.Serializable : Prisma.TransactionIsolationLevel.RepeatableRead });
    } catch (error) {
      if (attempt < 2 && error instanceof Prisma.PrismaClientKnownRequestError && ['P2034', 'P2002'].includes(error.code)) {
        continue;
      }
      throw error;
    }
  }
}

function tenantOperation<T>(state: domain.TenantDatabase, operation: (db: domain.TenantDatabase) => T) {
  return domain.tenantContext.run(state, () => operation(state));
}

function read<Args extends unknown[], T>(operation: (shopId: string, ...args: Args) => T) {
  return (shopId: string, ...args: Args) => workspace(shopId, false, () => operation(shopId, ...args));
}

function mutate<Args extends unknown[], T>(operation: (shopId: string, ...args: Args) => T) {
  return (shopId: string, ...args: Args) => workspace(shopId, true, () => operation(shopId, ...args));
}

export const listShopStock = read(domain.listShopStock);
export const getShopStockItem = read(domain.getShopStockItem);
export const getShopProfile = read(domain.getShopProfile);
export async function getDashboardSummary(shopId: string) {
  const [summary, pendingOnlineSubOrdersCount] = await Promise.all([
    workspace(shopId, false, () => domain.getDashboardSummary(shopId)),
    prisma.adminSubOrder.count({ where: {
      shopId, status: { in: ['ROUTED_TO_SHOP', 'PACKING', 'READY_FOR_COURIER'] },
      masterOrder: { paymentStatus: { in: ['SLIP_APPROVED', 'COD_CONFIRMED'] } },
    } }),
  ]);
  return summary && { ...summary, pendingOnlineSubOrdersCount };
}
export const listArrivalBatches = read(domain.listArrivalBatches);
export const listInvoices = read(domain.listInvoices);
export const listAuditLogs = read(domain.listAuditLogs);
export const generateDailyZReport = read(domain.generateDailyZReport);
export const listShopCustomers = read(domain.listShopCustomers);
export const getShopCustomer = read(domain.getShopCustomer);
export const findCustomerByPhoneOrVehicle = read(domain.findCustomerByPhoneOrVehicle);
export const getCustomerPurchaseHistory = read(domain.getCustomerPurchaseHistory);
export const checkCustomerPartPreviousPurchase = read(domain.checkCustomerPartPreviousPurchase);
export const listShopSuppliers = read(domain.listShopSuppliers);
export const listParkedBills = read(domain.listParkedBills);
export const createShopStockItem = mutate(domain.createShopStockItem);
export const updateShopStockItem = mutate(domain.updateShopStockItem);
export const adjustStockItemQty = mutate(domain.adjustStockItemQty);
export const createArrivalBatch = mutate(domain.createArrivalBatch);
export const updateArrivalBatchStatus = mutate(domain.updateArrivalBatchStatus);
export const createShopCustomer = mutate(domain.createShopCustomer);
export const updateShopCustomer = mutate(domain.updateShopCustomer);
export const createShopSupplier = mutate(domain.createShopSupplier);
export const bulkImportStockItems = mutate(domain.bulkImportStockItems);
export const parkPosBill = mutate(domain.parkPosBill);
export const deleteParkedBill = mutate(domain.deleteParkedBill);
export const updateShopSettings = mutate(domain.updateShopSettings);
export const voidPosInvoice = mutate(domain.voidPosInvoice);
export const returnPosInvoiceItems = mutate(domain.returnPosInvoiceItems);
export const previewPosInvoiceReturn = read(domain.returnPosInvoiceItems);

type CheckoutResult = ReturnType<typeof domain.checkoutPosSale>;
export function checkoutPosSale(
  args: Parameters<typeof domain.checkoutPosSale>,
  key: string | null,
  fingerprint: string
): Promise<CheckoutResult> {
  const [shopId, , , role] = args;
  return workspace(shopId, true, (db) => {
    const attempts = db.checkoutAttempts ??= {};
    const existing = key ? attempts[key] : undefined;
    if (existing) {
      if (existing.fingerprint !== fingerprint) return { ok: false, status: 409, error: 'Idempotency key already belongs to another sale' };
      const invoice = domain.listInvoices(shopId).find((entry) => entry.id === existing.invoiceId);
      if (!invoice) return { ok: false, status: 409, error: 'Original invoice is unavailable' };
      const ids = new Set(invoice.lines.map((line) => line.stockItemId));
      return { ok: true, data: { invoice, updatedStock: domain.listShopStock(shopId, role).filter((item) => ids.has(item.id)) } };
    }
    const result = domain.checkoutPosSale(...args);
    if (key && result.ok) attempts[key] = { fingerprint, invoiceId: result.data.invoice.id };
    return result;
  });
}

export function posFailure(error: unknown) {
  if (error instanceof WorkspaceError) return { status: error.status, error: error.message };
  if (error instanceof SyntaxError) return { status: 400, error: 'Invalid JSON payload' };
  return { status: 503, error: 'Shop data temporarily unavailable. Retry the same request.' };
}
