CREATE TABLE "shop_pos_workspaces" (
  "shopId" TEXT PRIMARY KEY,
  "state" JSONB NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "shop_pos_workspaces_shopId_fkey"
    FOREIGN KEY ("shopId") REFERENCES "partner_shops" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
