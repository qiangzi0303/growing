CREATE TABLE IF NOT EXISTS "GrowingQuestionMedia" (
  "Id" TEXT PRIMARY KEY,
  "QuestionId" TEXT NOT NULL,
  "UnitId" TEXT NOT NULL,
  "StudentId" TEXT NOT NULL DEFAULT '',
  "ContentHash" TEXT NOT NULL,
  "Identity" TEXT NOT NULL,
  "Mode" TEXT NOT NULL CHECK ("Mode" IN ('video','interactive-2d','interactive-3d')),
  "Title" TEXT NOT NULL,
  "Reason" TEXT NOT NULL,
  "Mime" TEXT NOT NULL CHECK ("Mime" IN ('text/html','video/mp4')),
  "Sha256" TEXT NOT NULL,
  "SizeBytes" INTEGER NOT NULL CHECK ("SizeBytes">0),
  "Status" TEXT NOT NULL DEFAULT 'draft' CHECK ("Status" IN ('draft','uploaded','ready','disabled')),
  "PublishedAt" TEXT,
  "CreatedAt" TEXT NOT NULL,
  "UpdatedAt" TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS "GrowingQuestionMediaLookup" ON "GrowingQuestionMedia" ("StudentId","UnitId","QuestionId","ContentHash","Status");
