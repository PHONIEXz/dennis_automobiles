CREATE TABLE "Receipt" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "customerId" TEXT NOT NULL REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "key" TEXT NOT NULL
);
CREATE UNIQUE INDEX "Receipt_customerId_key_key" ON "Receipt"("customerId","key");
