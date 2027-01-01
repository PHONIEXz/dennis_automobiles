CREATE TABLE "RecentView" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "customerId" TEXT NOT NULL REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "listing" TEXT NOT NULL
);
CREATE UNIQUE INDEX "RecentView_customerId_listing_key" ON "RecentView"("customerId","listing");
