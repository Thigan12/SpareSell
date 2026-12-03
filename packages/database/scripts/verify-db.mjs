import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔍 Testing Supabase PostgreSQL live connectivity...\n');

  const staffCount = await prisma.superAdminUser.count();
  const shopCount = await prisma.partnerShop.count();
  const productCount = await prisma.masterCatalogProduct.count();
  const offerCount = await prisma.shopPartOffer.count();
  const warehouseCount = await prisma.centralWarehouseItem.count();

  console.log(`📊 Current Database Counts in Supabase:`);
  console.log(`   - SuperAdminUsers:       ${staffCount}`);
  console.log(`   - PartnerShops:          ${shopCount}`);
  console.log(`   - MasterCatalogProducts: ${productCount}`);
  console.log(`   - ShopPartOffers:        ${offerCount}`);
  console.log(`   - CentralWarehouseItems: ${warehouseCount}\n`);

  const shops = await prisma.partnerShop.findMany({
    select: { name: true, city: true, phone: true }
  });
  console.log('🏪 Live Partner Shops in DB:');
  for (const s of shops) {
    console.log(`   • ${s.name} (${s.city}) - ${s.phone}`);
  }

  const products = await prisma.masterCatalogProduct.findMany({
    select: { name: true, mpn: true, category: true }
  });
  console.log('\n📦 Live Catalog Products in DB:');
  for (const p of products) {
    console.log(`   • ${p.name} [MPN: ${p.mpn}] - Category: ${p.category}`);
  }

  console.log('\n✅ Supabase PostgreSQL is 100% operational and queryable!');
}

main()
  .catch((e) => {
    console.error('❌ Verification failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
