ALTER TABLE "marketplace_support_tickets"
  ADD COLUMN "source" TEXT NOT NULL DEFAULT 'CUSTOMER',
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'OPEN',
  ADD COLUMN "accessTokenHash" TEXT,
  ADD COLUMN "shopId" TEXT,
  ADD COLUMN "subOrderId" TEXT,
  ADD COLUMN "orderItemId" TEXT,
  ADD COLUMN "assignedToEmail" TEXT,
  ADD COLUMN "resolvedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "marketplace_support_tickets_accessTokenHash_key" ON "marketplace_support_tickets" ("accessTokenHash");
CREATE INDEX "marketplace_support_tickets_shopId_subOrderId_idx" ON "marketplace_support_tickets" ("shopId", "subOrderId");
CREATE INDEX "marketplace_support_tickets_status_createdAt_idx" ON "marketplace_support_tickets" ("status", "createdAt");

CREATE TABLE "marketplace_support_replies" (
  "id" TEXT PRIMARY KEY,
  "ticketId" TEXT NOT NULL,
  "authorRole" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "marketplace_support_replies_ticketId_fkey"
    FOREIGN KEY ("ticketId") REFERENCES "marketplace_support_tickets" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "marketplace_support_replies_ticketId_createdAt_idx" ON "marketplace_support_replies" ("ticketId", "createdAt");

ALTER TABLE "sub_order_items"
  ADD COLUMN "manufacturerPartNumber" TEXT,
  ADD COLUMN "brand" TEXT,
  ADD COLUMN "unitsPerPack" INTEGER;
