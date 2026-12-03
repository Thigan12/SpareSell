ALTER TABLE "master_customer_orders" ADD COLUMN "checkoutKey" TEXT, ADD COLUMN "checkoutFingerprint" TEXT;
CREATE UNIQUE INDEX "master_customer_orders_checkoutKey_key" ON "master_customer_orders" ("checkoutKey");
ALTER TABLE "bank_slip_records" ADD COLUMN "slipFileBytes" BYTEA;
ALTER TABLE "warehouse_dispatch_batches" ADD COLUMN "dispatchedBy" TEXT;
ALTER TABLE "admin_sub_orders" ADD COLUMN "dispatchBatchId" TEXT;
CREATE INDEX "admin_sub_orders_dispatchBatchId_idx" ON "admin_sub_orders" ("dispatchBatchId");
ALTER TABLE "admin_sub_orders" ADD CONSTRAINT "admin_sub_orders_dispatchBatchId_fkey"
  FOREIGN KEY ("dispatchBatchId") REFERENCES "warehouse_dispatch_batches" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
