CREATE TABLE GrowingLearningEvents (
  StudentId TEXT NOT NULL REFERENCES GrowingUsers(Id),
  Id TEXT NOT NULL,
  DeviceId TEXT NOT NULL,
  Kind TEXT NOT NULL CHECK(Kind IN ('activity','attempt')),
  Subject TEXT NOT NULL CHECK(Subject IN ('math','english','physics')),
  UnitId TEXT NOT NULL,
  ContentId TEXT NOT NULL,
  Day TEXT NOT NULL,
  OccurredAt TEXT NOT NULL,
  Payload TEXT NOT NULL,
  ReceivedAt TEXT NOT NULL,
  PRIMARY KEY(StudentId,Id)
);
CREATE INDEX GrowingLearningEventDay ON GrowingLearningEvents(StudentId,Day,Subject,Kind);
CREATE TABLE GrowingLearningIntervals (
  StudentId TEXT NOT NULL,
  EventId TEXT NOT NULL,
  Day TEXT NOT NULL,
  Subject TEXT NOT NULL,
  UnitId TEXT NOT NULL,
  ContentId TEXT NOT NULL,
  StartedAt INTEGER NOT NULL,
  EndedAt INTEGER NOT NULL CHECK(EndedAt>StartedAt),
  PRIMARY KEY(StudentId,EventId,Day),
  FOREIGN KEY(StudentId,EventId) REFERENCES GrowingLearningEvents(StudentId,Id)
);
CREATE INDEX GrowingLearningIntervalDay ON GrowingLearningIntervals(StudentId,Day,Subject,StartedAt,EndedAt);

CREATE VIEW GrowingLearningAttemptEvidence AS
SELECT StudentId AS studentId, Id AS id, Day AS day, Subject AS subject, UnitId AS unitId,
  json_array('event',Subject,UnitId,ContentId,json_extract(Payload,'$.questionRevision')) AS questionId,
  OccurredAt AS at, json_extract(Payload,'$.title') AS title,
  json_extract(Payload,'$.verdict') AS verdict, json_extract(Payload,'$.answer') AS studentAnswer,
  json_extract(Payload,'$.expectedAnswer') AS expectedAnswer, json_extract(Payload,'$.feedback') AS feedback,
  json_extract(Payload,'$.source') AS source, json_extract(Payload,'$.questionRevision') AS questionRevision,
  COALESCE(json_extract(Payload,'$.assisted'),0) AS assisted, ReceivedAt AS syncedAt
FROM GrowingLearningEvents WHERE Kind='attempt'
UNION ALL
SELECT p.StudentId, g.Id, date(g.CreatedAt,'+8 hours'), p.Subject, q.UnitId,
  'photo/'||q.Id||'/'||g.QuestionRevision, g.CreatedAt, q.Text,
  json_extract(g.Result,'$.verdict'), g.StudentAnswer, q.Answer, COALESCE(json_extract(g.Result,'$.feedback'),''),
  'photo', CAST(g.QuestionRevision AS TEXT), 0, g.CreatedAt
FROM GrowingPhotoGrades g
JOIN GrowingPhotoQuestions q ON q.Id=g.QuestionId AND q.Revision=g.QuestionRevision
JOIN GrowingQuestionPapers p ON p.Id=q.PaperId
WHERE p.Mode<>'paper-draft' AND p.Mode NOT LIKE 'unit-wrong-%';

CREATE VIEW GrowingLearningAttemptRanked AS
SELECT *,
  sum(CASE WHEN verdict IN ('correct','incorrect','partial') AND assisted=0 THEN 1 ELSE 0 END)
    OVER (PARTITION BY studentId,questionId ORDER BY at,id ROWS UNBOUNDED PRECEDING) AS validOrdinal,
  COALESCE(sum(CASE WHEN verdict IN ('incorrect','partial') THEN 1 ELSE 0 END)
    OVER (PARTITION BY studentId,questionId ORDER BY at,id ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) AS priorWrong
FROM GrowingLearningAttemptEvidence;

CREATE VIEW GrowingLearningDailyTime AS
WITH previous AS (
  SELECT *, max(EndedAt) OVER (PARTITION BY StudentId,Day,Subject ORDER BY StartedAt,EndedAt,EventId ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS priorEnd
  FROM GrowingLearningIntervals
), grouped AS (
  SELECT *,sum(CASE WHEN priorEnd IS NULL OR StartedAt>priorEnd THEN 1 ELSE 0 END)
    OVER (PARTITION BY StudentId,Day,Subject ORDER BY StartedAt,EndedAt,EventId ROWS UNBOUNDED PRECEDING) AS segment
  FROM previous
), merged AS (
  SELECT StudentId,Day,Subject,segment,min(StartedAt) AS start,max(EndedAt) AS end
  FROM grouped GROUP BY StudentId,Day,Subject,segment
)
SELECT StudentId,Day,Subject,sum(end-start)/60000.0 AS Minutes FROM merged GROUP BY StudentId,Day,Subject;

