import type {
  DiscountType,
  MasterCatalogProduct,
  PartCategoryName,
  PartCondition,
  SecondaryShopOffer,
  SuperAdminSessionUser,
} from '@sparesell/shared';
import { auditService } from './audit-service';

export interface RawStockFeedItem {
  id: string;
  shopId: string;
  shopName: string;
  shopCity: string;
  rawPartName: string;
  rawBrand: string;
  category: PartCategoryName;
  shopBasePriceLkr: number;
  counterRetailPriceLkr: number;
  stockQty: number;
  rackLocation: string;
  suggestedOemOrMpn?: string;
  status: 'PENDING_CURATION' | 'CURATED' | 'IGNORED';
  ingestedAt: string;
}

const INITIAL_RAW_FEED: RawStockFeedItem[] = [
  {
    id: 'raw-feed-001',
    shopId: 'SHP-01',
    shopName: 'Colombo Genuine Motors',
    shopCity: 'Pettah',
    rawPartName: 'Bosch Aerotwin Wiper Blades 24/16 Inch Pair',
    rawBrand: 'Bosch',
    category: 'Accessories',
    shopBasePriceLkr: 4800,
    counterRetailPriceLkr: 5500,
    stockQty: 12,
    rackLocation: 'W-02',
    suggestedOemOrMpn: 'A330S',
    status: 'PENDING_CURATION',
    ingestedAt: '2026-11-28T08:30:00.000Z',
  },
  {
    id: 'raw-feed-002',
    shopId: 'SHP-02',
    shopName: 'Jaffna Auto Spares',
    shopCity: 'Jaffna',
    rawPartName: 'NGK Laser Iridium Spark Plug Set (DILFR6D11)',
    rawBrand: 'NGK',
    category: 'Engine Parts',
    shopBasePriceLkr: 3600,
    counterRetailPriceLkr: 4200,
    stockQty: 20,
    rackLocation: 'E-09',
    suggestedOemOrMpn: 'DILFR6D11',
    status: 'PENDING_CURATION',
    ingestedAt: '2026-11-28T09:10:00.000Z',
  },
  {
    id: 'raw-feed-003',
    shopId: 'SHP-03',
    shopName: 'Kandy Auto Spares',
    shopCity: 'Kandy',
    rawPartName: 'Toyota Genuine Engine Air Cleaner Filter Element',
    rawBrand: 'Toyota Genuine',
    category: 'Filters',
    shopBasePriceLkr: 3200,
    counterRetailPriceLkr: 3800,
    stockQty: 15,
    rackLocation: 'F-04',
    suggestedOemOrMpn: '17801-21050',
    status: 'PENDING_CURATION',
    ingestedAt: '2026-11-28T09:45:00.000Z',
  },
];

