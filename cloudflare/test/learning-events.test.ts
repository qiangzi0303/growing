import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { connect, Store, type Database, type Statement } from '../src/database';
import { uploadLearningEvents } from '../src/learning-events';
import { dailyLearning, dailyLearningRange } from '../src/daily-learning';
import { learningOverview } from '../src/learning-overview';
import { createHandler, type Env } from '../src/index';
import { hash } from '../src/auth';
import { studyReport } from '../src/study-time';
import { seedDailyLearning } from './fixtures/daily-learning';

const mf = new Miniflare(convertV4MiniflareOptions({ modules: true, script: 'export default {fetch(){return new Response("ok")}}', compatibilityDate: '2026-10-22', d1Databases: ['DB'] }));
let db: Database, store: Store;
const student = '23000000-0000-4000-8000-000000000001', parent = '23000000-0000-4000-8000-000000000002', admin = '23000000-0000-4000-8000-000000000003', stranger = '23000000-0000-4000-8000-000000000004';
const deviceId = '23000000-0000-4000-8000-000000000005';
const day = '2026-12-06';
function attempt(overrides: Record<string, unknown> = {}) {
  return { id: crypto.randomUUID(), deviceId, kind: 'attempt', subject: 'english', unitId: 'english-8a-01', contentId: 'q1', title: 'Choose the correct verb.', source: 'course', occurredAt: `${day}T01:00:00.000Z`, questionRevision: 'v1', verdict: 'incorrect', answer: 'go', expectedAnswer: 'goes', feedback: '注意第三人称单数', ...overrides };
}
function activity(start: string, end: string, overrides: Record<string, unknown> = {}) {
  return { id: crypto.randomUUID(), deviceId, kind: 'activity', subject: 'english', unitId: 'english-8a-01', contentId: 'lesson1', title: '一般现在时', source: 'course', occurredAt: end, startedAt: start, durationMs: Date.parse(end) - Date.parse(start), ...overrides };
}
before(async () => {
  db = connect(await mf.getD1Database('DB') as unknown as D1Database); store = new Store(db);
  for (const name of (await readdir(new URL('../migrations/', import.meta.url))).filter(name => name.endsWith('.sql')).sort()) {
    await db.batch((await readFile(new URL('../migrations/' + name, import.meta.url), 'utf8')).replace(/--[^\n]*/g, '').split(';').map(sql => sql.trim()).filter(Boolean).map(sql => ({ sql })));
  }
  for (const [id, role, token] of [[student, 'Student', 'c'], [parent, 'Parent', 'b'], [admin, 'Student', 'a'], [stranger, 'Parent', 'd']] as const) {
    await store.register({ id, username: `events_${token}`, displayName: `事件${token}`, role, roleConfirmed: 1, passwordHash: 'local-only' });
    await store.createSession(await hash(token.repeat(64)), id, new Date(Date.now() + 86400000).toISOString(), 'local-only', role);
  }
  await db.query('INSERT INTO GrowingAdministrators(UserId) VALUES (?)', [admin]);
  await db.query('INSERT INTO GrowingFamilyLinks(ParentId,StudentId,CreatedAt) VALUES (?,?,?)', [parent, student, new Date().toISOString()]);
});
after(async () => { await mf.dispose(); });

