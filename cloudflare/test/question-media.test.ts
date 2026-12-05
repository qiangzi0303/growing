import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { connect, Store, type Database } from '../src/database';
import { hash } from '../src/auth';
import { createHandler, type Env } from '../src/index';
import { mediaIdentity } from '../../shared/question-media.mjs';
import { QuestionMedia } from '../src/question-media';

const mf = new Miniflare(convertV4MiniflareOptions({ modules: true, script: 'export default {fetch(){return new Response("ok")}}', compatibilityDate: '2026-10-22', d1Databases: ['DB'], r2Buckets: ['MEDIA'] }));
let db: Database, env: Env;
const handler = createHandler(() => db);
const ids = { admin: '10000000-0000-4000-8000-000000000001', student: '10000000-0000-4000-8000-000000000002', parent: '10000000-0000-4000-8000-000000000003', other: '10000000-0000-4000-8000-000000000004' };
const tokens = { admin: 'a'.repeat(64), student: 'b'.repeat(64), parent: 'c'.repeat(64), other: 'd'.repeat(64) };
type Who = keyof typeof tokens | 'none';
const html = new TextEncoder().encode('<!doctype html><html><body><script>document.body.dataset.ready="yes"</script>答案</body></html>');
const sha = (value: Uint8Array) => createHash('sha256').update(value).digest('hex');
let serial = 0;
async function call(path: string, method = 'GET', data?: unknown, who: Who = 'admin', extra: Record<string, string> = {}) {
  const binary = data instanceof Uint8Array;
  return handler(new Request('https://example.test' + path, { method, headers: {
    'X-Growing-Client': '1', ...(who === 'none' ? {} : { Authorization: 'Bearer ' + tokens[who] }),
    'Content-Type': binary ? 'application/octet-stream' : 'application/json', ...extra
  }, body: data === undefined ? undefined : binary ? data : JSON.stringify(data) }), env, { waitUntil() {} });
}
const parsed = async (response: Response) => await response.json() as any;
const makeIdentity = async (overrides: Record<string, any> = {}) => ({ ...await mediaIdentity({ id: 'q-' + (++serial), prompt: '已知两点求距离', answer: '5', explanation: '使用勾股定理', topic: 'coordinates', bankRevision: 'media-test-v1' }, { unitId: 'math-8a-04' }), ...overrides });
async function register(identity: any, bytes = html, mode = 'interactive-2d', mime = 'text/html') {
  const response = await call('/api/admin/question-media', 'POST', { identity, mode, title: '答案为5，不能在锁定发现接口泄露', reason: '观察变化', mime, sha256: sha(bytes), sizeBytes: bytes.length });
  assert.equal(response.status, 200, JSON.stringify(await response.clone().json()));
  return parsed(response);
}
async function uploadPublish(row: any, bytes = html) {
  assert.equal((await call('/api/admin/question-media/' + row.id + '/file', 'PUT', bytes)).status, 200);
  assert.equal((await call('/api/admin/question-media/' + row.id + '/publish', 'POST')).status, 200);
}
async function state(identity: any, verdicts: string[], scope = 'bank:test') {
  const value = { version: 1, topics: {}, sourcePractice: { [identity.unitId]: { revision: identity.bankRevision, scopes: { [scope]: { ids: [identity.slotId] } }, review: { questions: { [identity.slotId]: { wrongCount: verdicts.filter(v => v === 'incorrect').length, attempts: verdicts.map((verdict, index) => ({ id: 'attempt-' + index, verdict })) } } } } } };
  await db.query('INSERT INTO "GrowingDocuments" ("StudentId","Key","Value","Revision","UpdatedAt") VALUES (?1,\'growing-math-lessons-v1\',?2,1,\'2026-12-04\') ON CONFLICT("StudentId","Key") DO UPDATE SET "Value"=excluded."Value"', [ids.student, JSON.stringify(value)]);
}
function fileUrl(row: any, context = 'bank', studentId = ids.student) {
  return '/api/question-bank/media/' + row.id + '/file?studentId=' + studentId + '&context=' + context + '&contentHash=' + row.identity.contentHash;
}
before(async () => {
  db = connect(await mf.getD1Database('DB'));
  env = { RESOURCE_FILES: await mf.getR2Bucket('MEDIA') } as unknown as Env;
  for (const file of (await readdir(new URL('../migrations/', import.meta.url))).filter(f => f.endsWith('.sql')).sort()) {
    const sql = await readFile(new URL('../migrations/' + file, import.meta.url), 'utf8');
    for (const statement of sql.replace(/^\s*--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean)) await db.query(statement);
  }
  const store = new Store(db);
  for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
    const role = name === 'parent' ? 'Parent' : 'Student';
    await store.register({ id: ids[name], username: name, displayName: name, role, roleConfirmed: 1, passwordHash: 'test' });
    await store.createSession(await hash(tokens[name]), ids[name], new Date(Date.now() + 86400000).toISOString(), 'test', role);
  }
  await db.query('INSERT INTO "GrowingAdministrators"("UserId") VALUES (?1)', [ids.admin]);
});
after(async () => { await mf.dispose(); });

