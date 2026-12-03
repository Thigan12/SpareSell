import { missingPartSpecifications, normalizePartNumber, readCatalogAttributes } from '@sparesell/shared';
import { Prisma, prisma } from '@sparesell/database';
import type { MasterCatalogProduct, SuperAdminSessionUser } from '@sparesell/shared';

const include = { offers: { include: { shop: true },
  orderBy: [{ isPrimaryOffer: 'desc' }, { id: 'asc' }] } } satisfies Prisma.MasterCatalogProductInclude;

function toProduct(row: Prisma.MasterCatalogProductGetPayload<{ include: typeof include }>): MasterCatalogProduct {
  const [primary, ...other] = row.offers;
  const attributes = readCatalogAttributes(row.specificationsJson);
  return {
    id: row.id, sku: row.sku, mpn: row.mpn, name: row.name, brand: row.brand,
    category: row.category as MasterCatalogProduct['category'], condition: row.condition,
    shortDescription: row.shortDescription, ...attributes,
    compatibleVehicles: Array.isArray(row.compatibleVehicles)
      ? row.compatibleVehicles.filter((value): value is string => typeof value === 'string') : [],
    compatibleEngines: [], fitmentNote: row.fitmentNote ?? '', imageWebp: row.imageWebp,
    galleryImages: [row.imageWebp], salePriceLkr: row.salePriceLkr,
    regularPriceLkr: row.regularPriceLkr ?? undefined, discountType: row.discountType,
    discountValue: row.discountValue, discountBadge: row.discountBadge ?? undefined, isPublished: row.isPublished,
    primaryShopId: primary?.shopId ?? '', primaryShopName: primary?.shop.name ?? '',
    primaryCity: primary?.shop.city ?? '', primaryShopBasePriceLkr: primary?.shopBasePriceLkr ?? 0,
    primaryStockQty: primary?.stockQty ?? 0,
    secondaryOffers: other.map((offer) => ({
      shopId: offer.shopId, shopName: offer.shop.name, city: offer.shop.city,
      shopBasePriceLkr: offer.shopBasePriceLkr, stockQty: offer.stockQty, condition: row.condition,
    })),
    createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listLiveProducts(filters?: { category?: string; brand?: string; search?: string; published?: boolean }) {
  const search = filters?.search?.trim().slice(0, 150);
  const rows = await prisma.masterCatalogProduct.findMany({
    where: {
      category: filters?.category, brand: filters?.brand, isPublished: filters?.published,
      OR: search ? [
        { name: { contains: search, mode: 'insensitive' } }, { sku: { contains: search, mode: 'insensitive' } },
        { mpn: { contains: search, mode: 'insensitive' } },
      ] : undefined,
    },
    include, orderBy: { updatedAt: 'desc' },
  });
  return rows.map(toProduct);
}

export async function getLiveProduct(id: string) {
  const row = await prisma.masterCatalogProduct.findUnique({ where: { id }, include });
  return row && toProduct(row);
}

function productFields(patch: Partial<MasterCatalogProduct>) {
  return {
    name: patch.name, sku: patch.sku, mpn: patch.mpn, brand: patch.brand,
    category: patch.category, condition: patch.condition, shortDescription: patch.shortDescription,
    compatibleVehicles: patch.compatibleVehicles,
    fitmentNote: patch.fitmentNote, imageWebp: patch.imageWebp, salePriceLkr: patch.salePriceLkr,
    regularPriceLkr: patch.regularPriceLkr, discountType: patch.discountType,
    discountValue: patch.discountValue, discountBadge: patch.discountBadge, isPublished: patch.isPublished,
  };
}

async function audit(tx: Prisma.TransactionClient, actor: SuperAdminSessionUser, action: string, id: string, name: string) {
  const account = await tx.superAdminUser.findUnique({ where: { email: actor.email }, select: { id: true } });
  if (!account) throw new Error('Staff account must be provisioned in PostgreSQL');
  await tx.superAdminAuditLog.create({
    data: { actorId: account.id, actorName: actor.name, actorRole: actor.role,
      action, entityType: 'CATALOG', entityId: id, summary: `${action}: ${name}` },
  });
}

async function checkProductIdentity(tx: Prisma.TransactionClient, brand: string, mpn: string, id?: string) {
  const normalized = normalizePartNumber(mpn);
  if (!normalized) throw new Error('Enter an exact manufacturer part number');
  const products = await tx.masterCatalogProduct.findMany({
    where: { brand: { equals: brand.trim(), mode: 'insensitive' } },
    select: { id: true, mpn: true },
  });
  if (products.some((product) => product.id !== id && normalizePartNumber(product.mpn) === normalized)) {
    throw new Error('A product with this brand and manufacturer part number already exists');
  }
}

function checkSpecifications(product: Pick<MasterCatalogProduct, 'isPublished' | 'partDetails' | 'specifications'>) {
  if (!product.isPublished) return;
  const missing = missingPartSpecifications(product.partDetails, product.specifications);
  if (missing.length) throw new Error(`Required specifications: ${missing.join(', ')}`);
}

export async function createLiveProduct(input: Omit<MasterCatalogProduct, 'id' | 'createdAt' | 'updatedAt'>, actor: SuperAdminSessionUser, feedItemId?: string) {
  return prisma.$transaction(async (tx) => {
    await checkProductIdentity(tx, input.brand, input.mpn);
    checkSpecifications(input);
    const feed = feedItemId ? await tx.rawCurationFeedItem.findFirst({
      where: { id: feedItemId, isCurated: false, isDismissed: false },
      include: { shop: { include: { posWorkspace: true } } },
    }) : null;
    if (feedItemId && !feed) throw new Error('Feed item is no longer pending');
    const state = feed?.shop.posWorkspace?.state as { stockItems?: { id: string; sku: string }[] } | undefined;
    const shopSku = state?.stockItems?.find((item) => item.id === feed?.id)?.sku ?? input.sku;

    const row = await tx.masterCatalogProduct.create({ data: {
      ...productFields(input),
      specificationsJson: { specifications: input.specifications, fitmentRules: input.fitmentRules, partDetails: input.partDetails },
      name: input.name, sku: input.sku, mpn: input.mpn,
      brand: input.brand, category: input.category, shortDescription: input.shortDescription,
      imageWebp: input.imageWebp, salePriceLkr: input.salePriceLkr,
      offers: { create: {
        id: feed?.id, shopId: feed?.shopId ?? input.primaryShopId, shopSku,
        shopPartName: feed?.rawPartName ?? input.name, rackLocation: feed?.rackLocation,
        shopBasePriceLkr: feed?.shopBasePriceLkr ?? input.primaryShopBasePriceLkr,
        stockQty: feed?.stockQty ?? input.primaryStockQty, isPrimaryOffer: true,
      } },
    }, include });
    if (feed) await tx.rawCurationFeedItem.update({
      where: { id: feed.id, isCurated: false, isDismissed: false }, data: { isCurated: true },
    });
    await audit(tx, actor, 'CATALOG_PRODUCT_CREATE', row.id, row.name);
    return toProduct(row);
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function updateLiveProduct(id: string, actor: SuperAdminSessionUser, change:
  { patch: Partial<MasterCatalogProduct> } | { newPrimaryShopId: string } | { togglePublish: true }) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.masterCatalogProduct.findUnique({ where: { id }, include });
    if (!current) return null;
    let fields: Prisma.MasterCatalogProductUpdateInput = { updatedAt: new Date() };
    let action = 'CATALOG_PRODUCT_UPDATE';
    if ('newPrimaryShopId' in change) {
      const offer = current.offers.find((entry) => entry.shopId === change.newPrimaryShopId);
      if (!offer) throw new Error('Shop offer not found');
      await tx.shopPartOffer.updateMany({ where: { productId: id, isPrimaryOffer: true }, data: { isPrimaryOffer: false } });
      await tx.shopPartOffer.update({ where: { id: offer.id }, data: { isPrimaryOffer: true } });
    } else if ('togglePublish' in change) {
      fields.isPublished = !current.isPublished;
      checkSpecifications({ ...toProduct(current), isPublished: fields.isPublished });
      action = 'CATALOG_PUBLISH_TOGGLE';
    } else {
      const { patch } = change;
      if (patch.primaryStockQty !== undefined) throw new Error('Update live quantity through the inventory workflow');
      if (patch.primaryShopBasePriceLkr !== undefined) {
        const primary = current.offers[0];
        if (!primary) throw new Error('Primary shop offer not found');
        await tx.shopPartOffer.update({ where: { id: primary.id }, data: { shopBasePriceLkr: patch.primaryShopBasePriceLkr } });
      }
      const salePrice = patch.salePriceLkr ?? current.salePriceLkr;
      const regularPrice = patch.regularPriceLkr ?? current.regularPriceLkr;
      const type = patch.discountType ?? current.discountType;
      const value = patch.discountValue ?? current.discountValue;
      if (regularPrice !== null && regularPrice < salePrice) throw new Error('Regular price cannot be below sale price');
      if ((type === 'PERCENTAGE' && value > 100) || (type === 'FIXED_LKR' && value >= salePrice)) {
        throw new Error('Discount exceeds the permitted value');
      }
      if (patch.brand !== undefined || patch.mpn !== undefined) {
        await checkProductIdentity(tx, patch.brand ?? current.brand, patch.mpn ?? current.mpn, id);
      }
      const attributes = readCatalogAttributes(current.specificationsJson);
      const specifications = patch.specifications ?? attributes.specifications;
      const partDetails = patch.partDetails ?? attributes.partDetails;
      const fitmentRules = patch.fitmentRules ?? attributes.fitmentRules;
      checkSpecifications({ specifications, partDetails, isPublished: patch.isPublished ?? current.isPublished });
      fields = { ...fields, ...productFields(patch) };
      if (patch.specifications !== undefined || patch.partDetails !== undefined || patch.fitmentRules !== undefined) {
        fields.specificationsJson = { specifications, partDetails, fitmentRules };
      }
    }
    const row = await tx.masterCatalogProduct.update({ where: { id }, data: fields, include });
    await audit(tx, actor, action, id, row.name);
    return toProduct(row);
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
