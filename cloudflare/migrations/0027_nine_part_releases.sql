-- Keep the previous catalog intact while allowing nine 20 MiB APK parts.
CREATE TABLE IF NOT EXISTS "GrowingAppReleasesV4" (
  "VersionCode" INTEGER PRIMARY KEY CHECK("VersionCode" BETWEEN 1 AND 2147483647),
  "VersionName" TEXT NOT NULL,
  "Filename" TEXT NOT NULL UNIQUE,
  "Sha256" TEXT NOT NULL,
  "SizeBytes" INTEGER NOT NULL CHECK("SizeBytes">0 AND "SizeBytes"<=188743680),
  "Manifest" TEXT NOT NULL,
  "PublishedAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
INSERT OR IGNORE INTO "GrowingAppReleasesV4"
  ("VersionCode","VersionName","Filename","Sha256","SizeBytes","Manifest","PublishedAt")
SELECT "VersionCode","VersionName","Filename","Sha256","SizeBytes","Manifest","PublishedAt"
FROM "GrowingAppReleasesV3";
