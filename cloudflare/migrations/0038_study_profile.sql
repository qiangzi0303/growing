-- NULL keeps pre-existing accounts on the original grade 8 textbooks.
ALTER TABLE "GrowingUsers" ADD COLUMN "StudyProfile" TEXT
  CHECK ("StudyProfile" IS NULL OR json_valid("StudyProfile"));