test('media management requires login/admin; student discovery requires its own authorized account', async () => {
  assert.equal((await call('/api/admin/question-media', 'GET', undefined, 'none')).status, 401);
  assert.equal((await call('/api/admin/question-media', 'GET', undefined, 'student')).status, 403);
  assert.equal((await call('/api/question-bank/media/lookup', 'POST', { studentId: ids.other, questions: [] }, 'student')).status, 404);
  assert.equal((await call('/api/question-bank/media/lookup', 'POST', { studentId: ids.student, questions: [] }, 'parent')).status, 404);
});

test('upload is hash checked and idempotent; only ready metadata is visible without revealing the answer', async () => {
  const identity = await makeIdentity(), row = await register(identity);
  assert.equal((await register(identity)).id, row.id);
  assert.equal((await call('/api/admin/question-media/' + row.id + '/publish', 'POST')).status, 409);
  const lookup = () => call('/api/question-bank/media/lookup', 'POST', { studentId: ids.student, questions: [identity] }, 'student');
  assert.deepEqual((await parsed(await lookup())).items[0].resources, []);
  assert.equal((await call('/api/admin/question-media/' + row.id + '/file', 'PUT', new Uint8Array(html.length))).status, 400);
  await uploadPublish(row); await uploadPublish(row);
  const found = await parsed(await lookup());
  assert.deepEqual(found.items[0].resources, [{ id: row.id, mode: 'interactive-2d', mime: 'text/html', title: '动手探索' }]);
  assert.ok(!JSON.stringify(found).includes('答案为5'));
  assert.equal((await call(fileUrl(row), 'GET', undefined, 'student')).status, 403);
});

test('bank requires two errors followed by another valid attempt; duplicates and forged unlocked do not open files', async () => {
  const row = await register(await makeIdentity()); await uploadPublish(row);
  await state(row.identity, ['incorrect', 'incorrect']);
  assert.equal((await call(fileUrl(row) + '&unlocked=true', 'GET', undefined, 'student')).status, 403);
  await state(row.identity, ['incorrect', 'correct', 'incorrect']);
  assert.equal((await call(fileUrl(row), 'GET', undefined, 'student')).status, 403);
  await state(row.identity, ['incorrect', 'incorrect', 'pending']);
  assert.equal((await call(fileUrl(row), 'GET', undefined, 'student')).status, 403);
  await state(row.identity, ['incorrect', 'incorrect', 'correct']);
  const response = await call(fileUrl(row), 'GET', undefined, 'student');
  assert.equal(response.status, 200); assert.match(response.headers.get('Content-Security-Policy') || '', /sandbox allow-scripts/);
  assert.match(response.headers.get('Content-Security-Policy') || '', /connect-src 'none'/);
  assert.match(response.headers.get('Cache-Control') || '', /no-store/);
  const content = await response.text();
  assert.match(content, /<meta http-equiv="Content-Security-Policy"/);
  assert.match(content, /script-src 'unsafe-inline' 'unsafe-eval' data: blob:/);
  assert.ok(content.includes(new TextDecoder().decode(html).replace('<!doctype html>', '')));
  assert.equal((await call(fileUrl(row) + '&scope=bank:invented', 'GET', undefined, 'student')).status, 403);
  assert.equal((await call(fileUrl(row).replace(row.identity.contentHash, 'f'.repeat(64)), 'GET', undefined, 'student')).status, 409);
});

test('source applications accept two errors only in a persisted application scope', async () => {
  const row = await register(await makeIdentity()); await uploadPublish(row);
  await state(row.identity, ['incorrect', 'incorrect']);
  assert.equal((await call(fileUrl(row, 'application'), 'GET', undefined, 'student')).status, 403);
  await state(row.identity, ['incorrect', 'incorrect'], 'application:coordinates');
  assert.equal((await call(fileUrl(row, 'application'), 'GET', undefined, 'student')).status, 200);
  assert.equal((await call(fileUrl(row, 'bank'), 'GET', undefined, 'student')).status, 403);
});