const INITIAL_MASTER_PRODUCTS: MasterCatalogProduct[] = [
  {
    id: 'prod-denso-oil-01',
    sku: 'FLT-TOY-001',
    mpn: '90915-10003',
    name: 'Denso Oil Filter Toyota (1NZ-FE / 2NZ-FE)',
    brand: 'Denso',
    category: 'Filters',
    condition: 'NEW_OEM',
    shortDescription:
      'High-efficiency OEM spin-on oil filter with silicone anti-drainback valve, designed for Toyota hybrid and petrol engines.',
    specifications: [
      { label: 'Filter Type', value: 'Spin-On Oil Filter' },
      { label: 'Thread Size', value: '3/4-16 UNF' },
      { label: 'Outside Diameter', value: '65 mm' },
      { label: 'Height', value: '90 mm' },
      { label: 'Valve Type', value: 'Silicone Anti-Drainback' },
    ],
    compatibleVehicles: [
      'Toyota Aqua (NHP10)',
      'Toyota Axio / Fielder Hybrid (NKE165)',
      'Toyota Prius C',
      'Toyota Vitz (NSP130)',
      'Toyota Yaris',
    ],
    compatibleEngines: ['1NZ-FE', '1NZ-FXE', '2NZ-FE', '1NR-FE'],
    fitmentNote: '100% verified OEM direct fit for 1.5L Toyota Hybrid engine family.',
    imageWebp: '/images/products/oil-filter-90915.webp',
    galleryImages: [
      '/images/products/oil-filter-90915.webp',
      '/images/products/denso-cabin-filter.webp',
    ],
    salePriceLkr: 2200,
    regularPriceLkr: 2500,
    discountType: 'FIXED_LKR',
    discountValue: 300,
    discountBadge: 'SAVE RS. 300',
    isPublished: true,
    primaryShopId: 'SHP-01',
    primaryShopName: 'Colombo Genuine Motors',
    primaryCity: 'Pettah',
    primaryShopBasePriceLkr: 2400, // Base price hiked above sale price -> Negative Margin!
    primaryStockQty: 18,
    secondaryOffers: [
      {
        shopId: 'SHP-02',
        shopName: 'Jaffna Auto Spares',
        city: 'Jaffna',
        shopBasePriceLkr: 1850,
        stockQty: 14,
        condition: 'NEW_OEM',
      },
      {
        shopId: 'SHP-03',
        shopName: 'Kandy Auto Spares',
        city: 'Kandy',
        shopBasePriceLkr: 1900,
        stockQty: 8,
        condition: 'NEW_OEM',
      },
    ],
    createdAt: '2026-01-10T00:00:00.000Z',
    updatedAt: '2026-11-28T09:40:00.000Z',
  },
  {
    id: 'prod-brembo-pad-02',
    sku: 'BRK-BREM-02',
    mpn: 'P28075N',
    name: 'Brembo Ceramic Front Brake Pads Set',
    brand: 'Brembo',
    category: 'Brake Parts',
    condition: 'NEW_AFTERMARKET',
    shortDescription:
      'Premium Brembo NAO ceramic formulation delivering noise-free, low-dust, superior braking power for Japanese sedans and crossovers.',
    specifications: [
      { label: 'Friction Material', value: 'Ceramic NAO' },
      { label: 'Position', value: 'Front Axle' },
      { label: 'Thickness', value: '16.2 mm' },
      { label: 'Hardware Included', value: 'Yes (Shims & Clips)' },
    ],
    compatibleVehicles: [
      'Honda Vezel Hybrid (RU3 / RU4)',
      'Honda Civic (FC1 / FK7)',
      'Honda Fit / Jazz (GP5 / GK5)',
      'Honda Grace Hybrid (GM4 / GM5)',
    ],
    compatibleEngines: ['LEB-H1', 'L15B', 'L15C'],
    fitmentNote: 'Front caliper disc pad replacement set. Includes OE noise dampening shims.',
    imageWebp: '/images/products/brembo-brake-pads.webp',
    galleryImages: ['/images/products/brembo-brake-pads.webp'],
    salePriceLkr: 15000,
    regularPriceLkr: 16500,
    discountType: 'PERCENTAGE',
    discountValue: 10,
    discountBadge: '10% OFF',
    isPublished: true,
    primaryShopId: 'SHP-03',
    primaryShopName: 'Kandy Auto Spares',
    primaryCity: 'Kandy',
    primaryShopBasePriceLkr: 14500, // Margin is only Rs. 500 (3.3%) -> Warning!
    primaryStockQty: 6,
    secondaryOffers: [
      {
        shopId: 'SHP-01',
        shopName: 'Colombo Genuine Motors',
        city: 'Pettah',
        shopBasePriceLkr: 12200,
        stockQty: 5,
        condition: 'NEW_AFTERMARKET',
      },
    ],
    createdAt: '2026-01-15T00:00:00.000Z',
    updatedAt: '2026-11-28T10:00:00.000Z',
  },
  {
    id: 'prod-denso-spark-03',
    sku: 'IGN-DEN-003',
    mpn: 'VFXE24',
    name: 'Denso Iridium Tough Spark Plugs (Pack of 4)',
    brand: 'Denso',
    category: 'Engine Parts',
    condition: 'NEW_OEM',
    shortDescription:
      '0.4mm ultra-fine iridium center electrode combined with platinum ground electrode for 100,000 km extended service life and enhanced fuel economy.',
    specifications: [
      { label: 'Electrode Core', value: '0.4mm Iridium' },
      { label: 'Ground Electrode', value: 'Platinum Pad' },
      { label: 'Thread Size', value: '14 mm' },
      { label: 'Reach', value: '26.5 mm' },
      { label: 'Hex Size', value: '16 mm' },
    ],
    compatibleVehicles: [
      'Toyota Corolla Axio (NKE165 / NRE161)',
      'Toyota Prius 1.8L (ZVW30 / ZVW50)',
      'Lexus CT200h',
    ],
    compatibleEngines: ['2ZR-FXE', '1NR-FE'],
    fitmentNote: 'Pre-gapped to 1.1 mm. Do not re-gap fine-wire iridium tips.',
    imageWebp: '/images/products/denso-spark-plugs.webp',
    galleryImages: ['/images/products/denso-spark-plugs.webp'],
    salePriceLkr: 18500,
    regularPriceLkr: 18500,
    discountType: 'NONE',
    discountValue: 0,
    isPublished: true,
    primaryShopId: 'SHP-01',
    primaryShopName: 'Colombo Genuine Motors',
    primaryCity: 'Pettah',
    primaryShopBasePriceLkr: 14800, // Healthy 20% margin
    primaryStockQty: 24,
    secondaryOffers: [
      {
        shopId: 'SHP-02',
        shopName: 'Jaffna Auto Spares',
        city: 'Jaffna',
        shopBasePriceLkr: 15000,
        stockQty: 10,
        condition: 'NEW_OEM',
      },
    ],
    createdAt: '2026-02-01T00:00:00.000Z',
    updatedAt: '2026-11-28T09:00:00.000Z',
  },
  {
    id: 'prod-amaron-bat-04',
    sku: 'BAT-AMR-004',
    mpn: 'AAM-PR-00042B20L',
    name: 'Amaron Hi-Life Pro 40B20L Automotive Battery',
    brand: 'Amaron',
    category: 'Battery',
    condition: 'NEW_AFTERMARKET',
    shortDescription:
      'High-cranking maintenance-free lead-acid battery with patented SilvenX alloy technology for tropical heat tolerance and extended warranty.',
    specifications: [
      { label: 'Capacity (AH)', value: '35 AH' },
      { label: 'CCA (-18°C)', value: '335 A' },
      { label: 'Layout', value: 'Left (- | +)' },
      { label: 'Warranty', value: '36 Months Official' },
    ],
    compatibleVehicles: [
      'Suzuki Alto 800 / K10',
      'Suzuki Wagon R (MH34S / MH44S / MH55S)',
      'Suzuki Spacia',
      'Daihatsu Mira e:S',
    ],
    compatibleEngines: ['R06A', 'F8D', 'K10B'],
    fitmentNote: 'Standard JIS small pole terminal post layout.',
    imageWebp: '/images/products/amaron-battery.webp',
    galleryImages: ['/images/products/amaron-battery.webp'],
    salePriceLkr: 34500,
    regularPriceLkr: 36000,
    discountType: 'PERCENTAGE',
    discountValue: 5,
    discountBadge: '5% OFF',
    isPublished: true,
    primaryShopId: 'SHP-01',
    primaryShopName: 'Colombo Genuine Motors',
    primaryCity: 'Pettah',
    primaryShopBasePriceLkr: 28000, // Healthy 18.8% margin
    primaryStockQty: 10,
    secondaryOffers: [],
    createdAt: '2026-02-10T00:00:00.000Z',
    updatedAt: '2026-11-28T08:00:00.000Z',
  },
  {
    id: 'prod-kyb-shock-05',
    sku: 'SUS-KYB-005',
    mpn: '341363',
    name: 'KYB Excel-G Twin-Tube Gas Shock Absorber Rear',
    brand: 'KYB',
    category: 'Suspension',
    condition: 'NEW_AFTERMARKET',
    shortDescription:
      'Nitrogen gas-charged twin-tube shock absorber restoring original handling stability and ride comfort over uneven Sri Lankan road conditions.',
    specifications: [
      { label: 'Type', value: 'Gas Pressurized Twin-Tube' },
      { label: 'Position', value: 'Rear Axle' },
      { label: 'Mounting Type', value: 'Top Pin / Bottom Eye' },
    ],
    compatibleVehicles: [
      'Toyota Corolla 121 (NZE121 / CE120)',
      'Toyota Fielder 121',
      'Toyota Premio 240 (NZT240 / ZZT240)',
    ],
    compatibleEngines: ['1NZ-FE', '1ZZ-FE'],
    fitmentNote: 'Sold per unit. Recommended to replace in pairs across the axle.',
    imageWebp: '/images/products/kyb-shock-absorber.webp',
    galleryImages: ['/images/products/kyb-shock-absorber.webp'],
    salePriceLkr: 16800,
    regularPriceLkr: 16800,
    discountType: 'NONE',
    discountValue: 0,
    isPublished: true,
    primaryShopId: 'SHP-03',
    primaryShopName: 'Kandy Auto Spares',
    primaryCity: 'Kandy',
    primaryShopBasePriceLkr: 13200, // 21.4% margin
    primaryStockQty: 14,
    secondaryOffers: [],
    createdAt: '2026-02-15T00:00:00.000Z',
    updatedAt: '2026-11-28T08:30:00.000Z',
  },
  {
    id: 'prod-osram-led-06',
    sku: 'LGT-OSR-006',
    mpn: '67210CW',
    name: 'Osram LEDriving HL H4 Gen2 LED Headlight Kit',
    brand: 'Osram',
    category: 'Lighting',
    condition: 'NEW_AFTERMARKET',
    shortDescription:
      'Cool White 6000K LED high/low beam conversion kit offering 5-year German durability and focused beam geometry to prevent oncoming glare.',
    specifications: [
      { label: 'Color Temperature', value: '6000K Cool White' },
      { label: 'Bulb Base', value: 'H4 (P43t)' },
      { label: 'Wattage', value: '27W / 23W' },
      { label: 'Luminous Flux', value: '1900 lm / 1350 lm' },
    ],
    compatibleVehicles: [
      'Toyota Vitz',
      'Toyota Hilux',
      'Nissan Sunny (FB15)',
      'Suzuki Swift',
    ],
    compatibleEngines: ['Universal 12V H4 System'],
    fitmentNote: 'Plug & Play 12V halogen replacement. Built-in silent cooling fan.',
    imageWebp: '/images/products/osram-led-h4.webp',
    galleryImages: ['/images/products/osram-led-h4.webp'],
    salePriceLkr: 14200,
    regularPriceLkr: 15500,
    discountType: 'FIXED_LKR',
    discountValue: 1300,
    discountBadge: 'FLASH DEAL',
    isPublished: false, // Currently unpublished / draft
    primaryShopId: 'SHP-01',
    primaryShopName: 'Colombo Genuine Motors',
    primaryCity: 'Pettah',
    primaryShopBasePriceLkr: 11500,
    primaryStockQty: 8,
    secondaryOffers: [],
    createdAt: '2026-02-20T00:00:00.000Z',
    updatedAt: '2026-11-28T09:00:00.000Z',
  },
];

