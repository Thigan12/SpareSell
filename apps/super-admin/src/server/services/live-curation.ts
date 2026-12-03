import { normalizePartNumber, type SuperAdminSessionUser } from '@sparesell/shared';
import { recordLiveAudit } from './live-audit';
import { Prisma, prisma } from '@sparesell/database';
import type { RawStockFeedItem } from './catalog-store';

export async function listLiveFeed(status?: string): Promise<RawStockFeedItem[]> {
  const where: Prisma.RawCurationFeedItemWhereInput =
    status === 'CURATED' ? { isCurated: true } :
    status === 'IGNORED' ? { isDismissed: true } :
    { isCurated: false, isDismissed: false };
  const rows = await prisma.rawCurationFeedItem.findMany({
    where, include: { shop: true }, orderBy: { createdAt: 'desc' }, take: 200,
  });
  return rows.map((row) => ({
    id: row.id, shopId: row.shopId, shopName: row.shop.name, shopCity: row.shop.city,
    rawPartName: row.rawPartName, rawBrand: row.rawBrand, category: row.category as RawStockFeedItem['category'],
    stockQty: row.stockQty, rackLocation: row.rackLocation ?? '', shopBasePriceLkr: row.shopBasePriceLkr,
    counterRetailPriceLkr: 0, suggestedOemOrMpn: row.suggestedOemOrMpn ?? undefined,
    status: row.isCurated ? 'CURATED' : row.isDismissed ? 'IGNORED' : 'PENDING_CURATION',
    ingestedAt: row.createdAt.toISOString(),
  }));
}

export async function dismissLiveFeed(id: string) {
  const result = await prisma.rawCurationFeedItem.updateMany({
    where: { id, isCurated: false, isDismissed: false }, data: { isDismissed: true },
  });
  return result.count > 0;
}

export async function linkLiveFeed(id: string, productId: string, actor: SuperAdminSessionUser) {
  return prisma.$transaction(async (tx) => {
    const feed = await tx.rawCurationFeedItem.findFirst({
      where: { id, isCurated: false, isDismissed: false },
      include: { shop: { include: { posWorkspace: true } } },
    });
    const product = await tx.masterCatalogProduct.findUnique({
      where: { id: productId }, include: { offers: { select: { shopId: true } } },
    });
    const partNumber = normalizePartNumber(feed?.suggestedOemOrMpn ?? '');
    if (!feed || !product || !partNumber || normalizePartNumber(product.mpn) !== partNumber ||
        feed.rawBrand.trim().toLowerCase() !== product.brand.trim().toLowerCase()) {
      throw new Error('The shop submission must match the exact product brand and part number');
    }
    if (product.offers.some((offer) => offer.shopId === feed.shopId)) {
      throw new Error('This shop already has an offer for this product. Reconcile the counts before linking duplicate stock.');
    }
    const state = feed.shop.posWorkspace?.state as { stockItems?: { id: string; sku: string }[] } | undefined;
    const item = state?.stockItems?.find((entry) => entry.id === feed.id);
    if (!item) throw new Error('The original POS stock item could not be found');
    await tx.shopPartOffer.create({ data: {
      id: feed.id, shopId: feed.shopId, productId, shopPartName: feed.rawPartName,
      shopSku: item.sku, stockQty: feed.stockQty, shopBasePriceLkr: feed.shopBasePriceLkr,
      rackLocation: feed.rackLocation, isPrimaryOffer: !product.offers.length,
    } });
    await tx.rawCurationFeedItem.update({
      where: { id, isCurated: false, isDismissed: false }, data: { isCurated: true },
    });
    await recordLiveAudit(tx, actor, {
      action: 'CATALOG_PRODUCT_UPDATE', entityType: 'CATALOG', entityId: productId,
      summary: `Linked shop SKU ${item.sku} to ${product.brand} ${product.mpn}`,
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