test('ordinary applications use the exact slot/source identity without changing learning records', async () => {
  const row = await register(await makeIdentity({ bankRevision: '', slotId: 'coordinates-application-1', sourceKey: '' })); await uploadPublish(row);
  const make = (count: number) => JSON.stringify({ version: 1, topics: { coordinates: { practiceMistakes: { [JSON.stringify([row.identity.slotId, ''])]: { count } } } } });
  for (const count of [1, 2]) {
    await db.query('UPDATE "GrowingDocuments" SET "Value"=?2 WHERE "StudentId"=?1 AND "Key"=\'growing-math-lessons-v1\'', [ids.student, make(count)]);
    assert.equal((await call(fileUrl(row, 'application'), 'GET', undefined, 'student')).status, count === 2 ? 200 : 403);
    const [saved] = await db.query<any>('SELECT "Value" AS value FROM "GrowingDocuments" WHERE "StudentId"=?1 AND "Key"=\'growing-math-lessons-v1\'', [ids.student]);
    assert.equal(saved.value, make(count));
  }
});

test('linked parents lose metadata and file access immediately after unlinking', async () => {
  const row = await register(await makeIdentity()); await uploadPublish(row); await state(row.identity, ['incorrect', 'incorrect', 'correct']);
  await db.query('INSERT INTO "GrowingFamilyLinks" ("ParentId","StudentId","CreatedAt") VALUES (?1,?2,\'2026-12-04\')', [ids.parent, ids.student]);
  assert.equal((await call(fileUrl(row), 'GET', undefined, 'parent')).status, 200);
  await db.query('DELETE FROM "GrowingFamilyLinks" WHERE "ParentId"=?1 AND "StudentId"=?2', [ids.parent, ids.student]);
  assert.equal((await call(fileUrl(row), 'GET', undefined, 'parent')).status, 404);
  assert.equal((await call('/api/question-bank/media/lookup', 'POST', { studentId: ids.student, questions: [row.identity] }, 'parent')).status, 404);
});

test('a newly published content version hides and rejects old links and late old publish callbacks', async () => {
  const identity = await makeIdentity(), old = await register(identity); await uploadPublish(old);
  const oldVideo = await register(identity, html, 'video'); await uploadPublish(oldVideo);
  const both = await parsed(await call('/api/question-bank/media/lookup', 'POST', { studentId: ids.student, questions: [identity] }, 'student'));
  assert.equal(both.items[0].resources.length, 2);
  const nextIdentity = { ...identity, contentHash: 'e'.repeat(64) }, next = await register(nextIdentity); await uploadPublish(next);
  const found = await parsed(await call('/api/question-bank/media/lookup', 'POST', { studentId: ids.student, questions: [identity, nextIdentity] }, 'student'));
  assert.equal(found.items[0].resources.length, 0); assert.equal(found.items[1].resources.length, 1);
  assert.equal((await call(fileUrl(old), 'GET', undefined, 'student')).status, 404);
  assert.equal((await call(fileUrl(oldVideo), 'GET', undefined, 'student')).status, 404);
  assert.equal((await call('/api/admin/question-media/' + oldVideo.id + '/publish', 'POST')).status, 409);
  assert.equal((await call('/api/admin/question-media/' + old.id + '/publish', 'POST')).status, 409);
  assert.equal((await call('/api/admin/question-media/' + next.id + '/disable', 'POST')).status, 200);
  assert.equal((await call('/api/admin/question-media/' + old.id + '/publish', 'POST')).status, 409);
  assert.equal((await call(fileUrl(next), 'GET', undefined, 'student')).status, 404);
});

test('MP4 supports bounded and suffix ranges and rejects invalid ranges', async () => {
  const bytes = new Uint8Array(40); bytes.set(new TextEncoder().encode('ftyp'), 4);
  const row = await register(await makeIdentity(), bytes, 'video', 'video/mp4'); await uploadPublish(row, bytes); await state(row.identity, ['incorrect', 'incorrect', 'correct']);
  const response = await call(fileUrl(row), 'GET', undefined, 'student', { Range: 'bytes=4-7' });
  assert.equal(response.status, 206); assert.equal(response.headers.get('Content-Range'), 'bytes 4-7/40'); assert.equal(await response.text(), 'ftyp');
  const suffix = await call(fileUrl(row), 'GET', undefined, 'student', { Range: 'bytes=-3' });
  assert.equal(suffix.status, 206); assert.equal((await suffix.arrayBuffer()).byteLength, 3);
  for (const range of ['bytes=40-', 'bytes=-0', 'bytes=8-2', 'bytes=1-2,4-8']) assert.equal((await call(fileUrl(row), 'GET', undefined, 'student', { Range: range })).status, 416);
});

