import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { connect, Store, type Database } from '../src/database';
import { dailyLearning, dailyLearningRange } from '../src/daily-learning';
import { createHandler, type Env } from '../src/index';
import { hash } from '../src/auth';
import { seedDailyLearning } from './fixtures/daily-learning';

const mf = new Miniflare(convertV4MiniflareOptions({ modules: true, script: 'export default {fetch(){return new Response("ok")}}', compatibilityDate: '2026-10-22', d1Databases: ['DB'] }));
let db: Database, store: Store;
const day = '2026-12-06';
const student = '13000000-0000-4000-8000-000000000001', parent = '13000000-0000-4000-8000-000000000002', admin = '13000000-0000-4000-8000-000000000003', stranger = '13000000-0000-4000-8000-000000000004';
before(async () => {
  db = connect(await mf.getD1Database('DB') as unknown as D1Database); store = new Store(db);
  for (const name of (await readdir(new URL('../migrations/', import.meta.url))).filter(name => name.endsWith('.sql')).sort()) {
    await db.batch((await readFile(new URL('../migrations/' + name, import.meta.url), 'utf8')).replace(/--[^\n]*/g, '').split(';').map(sql => sql.trim()).filter(Boolean).map(sql => ({ sql })));
  }
  for (const [id, role, token] of [[student, 'Student', 'c'], [parent, 'Parent', 'b'], [admin, 'Student', 'a'], [stranger, 'Parent', 'd']] as const) {
    await store.register({ id, username: `daily_${token}`, displayName: `日报${token}`, role, roleConfirmed: 1, passwordHash: 'local-only' });
    await store.createSession(await hash(token.repeat(64)), id, new Date(Date.now() + 86400000).toISOString(), 'local-only', role);
  }
  await db.query('INSERT INTO GrowingAdministrators(UserId) VALUES (?1)', [admin]);
  await db.query('INSERT INTO GrowingFamilyLinks(ParentId,StudentId,CreatedAt) VALUES (?1,?2,?3)', [parent, student, new Date().toISOString()]);
  await seedDailyLearning(db, student, day);
});
after(async () => { await mf.dispose(); });

test('Beijing date range defaults, leap days, future dates, filters and seven-day bounds', () => {
  const now = new Date('2026-12-06T16:01:00Z');
  assert.deepEqual(dailyLearningRange(null, null, null, now).days, ['2026-12-07']);
  for (const args of [['2026-02-30', day, 'all'], ['2026-12-08', '2026-12-08', 'all'], ['2026-12-07', day, 'all'], ['2026-11-28', day, 'all'], [day, day, 'bad']]) assert.throws(() => dailyLearningRange(...args as [string, string, string], now));
});
test('shows independent course and timer evidence without double-counting; absent time remains null', async () => {
  const result = await dailyLearning(db, student, await store.state(student), dailyLearningRange(day, day, 'all'));
  assert.equal(result.rows.length, 3);
  const math = result.rows.find(row => row.subject === 'math')!;
  assert.equal(math.courseMinutes, 30); assert.equal(math.rounds.length, 2); assert.equal(math.completed, 1); assert.equal(math.itemCount, 4);
  assert.equal(result.rows.find(row => row.subject === 'physics')!.courseMinutes, null);
  assert.equal(result.rows.find(row => row.subject === 'physics')!.completed, 1);
  assert.equal(result.rows.find(row => row.subject === 'english')!.courseMinutes, 20);
});
test('first valid grade is ranked before date filters; correction, pending and old revisions do not inflate accuracy', async () => {
  const result = await dailyLearning(db, student, await store.state(student), dailyLearningRange(day, day, 'math'));
  const row = result.rows[0];
  assert.equal(row.firstGraded, 2); assert.equal(row.firstCorrect, 1); assert.equal(row.wrongQuestions, 1);
  assert.equal(row.questions.length, 5); assert.equal(row.questions.filter(q => q.verdict === 'review')[0].first, false);
  const week = await dailyLearning(db, student, await store.state(student), dailyLearningRange('2026-12-05', day, 'math'));
  assert.equal(week.rows.reduce((n, row) => n + row.firstGraded, 0), 3);
  assert.equal(week.rows.reduce((n, row) => n + row.firstCorrect, 0), 1);
  assert.ok(result.coverage.includes('拍照题'));
});
test('admin and bound parent see the same evidence; unrelated parent, student and revoked links cannot read it', async () => {
  const handler = createHandler(() => db), env = { ASSETS: { fetch: async () => new Response('asset') } } as unknown as Env;
  const call = (prefix: string, token: string) => handler(new Request(`https://learn.test/api/${prefix}/${student}/daily-learning?from=${day}&to=${day}&subject=all`, { headers: { Cookie: `growing.session=${token.repeat(64)}` } }), env, { waitUntil() {} });
  const a = await call('admin/students', 'a'), p = await call('parent/children', 'b');
  assert.equal(a.status, 200); assert.equal(p.status, 200); assert.deepEqual(await a.json(), await p.json());
  assert.equal((await call('parent/children', 'd')).status, 404);
  assert.equal((await call('admin/students', 'b')).status, 403);
  assert.equal((await call('parent/children', 'c')).status, 403);
  await db.query('DELETE FROM GrowingFamilyLinks WHERE ParentId=?1 AND StudentId=?2', [parent, student]);
  assert.equal((await call('parent/children', 'b')).status, 404);
});
