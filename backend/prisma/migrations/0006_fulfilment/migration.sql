CREATE TABLE "OrderEvent" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "saleId" TEXT NOT NULL REFERENCES "SaleRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "stage" TEXT NOT NULL,
  "at" DATETIME,
  "note" TEXT,
  "activeSlot" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "readAt" DATETIME
);
CREATE INDEX "OrderEvent_saleId_id_idx" ON "OrderEvent"("saleId","id");
CREATE UNIQUE INDEX "OrderEvent_activeSlot_key" ON "OrderEvent"("activeSlot");