class SuperAdminCatalogStore {
  private products: MasterCatalogProduct[] = [...INITIAL_MASTER_PRODUCTS];
  private rawFeed: RawStockFeedItem[] = [...INITIAL_RAW_FEED];

  public getAllProducts(filters?: {
    category?: string;
    brand?: string;
    published?: boolean;
    search?: string;
  }): MasterCatalogProduct[] {
    let result = [...this.products];

    if (filters?.category && filters.category !== 'ALL') {
      result = result.filter((p) => p.category === filters.category);
    }
    if (filters?.brand && filters.brand !== 'ALL') {
      result = result.filter((p) => p.brand === filters.brand);
    }
    if (filters?.published !== undefined) {
      result = result.filter((p) => p.isPublished === filters.published);
    }
    if (filters?.search) {
      const q = filters.search.trim().toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.mpn.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.primaryShopName.toLowerCase().includes(q) ||
          p.compatibleVehicles.some((v) => v.toLowerCase().includes(q))
      );
    }

    return result;
  }

  public getProductById(id: string): MasterCatalogProduct | null {
    return this.products.find((p) => p.id === id) ?? null;
  }

  public createProduct(
    input: Omit<MasterCatalogProduct, 'id' | 'createdAt' | 'updatedAt'>,
    actor: SuperAdminSessionUser
  ): MasterCatalogProduct {
    const newProduct: MasterCatalogProduct = {
      ...input,
      id: `prod-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 900)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.products.unshift(newProduct);

    auditService.recordLog({
      actor,
      action: 'CATALOG_PRODUCT_CREATE',
      entityType: 'CATALOG',
      entityId: newProduct.id,
      summary: `Created new master product listing: ${newProduct.name} (${newProduct.sku})`,
      diff: {
        product: { before: null, after: newProduct },
      },
    });

    return newProduct;
  }

  public updateProduct(
    id: string,
    patch: Partial<MasterCatalogProduct>,
    actor: SuperAdminSessionUser
  ): MasterCatalogProduct | null {
    const index = this.products.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const existing = this.products[index]!;
    const beforeSnapshot = { ...existing };

    const updated: MasterCatalogProduct = {
      ...existing,
      ...patch,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };

    this.products[index] = updated;

    // Determine specific audit action
    let action: any = 'CATALOG_PRODUCT_UPDATE';
    if (patch.salePriceLkr !== undefined && patch.salePriceLkr !== existing.salePriceLkr) {
      action = 'CATALOG_PRICE_CHANGE';
    } else if (patch.discountValue !== undefined || patch.discountType !== undefined) {
      action = 'CATALOG_DISCOUNT_CHANGE';
    } else if (patch.isPublished !== undefined && patch.isPublished !== existing.isPublished) {
      action = 'CATALOG_PUBLISH_TOGGLE';
    }

    const diff = auditService.computeFieldDiff(
      beforeSnapshot as unknown as Record<string, unknown>,
      updated as unknown as Record<string, unknown>
    );

    auditService.recordLog({
      actor,
      action,
      entityType: 'CATALOG',
      entityId: id,
      summary: `Updated master product: ${updated.name} (action: ${action})`,
      diff,
    });

    return updated;
  }

  public togglePublish(
    id: string,
    actor: SuperAdminSessionUser
  ): { product: MasterCatalogProduct; isPublished: boolean } | null {
    const product = this.getProductById(id);
    if (!product) return null;
    const nextState = !product.isPublished;
    const updated = this.updateProduct(id, { isPublished: nextState }, actor);
    if (!updated) return null;
    return { product: updated, isPublished: nextState };
  }

  public setPrimaryMerchant(
    productId: string,
    newPrimaryShopId: string,
    actor: SuperAdminSessionUser
  ): MasterCatalogProduct | null {
    const product = this.getProductById(productId);
    if (!product) return null;

    if (product.primaryShopId === newPrimaryShopId) {
      return product;
    }

    const targetOfferIndex = product.secondaryOffers.findIndex(
      (o) => o.shopId === newPrimaryShopId
    );
    if (targetOfferIndex === -1) return null;

    const targetOffer = product.secondaryOffers[targetOfferIndex]!;

    // Move current primary to secondary offers
    const oldPrimaryOffer: SecondaryShopOffer = {
      shopId: product.primaryShopId,
      shopName: product.primaryShopName,
      city: product.primaryCity,
      shopBasePriceLkr: product.primaryShopBasePriceLkr,
      stockQty: product.primaryStockQty,
      condition: product.condition,
    };

    const newSecondaryOffers = [
      ...product.secondaryOffers.filter((_, idx) => idx !== targetOfferIndex),
      oldPrimaryOffer,
    ];

    const updated = this.updateProduct(
      productId,
      {
        primaryShopId: targetOffer.shopId,
        primaryShopName: targetOffer.shopName,
        primaryCity: targetOffer.city,
        primaryShopBasePriceLkr: targetOffer.shopBasePriceLkr,
        primaryStockQty: targetOffer.stockQty,
        secondaryOffers: newSecondaryOffers,
      },
      actor
    );

    return updated;
  }

  // Raw Stock Feed Operations
  public getRawFeed(filters?: { status?: string }): RawStockFeedItem[] {
    if (!filters?.status || filters.status === 'ALL') {
      return this.rawFeed;
    }
    return this.rawFeed.filter((item) => item.status === filters.status);
  }

  public dismissRawFeedItem(id: string): boolean {
    const item = this.rawFeed.find((f) => f.id === id);
    if (!item) return false;
    item.status = 'IGNORED';
    return true;
  }
}

export const catalogStore = new SuperAdminCatalogStore();