test('private photo resources stay within their owner and become stale after source revision changes', async () => {
  const paper = '20000000-0000-4000-8000-000000000001', question = '20000000-0000-4000-8000-000000000002';
  await db.query('INSERT INTO "GrowingQuestionPapers" ("Id","StudentId","RequestId","Fingerprint","Title","Warnings","CreatedAt","Subject","Mode") VALUES (?1,?2,\'media-paper\',\'media-paper\',\'测试\',\'[]\',\'2026-12-04\',\'math\',\'paper\')', [paper, ids.student]);
  await db.query('INSERT INTO "GrowingPhotoQuestions" ("Id","PaperId","Number","Text","Answer","UnitId","Reason","Uncertain","Pages","Revision","Reviewed","FigureVersion") VALUES (?1,?2,\'1\',\'题干\',\'5\',\'math-8a-04\',\'\',\'[]\',\'[1]\',1,1,1)', [question, paper]);
  const identity = await makeIdentity({ questionId: question, studentId: ids.student, revision: 1, figureVersion: 1 }), row = await register(identity); await uploadPublish(row); await state(row.identity, ['incorrect', 'incorrect', 'correct']);
  assert.equal((await call(fileUrl(row), 'GET', undefined, 'student')).status, 200);
  assert.equal((await call(fileUrl(row, 'bank', ids.other), 'GET', undefined, 'other')).status, 404);
  await db.query('UPDATE "GrowingPhotoQuestions" SET "FigureVersion"=2 WHERE "Id"=?1', [question]);
  assert.equal((await call(fileUrl(row), 'GET', undefined, 'student')).status, 409);
  const found = await parsed(await call('/api/question-bank/media/lookup', 'POST', { studentId: ids.student, questions: [identity] }, 'student'));
  assert.equal(found.items[0].resources.length, 0);
});

test('100-question lookup batches public and private metadata within D1 limits', async () => {
  const paper = '40000000-0000-4000-8000-000000000001';
  await db.query('INSERT INTO "GrowingQuestionPapers" ("Id","StudentId","RequestId","Fingerprint","Title","Warnings","CreatedAt","Subject","Mode") VALUES (?1,?2,\'media-batch\',\'media-batch\',\'测试\',\'[]\',\'2026-12-04\',\'math\',\'paper\')', [paper, ids.student]);
  for (const privateQuestions of [false, true]) {
    const identities = await Promise.all(Array.from({ length: 100 }, (_, index) => makeIdentity(privateQuestions ? {
      questionId: '30000000-0000-4000-8000-' + String(index).padStart(12, '0'), studentId: ids.student, revision: 1, figureVersion: 1
    } : {})));
    const statements = identities.flatMap((i, index) => [
      ...(privateQuestions ? [{ sql: 'INSERT INTO "GrowingPhotoQuestions" ("Id","PaperId","Number","Text","Answer","UnitId","Reason","Uncertain","Pages","Revision","Reviewed","FigureVersion") VALUES (?1,?2,\'1\',\'题干\',\'5\',\'math-8a-04\',\'\',\'[]\',\'[1]\',1,1,1)', params: [i.questionId, paper] }] : []),
      { sql: 'INSERT INTO "GrowingQuestionMedia" ("Id","QuestionId","UnitId","StudentId","ContentHash","Identity","Mode","Title","Reason","Mime","Sha256","SizeBytes","Status","CreatedAt","UpdatedAt") VALUES (?1,?2,?3,?4,?5,?6,\'interactive-2d\',\'标题\',\'\',\'text/html\',?7,1,\'ready\',\'2026-12-04\',\'2026-12-04\')', params: [sha(new TextEncoder().encode('batch-' + privateQuestions + '-' + index)), i.questionId, i.unitId, i.studentId || '', i.contentHash, JSON.stringify(i), sha(html)] }
    ]);
    for (let start = 0; start < statements.length; start += 40) await db.batch(statements.slice(start, start + 40));
    let queries = 0, maxParameters = 0;
    const counted: Database = { ...db, query: async <T>(sql: string, params: unknown[] = []) => { queries++; maxParameters = Math.max(maxParameters, params.length); return db.query<T>(sql, params); } };
    const service = new QuestionMedia(counted, { id: ids.student, username: 'student', displayName: 'student', role: 'Student', roleConfirmed: 1, passwordHash: 'test' }, env.RESOURCE_FILES);
    const found = await service.lookup({ studentId: ids.student, questions: identities });
    assert.equal(found.items.length, 100); assert.ok(found.items.every(item => item.resources.length === 1));
    assert.equal(queries, privateQuestions ? 7 : 4); assert.ok(maxParameters <= 41);
    if (privateQuestions) {
      const stale = await service.lookup({ studentId: ids.student, questions: [{ ...identities[0], figureVersion: 2 }, identities[1]] });
      assert.equal(stale.items[0].resources.length, 0); assert.equal(stale.items[1].resources.length, 1);
    }
  }
});
