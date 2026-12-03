import { prisma } from '@sparesell/database';
import { readCatalogAttributes, type MarketplaceProduct } from '@sparesell/shared';

export async function getMarketplaceCatalog(): Promise<MarketplaceProduct[]> {
  const rows = await prisma.masterCatalogProduct.findMany({
    where: { isPublished: true, offers: { some: { shop: { activeStatus: 'ACTIVE' } } } },
    include: { offers: { where: { shop: { activeStatus: 'ACTIVE' } }, include: { shop: true },
      orderBy: [{ isPrimaryOffer: 'desc' }, { id: 'asc' }] } },
    orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
  });
  return rows.flatMap((row) => {
    const primary = row.offers.find((offer) => offer.stockQty > 0) ?? row.offers[0];
    if (!primary) return [];
    const vehicles = Array.isArray(row.compatibleVehicles)
      ? row.compatibleVehicles.filter((value): value is string => typeof value === 'string') : [];
    const attributes = readCatalogAttributes(row.specificationsJson);
    return [{
      id: row.id, slug: row.sku.toLowerCase(), name: row.name, sku: row.sku, mpn: row.mpn,
      brand: row.brand, category: row.category as MarketplaceProduct['category'],
      condition: row.condition, salePriceLkr: row.salePriceLkr,
      regularPriceLkr: row.regularPriceLkr ?? undefined, discountBadge: row.discountBadge ?? undefined,
      primaryShopId: primary.shopId, primaryShopName: primary.shop.name, primaryCity: primary.shop.city,
      stockQty: primary.stockQty, availability: primary.stockQty > 3 ? 'IN_STOCK' :
        primary.stockQty > 0 ? 'LOW_STOCK' : 'ARRIVING_SOON',
      lastArrivalDate: primary.lastArrivalDate.toISOString().slice(0, 10),
      showArrivalDate: false, verifiedFitment: Boolean(attributes.fitmentRules?.some((rule) => rule.result === 'FITS')),
      compatibleVehicles: vehicles, compatibleEngines: [...new Set(attributes.fitmentRules?.map((rule) => rule.engineCode) ?? [])], fitmentNote: row.fitmentNote ?? '',
      shortDescription: row.shortDescription, specifications: attributes.specifications, partDetails: attributes.partDetails,
      fitmentRules: attributes.fitmentRules?.map(({ source: _source, ...rule }) => rule),
      imageWebp: row.imageWebp,
      rating: 0, reviewsCount: 0,
      otherOffers: [primary, ...row.offers.filter((offer) => offer.id !== primary.id)].map((offer) => ({
        offerId: offer.id, shopSku: offer.shopSku, shopId: offer.shopId, shopName: offer.shop.name, city: offer.shop.city,
        stockQty: offer.stockQty, condition: row.condition, salePriceLkr: row.salePriceLkr,
        fulfillmentChannel: 'SPARESELL_COURIER',
      })),
    }];
  });
}
