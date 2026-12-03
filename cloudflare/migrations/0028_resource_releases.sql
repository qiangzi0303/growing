-- Resource updates are independent of APK catalogs and user learning records.
CREATE TABLE IF NOT EXISTS "GrowingResourceObjects" (
  "Sha256" TEXT PRIMARY KEY CHECK(length("Sha256")=64),
  "SizeBytes" INTEGER NOT NULL CHECK("SizeBytes" BETWEEN 0 AND 26214400)
);
CREATE TABLE IF NOT EXISTS "GrowingResourceReleases" (
  "ResourceVersion" INTEGER PRIMARY KEY CHECK("ResourceVersion" BETWEEN 1 AND 9007199254740991),
  "ShellContract" INTEGER NOT NULL CHECK("ShellContract">0),
  "MinApkVersionCode" INTEGER NOT NULL CHECK("MinApkVersionCode">0),
  "MaxApkVersionCode" INTEGER,
  "ManifestSha256" TEXT NOT NULL,
  "SignatureSha256" TEXT NOT NULL,
  "KeyId" TEXT NOT NULL,
  "PublishedAt" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS "GrowingResourceChannels" (
  "ResourceVersion" INTEGER NOT NULL REFERENCES "GrowingResourceReleases"("ResourceVersion"),
  "Channel" TEXT NOT NULL CHECK("Channel" IN ('stable','preview')),
  PRIMARY KEY ("ResourceVersion","Channel")
);
CREATE INDEX IF NOT EXISTS "IX_ResourceCompatibility" ON "GrowingResourceReleases"("ShellContract","ResourceVersion" DESC);
CREATE INDEX IF NOT EXISTS "IX_ResourceChannels" ON "GrowingResourceChannels"("Channel","ResourceVersion" DESC);
