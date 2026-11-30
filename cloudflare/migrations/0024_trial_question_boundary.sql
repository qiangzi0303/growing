-- Additive preparation only. No activation or student data changes here.
CREATE TABLE IF NOT EXISTS GrowingTrialQuestionBanks (
 Version TEXT PRIMARY KEY,
 Manifest TEXT NOT NULL,
 Fingerprint TEXT NOT NULL,
 ActivatedAt TEXT NOT NULL,
 ActorId TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS GrowingTrialQuestionBackups (
 Version TEXT NOT NULL,
 StudentId TEXT NOT NULL,
 Payload TEXT NOT NULL,
 CreatedAt TEXT NOT NULL,
 PRIMARY KEY(Version,StudentId)
);
CREATE TABLE IF NOT EXISTS GrowingTrialQuestionGuards (
 Id TEXT PRIMARY KEY,
 Passed INTEGER NOT NULL CONSTRAINT growing_trial_cas CHECK(Passed=1)
);
