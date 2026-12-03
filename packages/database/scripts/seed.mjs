import { PrismaClient } from '@prisma/client';
import crypto from 'node:crypto';

const prisma = new PrismaClient();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password + 'sparesell-salt-2026').digest('hex');
}

async function main() {
  console.log('🌱 Starting SpareSell database seeding...');

  // 1. Seed Super Admin Staff
  const staff = [
    {
      id: 'usr-admin-01',
      email: 'admin@sparesell.lk',
      passwordHash: hashPassword('SuperAdmin1@2026'),
      fullName: 'Anura Jayasinghe',
      role: 'SUPER_ADMIN',
      phone: '+94 77 123 4567',
    },
    {
      id: 'usr-curator-02',
      email: 'catalog@sparesell.lk',
      passwordHash: hashPassword('Curator1@2026'),
      fullName: 'Dilshan Silva',
      role: 'CATALOG_CURATOR',
      phone: '+94 71 987 6543',
    },
    {
      id: 'usr-finance-03',
      email: 'finance@sparesell.lk',
      passwordHash: hashPassword('Finance1@2026'),
      fullName: 'Sachini Gamage',
      role: 'FINANCE_AUDITOR',
      phone: '+94 76 345 6789',
    },
    {
      id: 'usr-warehouse-04',
      email: 'warehouse@sparesell.lk',
      passwordHash: hashPassword('Warehouse1@2026'),
      fullName: 'Rohan Bandara',
      role: 'WAREHOUSE_DISPATCHER',
      phone: '+94 70 876 5432',
    },
  ];

  for (const s of staff) {
    await prisma.superAdminUser.upsert({
      where: { email: s.email },
      update: s,
      create: s,
    });
  }
  console.log(`✅ Seeded ${staff.length} staff users`);

  // 2. Seed Partner Shops
  const shops = [
    {
      id: 'SHP-01',
      name: 'Colombo Genuine Motors',
      slug: 'colombo-genuine-motors',
      code: 'SHP-01',
      address: '142 Panchikawatta Road',
      city: 'Panchikawatta',
      district: 'Colombo',
      phone: '+94 11 234 5678',
      email: 'orders@colombogenuine.lk',
      isVerified: true,
      bankName: 'Commercial Bank of Ceylon',
      bankAccountName: 'Colombo Genuine Motors Pvt Ltd',
      bankAccountNumber: '10004928172',
      bankBranchCode: '7056',
      centralWarehouseDistanceKm: 4.2,
    },
    {
      id: 'SHP-02',
      name: 'Jaffna Auto Spares',
      slug: 'jaffna-auto-spares',
      code: 'SHP-02',
      address: '88 Hospital Road',
      city: 'Jaffna',
      district: 'Jaffna',
      phone: '+94 21 222 3456',
      email: 'sales@jaffnaautospares.lk',
      isVerified: true,
      bankName: 'Bank of Ceylon',
      bankAccountName: 'Jaffna Auto Spares',
      bankAccountNumber: '00083921049',
      bankBranchCode: '7010',
      centralWarehouseDistanceKm: 395.0,
    },
    {
      id: 'SHP-03',
      name: 'Kandy Brake Specialists',
      slug: 'kandy-brake-specialists',
      code: 'SHP-03',
      address: '54 Peradeniya Road',
      city: 'Kandy',
      district: 'Kandy',
      phone: '+94 81 223 4567',
      email: 'brakes@kandyspares.lk',
      isVerified: true,
      bankName: 'Hatton National Bank',
      bankAccountName: 'Kandy Brake Specialists',
      bankAccountNumber: '02819402819',
      bankBranchCode: '7083',
      centralWarehouseDistanceKm: 115.0,
    },
  ];

  for (const sh of shops) {
    await prisma.partnerShop.upsert({
      where: { code: sh.code },
      update: sh,
      create: sh,
    });
  }
  console.log(`✅ Seeded ${shops.length} partner shops`);

  // 3. Seed Master Catalog Products
  const products = [
    {
      id: 'prod-denso-oil-01',
      sku: 'SKU-DEN-90915',
      name: 'Denso Oil Filter Toyota Aqua / Vitz',
      brand: 'Denso',
      mpn: '90915-10003',
      category: 'Filters',
      condition: 'NEW_OEM',
      shortDescription: 'OEM Denso oil filter designed for Toyota 1.5L hybrid powertrains.',
      salePriceLkr: 2200,
      regularPriceLkr: 2500,
      discountType: 'NONE',
      discountValue: 0,
      imageWebp: '/images/products/oil-filter-90915.webp',
      isPublished: true,
      compatibleVehicles: ['Toyota Aqua (NHP10)', 'Toyota Vitz (KSP130)', 'Toyota Yaris'],
      specificationsJson: [
        { label: 'Origin', value: 'Japan' },
        { label: 'Thread Size', value: '3/4-16 UNF' },
      ],
    },
    {
      id: 'prod-akebono-pad-02',
      sku: 'SKU-AKE-AN634',
      name: 'Akebono Ceramic Brake Pads Front (Toyota Prius / Aqua)',
      brand: 'Akebono',
      mpn: 'AN-634WK',
      category: 'Brake Parts',
      condition: 'NEW_OEM',
      shortDescription: 'Ultra-low dust Japanese ceramic brake pads.',
      salePriceLkr: 14500,
      regularPriceLkr: 16000,
      discountType: 'PERCENTAGE',
      discountValue: 10,
      discountBadge: '10% OFF',
      imageWebp: '/images/products/brake-pads-akebono.webp',
      isPublished: true,
      compatibleVehicles: ['Toyota Prius (ZVW30)', 'Toyota Aqua (NHP10)'],
      specificationsJson: [
        { label: 'Compound', value: 'Ceramic' },
        { label: 'Axle', value: 'Front' },
      ],
    },
    {
      id: 'prod-kyb-shock-03',
      sku: 'SKU-KYB-333338',
      name: 'KYB Excel-G Gas Shock Absorber Rear',
      brand: 'KYB',
      mpn: '333338',
      category: 'Suspension',
      condition: 'NEW_OEM',
      shortDescription: 'Twin-tube gas shock absorber engineered for Sri Lankan road conditions.',
      salePriceLkr: 18500,
      regularPriceLkr: 21000,
      discountType: 'FIXED_LKR',
      discountValue: 2500,
      discountBadge: 'Rs. 2500 OFF',
      imageWebp: '/images/products/shock-absorber-kyb.webp',
      isPublished: true,
      compatibleVehicles: ['Toyota Corolla (NZE141)', 'Toyota Allion (NZT260)'],
      specificationsJson: [
        { label: 'Type', value: 'Twin-tube Gas' },
        { label: 'Placement', value: 'Rear' },
      ],
    },
  ];

  for (const p of products) {
    await prisma.masterCatalogProduct.upsert({
      where: { sku: p.sku },
      update: p,
      create: p,
    });
  }
  console.log(`✅ Seeded ${products.length} master products`);

  // 4. Seed Shop Part Offers
  const offers = [
    {
      productId: 'prod-denso-oil-01',
      shopId: 'SHP-01',
      shopPartName: 'Toyota Denso Oil Filter 90915-10003 Genuine',
      shopSku: 'CGM-FLT-091',
      shopBasePriceLkr: 1800,
      stockQty: 45,
      rackLocation: 'A-04-2',
      isPrimaryOffer: true,
    },
    {
      productId: 'prod-denso-oil-01',
      shopId: 'SHP-02',
      shopPartName: 'Denso Oil Filter Aqua',
      shopSku: 'JAS-DEN-909',
      shopBasePriceLkr: 1850,
      stockQty: 20,
      rackLocation: 'F-12',
      isPrimaryOffer: false,
    },
    {
      productId: 'prod-akebono-pad-02',
      shopId: 'SHP-01',
      shopPartName: 'Akebono Front Brake Pads Prius 30',
      shopSku: 'CGM-BRK-AN634',
      shopBasePriceLkr: 12200,
      stockQty: 18,
      rackLocation: 'B-02-1',
      isPrimaryOffer: true,
    },
  ];

  for (const off of offers) {
    await prisma.shopPartOffer.upsert({
      where: {
        productId_shopId: {
          productId: off.productId,
          shopId: off.shopId,
        },
      },
      update: off,
      create: off,
    });
  }
  console.log(`✅ Seeded ${offers.length} shop offers`);

  // 5. Seed Central Warehouse Inventory
  const whItems = [
    {
      productId: 'prod-denso-oil-01',
      sku: 'SKU-DEN-90915',
      name: 'Denso Oil Filter Toyota Aqua / Vitz',
      brand: 'Denso',
      barcode: '4957907090915',
      binLocation: 'WH-A-01-R02-S1-B04',
      category: 'Filters',
      unitCostLkr: 1800,
      onHandQty: 100,
      reservedQty: 12,
      availableQty: 88,
      lowStockThreshold: 20,
    },
    {
      productId: 'prod-akebono-pad-02',
      sku: 'SKU-AKE-AN634',
      name: 'Akebono Ceramic Brake Pads Front',
      brand: 'Akebono',
      barcode: '4957907063401',
      binLocation: 'WH-B-03-R01-S2-B08',
      category: 'Brake Parts',
      unitCostLkr: 12200,
      onHandQty: 42,
      reservedQty: 6,
      availableQty: 36,
      lowStockThreshold: 10,
    },
  ];

  for (const item of whItems) {
    await prisma.centralWarehouseItem.upsert({
      where: { sku: item.sku },
      update: item,
      create: item,
    });
  }
  console.log(`✅ Seeded ${whItems.length} warehouse items`);

  console.log('🎉 Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
