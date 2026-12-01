-- Preserve previous catalogs for rollback; only the APK size ceiling changes.
CREATE TABLE IF NOT EXISTS "GrowingAppReleasesV3" (
  "VersionCode" INTEGER PRIMARY KEY CHECK("VersionCode" BETWEEN 1 AND 2147483647),
  "VersionName" TEXT NOT NULL,
  "Filename" TEXT NOT NULL UNIQUE,
  "Sha256" TEXT NOT NULL,
  "SizeBytes" INTEGER NOT NULL CHECK("SizeBytes">0 AND "SizeBytes"<=167772160),
  "Manifest" TEXT NOT NULL,
  "PublishedAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
INSERT OR IGNORE INTO "GrowingAppReleasesV3"
  ("VersionCode","VersionName","Filename","Sha256","SizeBytes","Manifest","PublishedAt")
SELECT "VersionCode","VersionName","Filename","Sha256","SizeBytes","Manifest","PublishedAt"
FROM "GrowingAppReleasesV2";
