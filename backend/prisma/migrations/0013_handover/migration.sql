CREATE TABLE "OwnerIdentity" (
 "id" INTEGER NOT NULL PRIMARY KEY CHECK ("id"=1),
 "email" TEXT NOT NULL,
 "sealed" TEXT NOT NULL
);
CREATE TABLE "OwnerInvite" (
 "id" INTEGER NOT NULL PRIMARY KEY CHECK ("id"=1),
 "email" TEXT NOT NULL,
 "digest" TEXT NOT NULL,
 "session" TEXT NOT NULL,
 "expiresAt" DATETIME NOT NULL
);
