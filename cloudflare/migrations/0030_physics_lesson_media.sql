CREATE TABLE IF NOT EXISTS GrowingPhysicsMedia (
 Id TEXT PRIMARY KEY, UnitId TEXT NOT NULL, NodeId TEXT NOT NULL, QuestionId TEXT NOT NULL,
 ContentHash TEXT NOT NULL, Manifest TEXT NOT NULL, Ready INTEGER NOT NULL DEFAULT 0,
 CreatedAt TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS IX_PhysicsMedia_ReadyNode ON GrowingPhysicsMedia(UnitId,NodeId) WHERE Ready=1;
CREATE INDEX IF NOT EXISTS IX_PhysicsMedia_Question ON GrowingPhysicsMedia(UnitId,QuestionId,ContentHash,Ready);
CREATE TABLE IF NOT EXISTS GrowingPhysicsMediaState (
 StudentId TEXT NOT NULL, UnitId TEXT NOT NULL, QuestionId TEXT NOT NULL, ContentHash TEXT NOT NULL,
 WrongCount INTEGER NOT NULL DEFAULT 0, Correct INTEGER NOT NULL DEFAULT 0,
 LastAnswer TEXT, UpdatedAt TEXT NOT NULL,
 PRIMARY KEY(StudentId,UnitId,QuestionId,ContentHash)
);
CREATE TABLE IF NOT EXISTS GrowingPhysicsMediaAttempts (
 StudentId TEXT NOT NULL, AttemptId TEXT NOT NULL, UnitId TEXT NOT NULL, QuestionId TEXT NOT NULL,
 ContentHash TEXT NOT NULL, Answer TEXT NOT NULL, Correct INTEGER NOT NULL, CreatedAt TEXT NOT NULL,
 PRIMARY KEY(StudentId,AttemptId)
);
