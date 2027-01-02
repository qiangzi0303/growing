import { HttpError, type Database, type Statement } from './database';
import { hash } from './auth';
import { normalizeLearningEvent } from './learning-events';
import units from './question-unit-rules.json';
import catalog from './photo-learning-catalog.json';
import mathFormat from '../../platform-web/math-format.js';

type Row = Record<string, unknown>;
interface Question extends Row { id: string; prompt: string; points: number; type: string; items?: Question[] }
interface Attempt extends Row {
  id: string; subject: string; unitId: string; nodeId: string; day: string; round?: number;
  status: string; startedAt: number | null; submittedAt: number | null; score: number | null;
  questions: Question[]; answers: Record<string, Row>; results: Record<string, Row>;
}
const invalid = (): never => { throw new HttpError(400, '每日一练记录格式无效，原记录需保留。'); };
const object = (value: unknown): value is Row => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const string = (value: unknown, max: number): value is string => typeof value === 'string' && value.length > 0 && value.length <= max && !value.includes('\0');
const text = (value: unknown): string => typeof value === 'string' ? value : value == null ? '' : JSON.stringify(value);
const keyPattern = /^growing-(math|physics)-daily-(?:pilot-)?v1:((?=\1-)(?:math-(?:7a-0[1-6]|7b-(?:0[7-9]|1[0-2])|8a-0[1-5]|8b-(?:0[6-9]|1[01])|9a-0[1-4]|9b-0[5-8])|physics-(?:8a-0[1-5]|8b-(?:0[6-9]|10)|9a-1[1-4]|9b-1[5-8]))):([a-z0-9-]+)$|^growing-english-daily-v1:(english-(?:[78][ab]-0[1-8]|9a-0[1-8]|9b-0[1-4]))$/;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const dayAt = (at: number) => new Date(at + 28800000).toISOString().slice(0, 10);
function validOriginal(doc: unknown, subject: unknown, unitId: unknown) {
  if (!object(doc) || doc.subject !== subject || doc.unitId !== unitId || !Array.isArray(doc.pages) || !doc.pages.length || doc.pages.length > 20) return false;
  if (doc.photos !== undefined && (!Array.isArray(doc.photos) || doc.photos.length !== doc.pages.length || doc.photos.some(p => p !== null && (typeof p !== 'string' || !/^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(p))))) return false;
  return doc.pages.every(page => Array.isArray(page) && page.every(s => object(s) && ['pen','eraser'].includes(String(s.tool)) && typeof s.width === 'number' && s.width > 0 && s.width <= 40 &&
    Array.isArray(s.points) && s.points.every(p => Array.isArray(p) && p.length === 3 && p.every(v => typeof v === 'number' && Number.isFinite(v)) && p[0]>=0 && p[0]<=800 && p[1]>=0 && p[1]<=1100 && p[2]>=0 && p[2]<=1)));
}

