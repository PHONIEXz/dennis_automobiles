CREATE TABLE "ListingView" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "vehicleId" TEXT NOT NULL REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "day" TEXT NOT NULL
);
CREATE INDEX "ListingView_day_vehicleId_idx" ON "ListingView"("day","vehicleId");
