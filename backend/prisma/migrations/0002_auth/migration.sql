-- AlterTable
ALTER TABLE "Customer" ADD COLUMN "passwordHash" TEXT;

-- CreateTable
CREATE TABLE "LoginSession" (
    "digest" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT,
    "ownerVersion" TEXT,
    "expiresAt" DATETIME NOT NULL,
    CONSTRAINT "LoginSession_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EmailCode" (
    "digest" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "OwnerStep" (
    "version" TEXT NOT NULL PRIMARY KEY,
    "step" INTEGER NOT NULL
);

-- CreateIndex
CREATE INDEX "LoginSession_expiresAt_idx" ON "LoginSession"("expiresAt");

-- CreateIndex
CREATE INDEX "EmailCode_expiresAt_idx" ON "EmailCode"("expiresAt");