export function normalizeDailyPractice(input: unknown) {
  if (!object(input) || Object.keys(input).some(k => !['deviceId','key','revision','attempt'].includes(k)) ||
      typeof input.deviceId !== 'string' || !uuid.test(input.deviceId) || !string(input.key, 300) ||
      !Number.isSafeInteger(input.revision) || Number(input.revision) < 0 || !object(input.attempt)) return invalid();
  const match = keyPattern.exec(input.key), a = input.attempt;
  if (!match || a.subject !== (match[1] || 'english') || a.unitId !== (match[2] || match[4]) || a.nodeId !== (match[3] || 'unit-daily') ||
      !string(a.id, 400) || !string(a.day, 10) || !/^\d{4}-\d{2}-\d{2}$/.test(a.day) ||
      !Number.isFinite(Date.parse(a.day)) || new Date(a.day).toISOString().slice(0,10) !== a.day || a.day < '2000-01-01' || a.day > dayAt(Date.now()) ||
      !['ready','running','submitted','graded'].includes(String(a.status)) ||
      (a.round !== undefined && (!Number.isSafeInteger(a.round) || Number(a.round) < 1)) ||
      (a.uploadRevision !== undefined && a.uploadRevision !== input.revision) ||
      !Array.isArray(a.questions) || a.questions.length !== 4 || !object(a.answers) || !object(a.results)) return invalid();
  const time = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 946684800000 && v <= Date.now() + 300000;
  if (a.status === 'ready' ? a.startedAt !== null || a.submittedAt !== null : !time(a.startedAt) || dayAt(Number(a.startedAt)) !== a.day) return invalid();
  if (['submitted','graded'].includes(String(a.status)) ? !time(a.submittedAt) || Number(a.submittedAt) < Number(a.startedAt) : a.submittedAt !== null) return invalid();
  const questions = a.questions as Question[];
  if (new Set(questions.map(q => q?.id)).size !== 4) return invalid();
  for (const [n, q] of questions.entries()) {
    if (!object(q) || !string(q.id, 180) || !string(q.prompt, 100000) || q.points !== [2,2,2,4][n]) return invalid();
    if (a.subject === 'english') {
      if (q.type !== 'fill' || !Array.isArray(q.items) || q.items.length !== [10,4,2,4][n] ||
          new Set(q.items.map(i => i?.id)).size !== q.items.length || q.items.some(i => !object(i) || !string(i.id,180) || !string(i.prompt,100000) || i.points !== [.2,.5,1,1][n])) return invalid();
    } else if (q.type !== ['choice','fill','solution','solution'][n]) return invalid();
    const answer = a.answers[q.id], result = a.results[q.id];
    if (answer !== undefined && !object(answer) || result !== undefined && !object(result)) return invalid();
    if (answer?.doc !== undefined && (q.type !== 'solution' || !validOriginal(answer.doc,a.subject,a.unitId))) return invalid();
    if (a.subject !== 'english' && answer && (q.type === 'choice' && answer.value !== null && (!Number.isInteger(answer.value) || !Array.isArray(q.options) || Number(answer.value)<0 || Number(answer.value)>=q.options.length) || q.type === 'fill' && (typeof answer.value !== 'string' || answer.value.length>10000))) return invalid();
    if (result && (!result.pending && (typeof result.score !== 'number' || !Number.isFinite(result.score) || result.score < 0 || result.score > q.points))) return invalid();
    if (a.subject === 'english' && answer) {
      try { const values = JSON.parse(String(answer.value)); if (!Array.isArray(values) || values.length !== q.items!.length || values.some(v => typeof v !== 'string' || v.length > 800)) return invalid(); } catch { return invalid(); }
    }
    if (result?.items !== undefined && (!Array.isArray(result.items) || result.items.length !== q.items?.length || result.items.some((r, i) => !object(r) || r.id !== q.items![i].id || !r.pending && (typeof r.score !== 'number' || !Number.isFinite(r.score) || r.score < 0 || r.score > q.items![i].points)))) return invalid();
  }
  if (Object.keys(a.answers).some(id => !questions.some(q => q.id === id)) || Object.keys(a.results).some(id => !questions.some(q => q.id === id))) return invalid();
  if (a.status === 'graded' && (questions.some(q => !object((a.results as Row)[q.id]) || (a.results as Record<string, Row>)[q.id].pending) ||
      typeof a.score !== 'number' || Math.abs(a.score - questions.reduce((sum,q) => sum + Number((a.results as Record<string, Row>)[q.id].score), 0)) > 1e-8)) return invalid();
  if (a.status !== 'graded' && a.score !== null) return invalid();
  return { deviceId: input.deviceId.toLowerCase(), key: input.key, revision: Number(input.revision), attempt: a as Attempt };
}

