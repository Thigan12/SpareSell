ALTER TABLE "master_customer_orders" ADD COLUMN "marketplaceCustomerId" TEXT;
CREATE INDEX "master_customer_orders_marketplaceCustomerId_idx" ON "master_customer_orders" ("marketplaceCustomerId");
ALTER TABLE "master_customer_orders" ADD CONSTRAINT "master_customer_orders_marketplaceCustomerId_fkey"
  FOREIGN KEY ("marketplaceCustomerId") REFERENCES "marketplace_customers" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
