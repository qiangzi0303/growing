ALTER TABLE GrowingPhysicsMedia ADD COLUMN Kind TEXT NOT NULL DEFAULT 'lesson';
DROP INDEX IF EXISTS IX_PhysicsMedia_ReadyNode;
CREATE UNIQUE INDEX IX_PhysicsMedia_ReadyLesson ON GrowingPhysicsMedia(UnitId,NodeId) WHERE Ready=1 AND Kind='lesson';
CREATE UNIQUE INDEX IX_PhysicsMedia_ReadyQuestion ON GrowingPhysicsMedia(UnitId,QuestionId) WHERE Ready=1 AND Kind='question';