function answerText(q: Row, value: unknown) {
  return Number.isInteger(value) && Array.isArray(q.options) ? `${String.fromCharCode(65 + Number(value))}. ${q.options[Number(value)] ?? ''}` : text(value);
}
export function dailyPracticeQuestions(a: Attempt) {
  return a.questions.flatMap(q => {
    const answer = a.answers[q.id], result = a.results[q.id];
    const values = a.subject === 'english' && answer ? JSON.parse(String(answer.value)) as string[] : [];
    return (a.subject === 'english' ? q.items! : [q]).map((item, i) => {
      const r = a.subject === 'english' ? (result?.items as Row[] | undefined)?.[i] ?? (!answer && result?.score === 0 && !result.pending ? {score:0,feedback:'未作答'} : undefined) : result;
      const doc = a.subject === 'english' ? null : answer?.doc ?? null;
      const value = a.subject === 'english' ? values[i] ?? '' : answer?.value;
      const hasInk = object(doc) && Array.isArray(doc.pages) && doc.pages.some(p => Array.isArray(p) && p.some(s => object(s) && s.tool === 'pen' && Array.isArray(s.points) && s.points.length));
      const answered = hasInk || value != null && String(value).trim() !== '';
      const valid = r && !r.pending && typeof r.score === 'number' && Number.isFinite(r.score);
      const score = valid ? Number(r.score) : null;
      const verdict = !['submitted','graded'].includes(a.status) || !valid ? 'review' : !answered ? 'unanswered' : score === item.points ? 'correct' : score! > 0 ? 'partial' : 'incorrect';
      return {
        id: a.subject === 'english' ? `${q.id}/${item.id}` : item.id,
        title: [q.passage, item.prompt, Array.isArray(item.options) ? item.options.map((v,n) => `${String.fromCharCode(65+n)}. ${text(v)}`).join('\n') : ''].filter(Boolean).join('\n'),
        section: a.subject === 'english' ? text(q.title || '每日一练') : '',
        answer: doc ? '[手写原稿]' : answerText(item, value), expectedAnswer: answerText(item, item.answer),
        points: item.points, score, verdict, feedback: text(r?.feedback),
        rubric: text(item.rubric || q.rubric), explanation: text(item.explanation),
        source: text(item.source || q.source), diagram: text(item.diagram || q.diagram),
        images: Array.isArray(item.questionImages || q.questionImages) ? (item.questionImages || q.questionImages) as string[] : [], doc,
        revisionContent: [item.prompt, item.answer, q.passage, item.options, item.rubric || q.rubric, q.sourcePart, item.diagram || q.diagram]
      };
    });
  });
}

