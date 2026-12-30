-- CreateTable
CREATE TABLE "Vehicle" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "make" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "bodyType" TEXT NOT NULL,
    "condition" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "town" TEXT NOT NULL,
    "priceNaira" BIGINT NOT NULL CHECK(typeof("priceNaira") = 'integer' AND "priceNaira" > 0),
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "mileageKm" INTEGER,
    "fuel" TEXT,
    "transmission" TEXT,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "VehicleMedia" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "vehicleId" TEXT NOT NULL,
    "objectKey" TEXT NOT NULL,
    "caption" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    CONSTRAINT "VehicleMedia_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Customer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Enquiry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "vehicleId" TEXT,
    "customerId" TEXT,
    "senderName" TEXT NOT NULL,
    "contact" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" DATETIME,
    CONSTRAINT "Enquiry_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Enquiry_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VehicleRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "retryKey" TEXT NOT NULL,
    "vehicle" TEXT NOT NULL,
    "preferredYears" TEXT,
    "condition" TEXT,
    "state" TEXT NOT NULL,
    "town" TEXT,
    "budgetNaira" BIGINT NOT NULL CHECK(typeof("budgetNaira") = 'integer' AND "budgetNaira" > 0),
    "preferences" TEXT,
    "flexibility" TEXT,
    "timing" TEXT,
    "contact" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "consentAt" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "followUpAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "VehicleRequest_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RequestEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "requestId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RequestEvent_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "VehicleRequest" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Proposal" (
    "requestId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("requestId", "customerId", "vehicleId"),
    CONSTRAINT "Proposal_requestId_customerId_fkey" FOREIGN KEY ("requestId", "customerId") REFERENCES "VehicleRequest" ("id", "customerId") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Proposal_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Inspection" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "requestId" TEXT,
    "preferredAt" DATETIME NOT NULL,
    "area" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "confirmedAt" DATETIME,
    "cancelledAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Inspection_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Inspection_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Inspection_requestId_customerId_vehicleId_fkey" FOREIGN KEY ("requestId", "customerId", "vehicleId") REFERENCES "Proposal" ("requestId", "customerId", "vehicleId") ON DELETE RESTRICT ON UPDATE NO ACTION
);

-- CreateIndex
CREATE INDEX "Vehicle_status_state_priceNaira_idx" ON "Vehicle"("status", "state", "priceNaira");

-- CreateIndex
CREATE INDEX "Vehicle_make_model_idx" ON "Vehicle"("make", "model");

-- CreateIndex
CREATE UNIQUE INDEX "VehicleMedia_objectKey_key" ON "VehicleMedia"("objectKey");

-- CreateIndex
CREATE UNIQUE INDEX "VehicleMedia_vehicleId_position_key" ON "VehicleMedia"("vehicleId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_email_key" ON "Customer"("email");

-- CreateIndex
CREATE INDEX "Enquiry_vehicleId_createdAt_idx" ON "Enquiry"("vehicleId", "createdAt");

-- CreateIndex
CREATE INDEX "Enquiry_resolvedAt_createdAt_idx" ON "Enquiry"("resolvedAt", "createdAt");

-- CreateIndex
CREATE INDEX "VehicleRequest_status_followUpAt_idx" ON "VehicleRequest"("status", "followUpAt");

-- CreateIndex
CREATE UNIQUE INDEX "VehicleRequest_customerId_retryKey_key" ON "VehicleRequest"("customerId", "retryKey");

-- CreateIndex
CREATE UNIQUE INDEX "VehicleRequest_id_customerId_key" ON "VehicleRequest"("id", "customerId");

-- CreateIndex
CREATE INDEX "RequestEvent_requestId_createdAt_idx" ON "RequestEvent"("requestId", "createdAt");

-- CreateIndex
CREATE INDEX "Inspection_customerId_preferredAt_idx" ON "Inspection"("customerId", "preferredAt");

