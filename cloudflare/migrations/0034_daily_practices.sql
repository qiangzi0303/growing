CREATE TABLE GrowingDailyPractices (
  StudentId TEXT NOT NULL REFERENCES GrowingUsers(Id),
  Id TEXT NOT NULL,
  DeviceId TEXT NOT NULL,
  StorageKey TEXT NOT NULL,
  AttemptId TEXT NOT NULL,
  Revision INTEGER NOT NULL CHECK(Revision>=0),
  Digest TEXT NOT NULL,
  Subject TEXT NOT NULL,
  UnitId TEXT NOT NULL,
  NodeId TEXT NOT NULL,
  Day TEXT NOT NULL,
  Round INTEGER NOT NULL,
  Status TEXT NOT NULL,
  Score REAL,
  StartedAt INTEGER,
  SubmittedAt INTEGER,
  ReceivedAt TEXT NOT NULL,
  PRIMARY KEY(StudentId,Id)
);
CREATE INDEX GrowingDailyPracticeDay ON GrowingDailyPractices(StudentId,Day,Subject);
-- Keep large handwriting originals below D1's per-row size limit.
CREATE TABLE GrowingDailyPracticeChunks (
  StudentId TEXT NOT NULL,
  PracticeId TEXT NOT NULL,
  Position INTEGER NOT NULL,
  Content TEXT NOT NULL,
  PRIMARY KEY(StudentId,PracticeId,Position),
  FOREIGN KEY(StudentId,PracticeId) REFERENCES GrowingDailyPractices(StudentId,Id)
);
CREATE TABLE GrowingDailyPracticeEvents (
  StudentId TEXT NOT NULL,
  PracticeId TEXT NOT NULL,
  EventId TEXT NOT NULL,
  PRIMARY KEY(StudentId,PracticeId,EventId),
  FOREIGN KEY(StudentId,PracticeId) REFERENCES GrowingDailyPractices(StudentId,Id)
);
