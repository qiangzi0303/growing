CREATE TABLE IF NOT EXISTS GrowingPomodoros (
 StudentId TEXT NOT NULL REFERENCES GrowingUsers(Id),
 UnitId TEXT NOT NULL,
 RoundId TEXT NOT NULL,
 Day TEXT NOT NULL,
 Subject TEXT NOT NULL CHECK(Subject IN ('english','math','physics')),
 Value TEXT NOT NULL,
 UpdatedAt TEXT NOT NULL,
 PRIMARY KEY(StudentId,UnitId,RoundId)
);
CREATE INDEX IF NOT EXISTS GrowingPomodorosDay ON GrowingPomodoros(StudentId,Day,Subject);
