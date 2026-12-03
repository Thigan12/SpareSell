CREATE TABLE "marketplace_customers" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "fullName" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "marketplace_sessions" (
  "tokenHash" TEXT PRIMARY KEY,
  "customerId" TEXT NOT NULL REFERENCES "marketplace_customers" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "marketplace_sessions_customerId_idx" ON "marketplace_sessions" ("customerId");

CREATE TABLE "merchant_applications" (
  "id" TEXT PRIMARY KEY,
  "shopName" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "ownerEmail" TEXT NOT NULL,
  "brNumber" TEXT NOT NULL UNIQUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "marketplace_support_tickets" (
  "id" TEXT PRIMARY KEY,
  "orderNumber" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "marketplace_support_tickets_orderNumber_idx" ON "marketplace_support_tickets" ("orderNumber");
