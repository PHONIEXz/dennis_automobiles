CREATE TABLE "PriorPurchase" (
  "customerId" TEXT NOT NULL PRIMARY KEY REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "verifiedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "SaleRequest" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "customerId" TEXT NOT NULL REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "vehicleId" TEXT NOT NULL REFERENCES "Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "kind" TEXT NOT NULL CHECK ("kind" IN ('orders','reservations')),
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "title" TEXT NOT NULL,
  "price" BIGINT NOT NULL,
  "days" INTEGER CHECK ("days" BETWEEN 1 AND 30),
  "method" TEXT,
  "state" TEXT,
  "address" TEXT,
  "phone" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  "approvedAt" DATETIME,
  "expiresAt" DATETIME
);
CREATE UNIQUE INDEX "one_active_sale" ON "SaleRequest"("vehicleId") WHERE "status"='APPROVED';
CREATE UNIQUE INDEX "one_pending_sale" ON "SaleRequest"("customerId","vehicleId","kind") WHERE "status"='PENDING';
CREATE INDEX "SaleRequest_status_expiresAt_idx" ON "SaleRequest"("status","expiresAt");
CREATE INDEX "SaleRequest_customerId_kind_idx" ON "SaleRequest"("customerId","kind");