test('upload acknowledges stable ids, deduplicates retries, rejects conflicting payload atomically', async () => {
  const event = attempt();
  assert.deepEqual((await uploadLearningEvents(db, student, { events: [event] })).accepted, [event.id]);
  await uploadLearningEvents(db, student, { events: [event, event] });
  assert.equal((await db.query('SELECT * FROM GrowingLearningEvents WHERE StudentId=?', [student])).length, 1);
  const fresh = attempt({ contentId: 'rollback' });
  await assert.rejects(uploadLearningEvents(db, student, { events: [fresh, { ...event, answer: 'changed' }] }), /重复编号/);
  assert.equal((await db.query('SELECT * FROM GrowingLearningEvents WHERE Id=?', [fresh.id])).length, 0);
});
test('invalid payloads fail before writes: forged student, date, duration, source and non-JSON fields', async () => {
  for (const data of [{ events: [] }, { studentId: stranger, events: [attempt()] }, { events: [attempt({ occurredAt: 'bad' })] }, { events: [attempt({ subject: 'physics' })] }, { events: [attempt({ verdict: 'passed' })] }, { events: [attempt({ answer: 'x'.repeat(20001) })] }, { events: [activity(`${day}T01:00:00Z`, `${day}T01:03:00Z`)] }]) {
    await assert.rejects(uploadLearningEvents(db, student, data));
  }
  for(const overrides of [{kind:['attempt']},{subject:['english']},{verdict:['correct']},{id:{toString:null}},{deviceId:[deviceId]}]) {
    await assert.rejects(uploadLearningEvents(db,student,{events:[attempt(overrides)]}),(error:unknown)=>(error as {status:number}).status===400);
  }
});
test('first attempts survive offline out-of-order upload and correction, review and assistance are excluded', async () => {
  await uploadLearningEvents(db, student, { events: [attempt({ occurredAt: `${day}T02:00:00Z`, verdict: 'correct' }), attempt({ contentId: 'q2', occurredAt: `${day}T01:02:00Z`, verdict: 'review' }), attempt({ contentId: 'q2', occurredAt: `${day}T01:03:00Z`, verdict: 'correct', assisted: true })] });
  await uploadLearningEvents(db, student, { events: [attempt({ contentId: 'q3', occurredAt: '2026-12-05T15:59:00Z' }), attempt({ contentId: 'q3', verdict: 'correct' })] });
  const result = await dailyLearning(db, student, [], dailyLearningRange(day, day, 'english'));
  assert.equal(result.rows[0].firstGraded, 1); assert.equal(result.rows[0].firstCorrect, 0);
  assert.equal(result.rows[0].correctedQuestions, 2);
  assert.equal(result.rows[0].questions.filter(row => row.first).length, 1);
  assert.ok(result.rows[0].questions.some(row => row.studentAnswer === 'go'));
});
test('activity intervals split Beijing midnight, merge overlapping devices, and retain content without timer addition', async () => {
  await uploadLearningEvents(db, student, { events: [activity('2026-12-05T15:59:00Z', '2026-12-05T16:01:00Z'), activity('2026-12-05T16:00:30Z', '2026-12-05T16:01:30Z', { deviceId: crypto.randomUUID() })] });
  const result = await dailyLearning(db, student, [], dailyLearningRange('2026-12-05', day, 'english'));
  assert.equal(result.rows.find(row => row.day === day)!.courseMinutes, 1.5);
  assert.equal(result.rows.find(row => row.day === '2026-12-05')!.courseMinutes, 1);
  assert.equal(result.rows[0].activities[0].title, '一般现在时');
  const report = await studyReport(db, student, []);
  assert.equal(report.subjects.find(row => row.subject === '英语')!.dailyMinutes[day], 1.5);
  assert.ok(report.lastSyncedAt);
});
test('overview and details use consistent evidence, total is independent of pagination and family scoping', async () => {
  const query = new URLSearchParams({ from: day, to: day, pageSize: '1' });
  const result = await learningOverview(db, { id: parent, role: 'Parent' }, query);
  assert.equal(result.total, 1); assert.equal(result.rows[0].minutes, 1.5);
  assert.equal(result.summary.firstGraded, 1); assert.equal(result.summary.firstCorrect, 0);
  assert.equal((await learningOverview(db, { id: stranger, role: 'Parent' }, query)).total, 0);
});
test('real routes enforce upload role, read roles and revoked family binding', async () => {
  const handler = createHandler(() => db), env = { ASSETS: { fetch: async () => new Response('asset') } } as unknown as Env;
  const call = (path: string, token: string, body?: unknown, account = student) => handler(new Request(`https://learn.test/api/${path}`, { method: body ? 'POST' : 'GET', headers: { Cookie: `growing.session=${token.repeat(64)}`, 'X-Growing-Client': '1', 'X-Growing-Learning-Account': account }, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil() {} });
  assert.equal((await call('student/learning-events', 'b', { events: [attempt()] })).status, 403);
  assert.equal((await call('student/learning-events', 'c', { events: [attempt({ contentId: 'route' })] })).status, 200);
  const stale=attempt({contentId:'stale-cookie'});
  assert.equal((await call('student/learning-events','c',{events:[stale]},stranger)).status,409);
  assert.equal((await call('student/learning-events','c',{events:[stale]},'')).status,409);
  assert.equal((await db.query('SELECT Id FROM GrowingLearningEvents WHERE Id=?',[stale.id])).length,0);
  assert.equal((await call(`admin/learning-overview?from=${day}&to=${day}`, 'b')).status, 403);
  assert.equal((await call(`admin/learning-overview?from=${day}&to=${day}`, 'a')).status, 200);
  assert.equal((await call(`parent/children/${student}/daily-learning?from=${day}&to=${day}`, 'd')).status, 404);
  await db.query('DELETE FROM GrowingFamilyLinks WHERE ParentId=?', [parent]);
  const response = await call(`parent/learning-overview?from=${day}&to=${day}`, 'b');
  assert.equal(response.status, 200); assert.equal((await response.json() as { total: number }).total, 0);
});

test('distinct question components cannot collide and invalid followups preserve a passed correction', async () => {
  const id=crypto.randomUUID();
  await store.register({id,username:'identity_case',displayName:'identity_case',role:'Student',roleConfirmed:1,passwordHash:'local-only'});
  await uploadLearningEvents(db,id,{events:[
    attempt({contentId:'q/part',questionRevision:'v1'}),
    attempt({contentId:'q',questionRevision:'part/v1',verdict:'correct'}),
    attempt({contentId:'q/part',questionRevision:'v1',verdict:'correct',occurredAt:day+'T02:00:00Z'}),
    attempt({contentId:'q/part',questionRevision:'v1',verdict:'review',occurredAt:day+'T03:00:00Z'}),
    attempt({contentId:'q/part',questionRevision:'v1',verdict:'incorrect',assisted:true,occurredAt:day+'T04:00:00Z'})
  ]});
  const detail=await dailyLearning(db,id,[],dailyLearningRange(day,day,'english'));
  assert.equal(detail.rows[0].firstGraded,2);
  assert.equal(detail.rows[0].firstCorrect,1);
  assert.equal(detail.rows[0].correctedQuestions,1);
  const overview=await learningOverview(db,{id:admin,role:'Admin'},new URLSearchParams({from:day,to:day,q:'identity_case'}));
  assert.equal(overview.summary.firstGraded,2);
  assert.equal(overview.summary.correctedQuestions,1);
});

test('overview retains legacy time and sums daily subject content fallback across pagination',async()=>{
  for(let i=0;i<2;i++){
    const id=crypto.randomUUID();
    await store.register({id,username:'legacy_case_'+i,displayName:'legacy_case_'+i,role:'Student',roleConfirmed:1,passwordHash:'local-only'});
    await seedDailyLearning(db,id,day);
    await uploadLearningEvents(db,id,{events:[activity(day+'T02:00:00Z',day+'T02:01:00Z')]});
    const detail=await dailyLearning(db,id,await store.state(id),dailyLearningRange(day,day,'all'));
    assert.equal(detail.rows.reduce((sum,row)=>sum+(row.courseMinutes??0),0),50);
    assert.equal(detail.rows.reduce((sum,row)=>sum+row.itemCount,0),7);
  }
  const overview=await learningOverview(db,{id:admin,role:'Admin'},new URLSearchParams({from:day,to:day,q:'legacy_case_',pageSize:'1'}));
  assert.equal(overview.total,2);assert.equal(overview.rows.length,1);
  assert.equal(overview.summary.students,2);assert.equal(overview.summary.minutes,100);
  assert.equal(overview.rows[0].minutes,50);assert.equal(overview.rows[0].itemCount,7);
});

test('a family overview does not scan unrelated students activity or attempt history',async()=>{
  const family=crypto.randomUUID(),other=crypto.randomUUID();
  await store.register({id:family,username:'perf_parent',displayName:'perf_parent',role:'Parent',roleConfirmed:1,passwordHash:'local-only'});
  await store.register({id:other,username:'perf_other',displayName:'perf_other',role:'Student',roleConfirmed:1,passwordHash:'local-only'});
  await db.query('INSERT INTO GrowingFamilyLinks(ParentId,StudentId,CreatedAt) VALUES (?,?,?)',[family,student,new Date().toISOString()]);
  let captured:Statement[]=[];
  const traced:Database={...db,batch:async statements=>{captured=statements;return db.batch(statements);}};
  await learningOverview(traced,{id:family,role:'Parent'},new URLSearchParams({from:day,to:day}));
  const statement=captured[0],binding=await mf.getD1Database('DB');
  const measure=()=>binding.prepare(statement.sql).bind(...statement.params!).all();
  const before=await measure();
  for(let batch=0;batch<3;batch++)await uploadLearningEvents(db,other,{events:Array.from({length:100},(_,i)=>attempt({contentId:'unrelated-'+(batch*100+i)}))});
  for(let batch=0;batch<3;batch++)await uploadLearningEvents(db,other,{events:Array.from({length:100},()=>activity(day+'T02:00:00Z',day+'T02:01:00Z'))});
  const after=await measure();
  assert.deepEqual(after.results,before.results);
  assert.ok(after.meta.rows_read<=before.meta.rows_read+50,`unrelated rows scanned: ${before.meta.rows_read} -> ${after.meta.rows_read}`);
});
