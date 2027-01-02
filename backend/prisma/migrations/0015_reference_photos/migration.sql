CREATE TABLE "ExpandedHiddenSample" (
  "id" INTEGER NOT NULL PRIMARY KEY CHECK ("id" BETWEEN 1 AND 12)
);
INSERT INTO "ExpandedHiddenSample" ("id") SELECT "id" FROM "HiddenSample";
DROP TABLE "HiddenSample";
ALTER TABLE "ExpandedHiddenSample" RENAME TO "HiddenSample";
