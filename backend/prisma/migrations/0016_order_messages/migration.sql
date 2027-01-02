ALTER TABLE "SaleRequest" ADD COLUMN "policyVersion" TEXT;
ALTER TABLE "SaleRequest" ADD COLUMN "acceptedAt" DATETIME;
ALTER TABLE "SaleRequest" ADD COLUMN "intent" TEXT;
ALTER TABLE "SaleRequest" ADD COLUMN "whatsappConsent" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "OrderMessage" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "saleId" TEXT NOT NULL REFERENCES "SaleRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "author" TEXT NOT NULL CHECK ("author" IN ('Buyer','Dealership')),
  "body" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "OrderMessage_saleId_id_idx" ON "OrderMessage"("saleId","id");
