import { HttpError, type Database, type Statement } from './database';

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export interface LearningEvent {
  id: string; deviceId: string; kind: 'activity' | 'attempt'; subject: 'math' | 'english' | 'physics';
  unitId: string; contentId: string; title: string; source: string; occurredAt: string;
  startedAt?: string; durationMs?: number; questionRevision?: string;
  verdict?: string; answer?: string; expectedAnswer?: string; feedback?: string; score?: number; assisted?: boolean;
}
const invalid = (): never => { throw new HttpError(400, '学习记录格式无效，请更新客户端后重试。'); };
function text(value: unknown, max: number, required = false): string {
  if (value === undefined && !required) return '';
  if (typeof value !== 'string' || value.length > max || required && !value.trim() || value.includes('\0')) return invalid();
  return value;
}
function timestamp(value: unknown, now: number): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) return invalid();
  const time = Date.parse(value);
  if (!Number.isFinite(time) || time < 946684800000 || time > now + 300000 || new Date(time).toISOString().slice(0, 10) !== value.slice(0, 10)) return invalid();
  return new Date(time).toISOString();
}
export function normalizeLearningEvent(input: unknown, now = Date.now()): LearningEvent {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return invalid();
  const row = input as Record<string, unknown>;
  const allowed = ['id','deviceId','kind','subject','unitId','contentId','title','source','occurredAt','startedAt','durationMs','questionRevision','verdict','answer','expectedAnswer','feedback','score','assisted'];
  if (Object.keys(row).some(key => !allowed.includes(key)) || typeof row.id !== 'string' || !uuid.test(row.id) || typeof row.deviceId !== 'string' || !uuid.test(row.deviceId) || typeof row.kind !== 'string' || !['activity', 'attempt'].includes(row.kind) || typeof row.subject !== 'string' || !['math','english','physics'].includes(row.subject)) return invalid();
  const unitId = text(row.unitId, 100, true);
  if (!new RegExp(`^${row.subject}-[a-z0-9]+(?:-[a-z0-9]+)*$`).test(unitId)) return invalid();
  const result: LearningEvent = { id: String(row.id).toLowerCase(), deviceId: String(row.deviceId).toLowerCase(), kind: row.kind as LearningEvent['kind'], subject: row.subject as LearningEvent['subject'], unitId,
    contentId: text(row.contentId, 300, true), title: text(row.title, 2000, true), source: text(row.source, 80, true), occurredAt: timestamp(row.occurredAt, now) };
  // Photo-bank grading already supplies server evidence. The client must not duplicate it.
  if (result.source === 'photo') return invalid();
  if (result.kind === 'activity') {
    result.startedAt = timestamp(row.startedAt, now);
    if (!Number.isSafeInteger(row.durationMs) || Number(row.durationMs) <= 0 || Number(row.durationMs) > 120000 || Number(row.durationMs) > Date.parse(result.occurredAt) - Date.parse(result.startedAt)) return invalid();
    result.durationMs = Number(row.durationMs);
    return result;
  }
  result.questionRevision = text(row.questionRevision, 100, true);
  if (typeof row.verdict !== 'string' || !['correct','incorrect','partial','review','unanswered'].includes(row.verdict)) return invalid();
  result.verdict = String(row.verdict);
  result.answer = text(row.answer, 20000); result.expectedAnswer = text(row.expectedAnswer, 20000); result.feedback = text(row.feedback, 20000);
  if (row.score !== undefined) { if (typeof row.score !== 'number' || !Number.isFinite(row.score) || row.score < 0 || row.score > 100) return invalid(); result.score = row.score; }
  if (row.assisted !== undefined && typeof row.assisted !== 'boolean') return invalid();
  result.assisted = row.assisted === true;
  return result;
}
const beijingDay = (ms: number): string => new Date(ms + 28800000).toISOString().slice(0, 10);
function intervalStatements(student: string, event: LearningEvent): Statement[] {
  if (event.kind !== 'activity') return [];
  const end = Date.parse(event.occurredAt), start = end - event.durationMs!;
  const midnight = Date.parse(`${beijingDay(start)}T00:00:00Z`) + 86400000 - 28800000;
  const pieces = end > midnight ? [[start, midnight], [midnight, end]] : [[start, end]];
  return pieces.map(([begin, finish]) => ({ sql: `INSERT INTO GrowingLearningIntervals(StudentId,EventId,Day,Subject,UnitId,ContentId,StartedAt,EndedAt)
    VALUES (?1,?2,?3,?4,?5,?6,?7,?8) ON CONFLICT(StudentId,EventId,Day) DO NOTHING`, params: [student,event.id,beijingDay(begin),event.subject,event.unitId,event.contentId,begin,finish] }));
}
export async function uploadLearningEvents(db: Database, student: string, input: unknown): Promise<{ accepted: string[]; receivedAt: string }> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return invalid();
  const body = input as Record<string, unknown>;
  if (Object.keys(body).some(key => key !== 'events') || !Array.isArray(body.events) || !body.events.length || body.events.length > 100) return invalid();
  const receivedAt = new Date().toISOString();
  const events = body.events.map(value => normalizeLearningEvent(value));
  const statements = events.flatMap(event => [{ sql: `INSERT INTO GrowingLearningEvents(StudentId,Id,DeviceId,Kind,Subject,UnitId,ContentId,Day,OccurredAt,Payload,ReceivedAt)
    VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)
    ON CONFLICT(StudentId,Id) DO UPDATE SET Payload=CASE WHEN GrowingLearningEvents.Payload=excluded.Payload THEN GrowingLearningEvents.Payload ELSE NULL END`,
    params: [student,event.id,event.deviceId,event.kind,event.subject,event.unitId,event.contentId,beijingDay(Date.parse(event.occurredAt)),event.occurredAt,JSON.stringify(event),receivedAt] }, ...intervalStatements(student,event)]);
  try { await db.batch(statements); }
  catch (error) {
    if (String(error).includes('NOT NULL constraint failed: GrowingLearningEvents.Payload')) throw new HttpError(409, '学习记录重复编号的内容不一致；本批记录未写入，请保留本机数据并重试。');
    throw error;
  }
  return { accepted: [...new Set(events.map(event => event.id))], receivedAt };
}