export async function uploadDailyPractice(db: Database, student: string, input: unknown) {
  const record = normalizeDailyPractice(input), a = record.attempt;
  const payload = JSON.stringify(a);
  if (new TextEncoder().encode(payload).length > 8_000_000) throw new HttpError(413, '每日一练原稿过大，原记录需保留。');
  const id = await hash(JSON.stringify([record.deviceId,record.key,a.id])), digest = await hash(payload), at = new Date().toISOString();
  const guard = 'EXISTS(SELECT 1 FROM GrowingDailyPractices WHERE StudentId=?1 AND Id=?2 AND Revision=?3 AND Digest=?4)';
  const params = [student,id,record.revision,digest];
  const statements: Statement[] = [{ sql: `INSERT INTO GrowingDailyPractices(StudentId,Id,DeviceId,StorageKey,AttemptId,Revision,Digest,Subject,UnitId,NodeId,Day,Round,Status,Score,StartedAt,SubmittedAt,ReceivedAt)
    VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17)
    ON CONFLICT(StudentId,Id) DO UPDATE SET Revision=excluded.Revision,
    Digest=CASE WHEN excluded.Revision=Revision AND excluded.Digest<>Digest THEN NULL ELSE excluded.Digest END,
    Day=excluded.Day,Round=excluded.Round,Status=excluded.Status,Score=excluded.Score,StartedAt=excluded.StartedAt,SubmittedAt=excluded.SubmittedAt,ReceivedAt=excluded.ReceivedAt
    WHERE excluded.Revision>=Revision`, params: [student,id,record.deviceId,record.key,a.id,record.revision,digest,a.subject,a.unitId,a.nodeId,a.day,a.round??1,a.status,a.score,a.startedAt,a.submittedAt,at] },
    { sql: `DELETE FROM GrowingDailyPracticeChunks WHERE StudentId=?1 AND PracticeId=?2 AND ${guard}`, params },
    { sql: `DELETE FROM GrowingLearningEvents WHERE StudentId=?1 AND Id IN (SELECT EventId FROM GrowingDailyPracticeEvents WHERE StudentId=?1 AND PracticeId=?2) AND ${guard}`, params },
    { sql: `DELETE FROM GrowingDailyPracticeEvents WHERE StudentId=?1 AND PracticeId=?2 AND ${guard}`, params }];
  // JSON is escaped before splitting, so chunks may safely split any UTF-16 boundary.
  for (let start = 0, position = 0; start < payload.length; start += 150000, position++) {
    statements.push({sql: `INSERT INTO GrowingDailyPracticeChunks SELECT ?1,?2,?5,?6 WHERE ${guard}`, params: [...params,position,JSON.stringify(payload.slice(start,start+150000))]});
  }
  if (a.submittedAt !== null) for (const q of dailyPracticeQuestions(a)) {
    const hex = (await hash(`daily-practice:${id}:${q.id}`)).slice(0,32);
    const eventId = `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
    const event = normalizeLearningEvent({id:eventId,deviceId:record.deviceId,kind:'attempt',subject:a.subject,unitId:a.unitId,
      contentId:'daily:'+await hash(q.id),title:q.title.slice(0,2000),source:'daily-practice',occurredAt:new Date(a.submittedAt).toISOString(),
      questionRevision:await hash(JSON.stringify(q.revisionContent)),verdict:q.verdict,answer:q.answer.slice(0,20000),expectedAnswer:q.expectedAnswer.slice(0,20000),feedback:q.feedback.slice(0,20000),
      ...(q.score===null?{}:{score:q.score/q.points*100}),assisted:false});
    statements.push({sql:`INSERT INTO GrowingLearningEvents(StudentId,Id,DeviceId,Kind,Subject,UnitId,ContentId,Day,OccurredAt,Payload,ReceivedAt)
      SELECT ?1,?5,?6,'attempt',?7,?8,?9,?10,?11,?12,?13 WHERE ${guard}`,params:[...params,eventId,record.deviceId,a.subject,a.unitId,event.contentId,dayAt(a.submittedAt),event.occurredAt,JSON.stringify(event),at]},
    {sql:`INSERT INTO GrowingDailyPracticeEvents SELECT ?1,?2,?5 WHERE ${guard}`,params:[...params,eventId]});
  }
  try { await db.batch(statements); }
  catch (e) { if (String(e).includes('NOT NULL constraint failed: GrowingDailyPractices.Digest')) throw new HttpError(409, '每日一练版本冲突，原记录需保留。'); throw e; }
  return { id, attemptId:a.id, revision:record.revision };
}

export interface DailyPracticeSummary {
  id: string; attemptId: string; subject: string; unitId: string; nodeId: string; day: string;
  round: number; status: string; score: number | null; startedAt: number | null; submittedAt: number | null; receivedAt: string;
}
function labelSummary(row: DailyPracticeSummary) {
  return { ...row, unitTitle: units.find(unit => unit.id === row.unitId)?.title ?? '单元练习',
    nodeTitle: catalog.knowledge.find(node => node.id === row.nodeId && node.unitId === row.unitId)?.title ?? '每日一练' };
}
const fields = 'Id AS id,AttemptId AS attemptId,Subject AS subject,UnitId AS unitId,NodeId AS nodeId,Day AS day,Round AS round,Status AS status,Score AS score,StartedAt AS startedAt,SubmittedAt AS submittedAt,ReceivedAt AS receivedAt';
export async function listDailyPractices(db: Database, student: string, range: {from:string;to:string;subject:string}) {
  const rows = await db.query<DailyPracticeSummary>(`SELECT ${fields} FROM GrowingDailyPractices WHERE StudentId=?1 AND Day BETWEEN ?2 AND ?3 AND (?4='all' OR Subject=?4) ORDER BY Day DESC,StartedAt,Round LIMIT 1001`,[student,range.from,range.to,range.subject]);
  if(rows.length>1000) throw new HttpError(400,'每日一练记录过多，请缩短日期范围。');
  return rows.map(labelSummary);
}
export async function readDailyPractice(db: Database, student: string, id: string) {
  if(!/^[a-f0-9]{64}$/.test(id)) throw new HttpError(404,'未找到每日一练记录。');
  // Read metadata and all chunks in the same transaction, including during an upload.
  const [rows,chunks] = await db.batch([
    {sql:`SELECT ${fields} FROM GrowingDailyPractices WHERE StudentId=?1 AND Id=?2`,params:[student,id]},
    {sql:'SELECT Content AS content FROM GrowingDailyPracticeChunks WHERE StudentId=?1 AND PracticeId=?2 ORDER BY Position',params:[student,id]}
  ]);
  if(!rows.length) throw new HttpError(404,'未找到每日一练记录。');
  const attempt = JSON.parse(chunks.map(c=>JSON.parse(c.content)).join('')) as Attempt;
  return { summary:labelSummary(rows[0] as DailyPracticeSummary),attempt,questions:dailyPracticeQuestions(attempt).map(({revisionContent,...question})=>({
    ...question,
    formatted: Object.fromEntries((['title','answer','expectedAnswer','feedback','rubric','explanation'] as const).map(key=>[key,mathFormat.html(question[key] || (key==='answer'?'未作答':''))]))
  })) };
}
