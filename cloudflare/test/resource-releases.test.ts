import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { connect, type Database } from '../src/database';
import { createHandler, type Env } from '../src/index';

const mf = new Miniflare(convertV4MiniflareOptions({ modules: true, script: 'export default {fetch(){return new Response("ok")}}', compatibilityDate: '2026-10-22', d1Databases: ['DB'], r2Buckets: ['RESOURCE_FILES'] }));
const keys = generateKeyPairSync('rsa', { modulusLength: 2048 });
const publicKey = keys.publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
const token = 'resource-test-only-publisher';
const bytes = new TextEncoder().encode('<html>offline resource</html>');
const checksum = (value: Uint8Array | string) => createHash('sha256').update(value).digest('hex');
const hash = checksum(bytes);
let db: Database, bucket: R2Bucket, env: Env;
const handler = createHandler(() => db), ctx = { waitUntil: (_promise: Promise<unknown>) => {} };
const latest = (apk = 100, shell = 1, channel = 'stable') => `/updates/resources/latest?shellContract=${shell}&apkVersionCode=${apk}&channel=${channel}`;
const request = (path: string, method = 'GET', body?: BodyInit, authorized = false, extra: Record<string, string> = {}, target = env) => handler(new Request('https://learn.test' + path, { method, body, headers: { 'X-Growing-Client': '1', ...(authorized ? { Authorization: 'Bearer ' + token } : {}), ...extra } }), target, ctx);
function manifest(version: number, overrides: Record<string, unknown> = {}) {
  return { schemaVersion: 1, resourceVersion: version, shellContract: 1, minApkVersionCode: 100, keyId: 'test-key', commit: 'a'.repeat(40), createdAt: '2026-12-02T00:00:00Z', notes: '课程更新', files: [ { path: 'web/app-design/index.html', sha256: hash, sizeBytes: bytes.length }, { path: 'web/cloud/index.html', sha256: hash, sizeBytes: bytes.length } ], ...overrides };
}
function envelope(value: unknown, channel = 'stable') {
  const raw = typeof value === 'string' ? value : JSON.stringify(value);
  return { manifest: raw, signature: sign('RSA-SHA256', Buffer.from(raw), keys.privateKey).toString('base64'), channel };
}
const publish = (value: unknown, channel = 'stable') => request('/api/resource-releases/publish', 'POST', JSON.stringify(envelope(value, channel)), true);

before(async () => {
  db = connect(await mf.getD1Database('DB') as unknown as D1Database);
  bucket = await mf.getR2Bucket('RESOURCE_FILES') as unknown as R2Bucket;
  // Before implementation the test reaches the real router and fails on its response.
  const sql = await readFile(new URL('../migrations/0028_resource_releases.sql', import.meta.url), 'utf8').catch(error => { if (error.code === 'ENOENT') return ''; throw error; });
  if (sql) await db.batch(sql.replace(/--[^\n]*/g, '').split(';').map(s => s.trim()).filter(Boolean).map(sql => ({ sql })));
  env = { RESOURCE_FILES: bucket, RESOURCE_PUBLISH_TOKEN: token, RESOURCE_PUBLIC_KEYS: JSON.stringify({ 'test-key': publicKey }), ASSETS: { fetch: async () => new Response('asset') }, AUTH_LIMITER: { limit: async () => ({ success: true }) } } as unknown as Env;
});
after(async () => { await mf.dispose(); });

test('resource endpoints are independent, unconfigured responses fail closed, and no release returns 204', async () => {
  assert.equal((await request(latest())).status, 204);
  assert.equal((await request(latest(), 'GET', undefined, false, {}, { ...env, RESOURCE_FILES: undefined } as Env)).status, 503);
  assert.equal((await request('/api/health')).status, 200);
  assert.equal((await request('/api/resource-releases/files/' + hash, 'PUT', bytes)).status, 401);
  assert.equal((await request('/api/resource-releases/files/' + hash, 'PUT', bytes, false, { Authorization: 'Bearer user-token' })).status, 401);
});

test('content-addressed uploads enforce hash and length, permit empty assets, and are idempotent', async () => {
  assert.equal((await request('/api/resource-releases/files/' + '0'.repeat(64), 'PUT', bytes, true)).status, 400);
  assert.equal((await request('/api/resource-releases/files/' + hash, 'PUT', 'x', true, { 'Content-Length': String(25 * 1024 * 1024 + 1) })).status, 413);
  assert.equal((await request('/api/resource-releases/files/' + hash, 'PUT', bytes, true)).status, 201);
  assert.equal((await request('/api/resource-releases/files/' + hash, 'PUT', bytes, true)).status, 200);
  assert.equal((await request('/api/resource-releases/files/' + checksum(''), 'PUT', '', true)).status, 201);
  const response = await request('/updates/resources/files/' + hash);
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes);
  assert.equal(response.headers.get('Cache-Control'), 'public, max-age=31536000, immutable');
  assert.equal((await request('/updates/resources/files/' + hash, 'HEAD')).headers.get('Content-Length'), String(bytes.length));
});

test('publication verifies signature and requires every object before advertising the version', async () => {
  const valid = manifest(1), signed = envelope(valid);
  signed.manifest = signed.manifest.replace('课程更新', '伪造更新');
  assert.equal((await request('/api/resource-releases/publish', 'POST', JSON.stringify(signed), true)).status, 400);
  assert.equal((await publish(manifest(1, { keyId: 'unknown' }))).status, 400);
  const missing = manifest(1); missing.files[0] = { ...missing.files[0], sha256: 'f'.repeat(64) };
  assert.equal((await publish(missing)).status, 409);
  assert.equal((await request(latest())).status, 204);
  assert.equal((await publish(valid)).status, 201);
  const result = await request(latest());
  assert.equal(result.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await result.json(), { resourceVersion: 1, manifestUrl: '/updates/resources/manifests/1.json', signatureUrl: '/updates/resources/manifests/1.sig' });
  assert.equal(await (await request('/updates/resources/manifests/1.json')).text(), JSON.stringify(valid));
  assert.deepEqual(Buffer.from(await (await request('/updates/resources/manifests/1.sig')).arrayBuffer()), Buffer.from(envelope(valid).signature, 'base64'));
});

test('manifest validation rejects traversal, frozen code, duplicate paths, native code and invalid limits', async () => {
  for (const path of ['web/../secret', 'web//file.js', 'web/a\\b.js', 'web/%2e%2e/file.js', 'web/a?x.js', 'web/a#x.js', 'bootstrap.js', 'web/cloud/cloud-agent.js', 'web/library.dex', 'web/library.so', 'web/x\u0000.js', 'web/.hidden/a.js', 'web/a/.private', 'web/astral-\u{1F600}.js']) {
    const value = manifest(2); value.files.push({ path, sha256: hash, sizeBytes: bytes.length });
    assert.equal((await publish(value)).status, 400, path);
  }
  const duplicate = manifest(2); duplicate.files.push(duplicate.files[0]);
  assert.equal((await publish(duplicate)).status, 400);
  for (const overrides of [{ files: [] }, { shellContract: 0 }, { shellContract: 2147483648 }, { resourceVersion: 1.5 }, { maxApkVersionCode: 99 }, { notes: 2 }, { files: manifest(2).files.map(f => ({ ...f, sizeBytes: 25 * 1024 * 1024 + 1 })) }]) {
    assert.equal((await publish(manifest(2, overrides))).status, 400);
  }
  const emptyEntry = manifest(2); emptyEntry.files[0] = { ...emptyEntry.files[0], sha256: checksum(''), sizeBytes: 0 };
  assert.equal((await publish(emptyEntry)).status, 400);
  assert.equal((await request('/api/resource-releases/publish', 'POST', '{}', true, { 'Content-Length': String(32 * 1024 * 1024) })).status, 413);
});

test('public key configuration and shell query obey the APK parser limits', async () => {
  assert.equal((await request(latest(100, 2147483648))).status, 400);
  for (const keys of [Object.fromEntries(Array.from({ length: 9 }, (_, i) => ['key-' + i, publicKey])),
                      { 'test-key': 'A'.repeat(2049) }]) {
    const target = { ...env, RESOURCE_PUBLIC_KEYS: JSON.stringify(keys) } as Env;
    assert.equal((await request(latest(), 'GET', undefined, false, {}, target)).status, 503);
    assert.equal((await request('/api/resource-releases/publish', 'POST', JSON.stringify(envelope(manifest(2))), true, {}, target)).status, 503);
  }
});

test('versions are immutable and retries do not downgrade the active release', async () => {
  assert.equal((await publish(manifest(1))).status, 200);
  assert.equal((await publish(manifest(1, { notes: 'changed bytes' }))).status, 409);
  assert.equal((await publish(manifest(3))).status, 201);
  assert.equal((await publish(manifest(2))).status, 409);
  assert.equal((await publish(manifest(1))).status, 200);
  assert.equal((await (await request(latest())).json() as any).resourceVersion, 3);
});

test('APK range and shell compatibility retain old clients, while preview promotion is explicit', async () => {
  assert.equal((await request(latest(99))).status, 204);
  assert.equal((await request(latest(100, 2))).status, 204);
  assert.equal((await publish(manifest(4, { minApkVersionCode: 101, maxApkVersionCode: 102 }), 'preview')).status, 201);
  assert.equal((await (await request(latest(101))).json() as any).resourceVersion, 3);
  assert.equal((await (await request(latest(101, 1, 'preview'))).json() as any).resourceVersion, 4);
  assert.equal((await publish(manifest(4, { minApkVersionCode: 101, maxApkVersionCode: 102 }), 'stable')).status, 201);
  assert.equal((await (await request(latest(101))).json() as any).resourceVersion, 4);
  assert.equal((await (await request(latest(100))).json() as any).resourceVersion, 3);
  assert.equal((await (await request(latest(103))).json() as any).resourceVersion, 3);
  assert.equal((await request(latest(100, 1, 'arbitrary'))).status, 400);
});

test('rollback is a higher signed version referencing prior objects and entire manifests preserve deletion', async () => {
  const added = manifest(5); added.files.push({ path: 'web/removed-next.js', sha256: hash, sizeBytes: bytes.length });
  assert.equal((await publish(added)).status, 201);
  assert.equal((await publish(manifest(6))).status, 201);
  assert.equal((await (await request(latest())).json() as any).resourceVersion, 6);
  const stored = await (await request('/updates/resources/manifests/6.json')).json() as any;
  assert.equal(stored.files.some((file: any) => file.path === 'web/removed-next.js'), false);
});

test('concurrent publication cannot replace the same version or move newest version backwards', async () => {
  const results = await Promise.all([publish(manifest(7)), publish(manifest(7, { notes: 'different' }))]);
  assert.deepEqual(results.map(r => r.status).sort(), [201, 409]);
  const next = await Promise.all([publish(manifest(8)), publish(manifest(9))]);
  assert.ok(next.every(r => [201, 409].includes(r.status)));
  assert.equal((await (await request(latest())).json() as any).resourceVersion, 9);
});

test('public routes reject writes and return stable 404s for absent objects', async () => {
  assert.equal((await request('/updates/resources/files/' + '0'.repeat(64))).status, 404);
  assert.equal((await request('/updates/resources/manifests/999.json')).status, 404);
  assert.equal((await request('/updates/resources/files/' + hash, 'POST', 'x')).status, 405);
  assert.equal((await request(latest(), 'GET', undefined, false, {}, { ...env, RESOURCE_PUBLIC_KEYS: '{}' } as Env)).status, 503);
});

test('a registered object missing from R2 blocks activation and reupload repairs it', async () => {
  await bucket.delete('objects/' + hash);
  assert.equal((await publish(manifest(10))).status, 409);
  assert.equal((await (await request(latest())).json() as any).resourceVersion, 9);
  assert.equal((await request('/api/resource-releases/files/' + hash, 'PUT', bytes, true)).status, 201);
  assert.equal((await publish(manifest(10))).status, 201);
});

test('object verification follows actual R2 pagination and signed JSON bytes are preserved', async () => {
  const otherBytes = new TextEncoder().encode('second resource'), otherHash = checksum(otherBytes);
  assert.equal((await request('/api/resource-releases/files/' + otherHash, 'PUT', otherBytes, true)).status, 201);
  const m = manifest(11); m.files.push({ path: 'web/second.txt', sha256: otherHash, sizeBytes: otherBytes.length });
  let pages = 0;
  const paged = new Proxy(bucket, { get(target, property) {
    if (property === 'list') return (options: R2ListOptions) => { pages++; return target.list({ ...options, limit: 1 }); };
    const value = Reflect.get(target, property); return typeof value === 'function' ? value.bind(target) : value;
  } });
  const raw = JSON.stringify(m, null, 2) + '\n';
  const response = await request('/api/resource-releases/publish', 'POST', JSON.stringify(envelope(raw)), true, {}, { ...env, RESOURCE_FILES: paged } as Env);
  assert.equal(response.status, 201);
  assert.ok(pages >= 2);
  assert.equal(await (await request('/updates/resources/manifests/11.json')).text(), raw);
  const cached = await request('/updates/resources/files/' + otherHash, 'GET', undefined, false, { 'If-None-Match': '"' + otherHash + '"' });
  assert.equal(cached.status, 304);
  assert.equal((await cached.arrayBuffer()).byteLength, 0);
});

test('malformed UTF-8 and signature encoding fail without changing the advertised version', async () => {
  assert.equal((await request('/api/resource-releases/publish', 'POST', new Uint8Array([0xff]), true)).status, 400);
  const value = envelope(manifest(12)); value.signature = '@invalid';
  assert.equal((await request('/api/resource-releases/publish', 'POST', JSON.stringify(value), true)).status, 400);
  assert.equal((await (await request(latest())).json() as any).resourceVersion, 11);
});

test('a complete 3500-object curriculum is verified with paginated storage and bounded SQL batches', async () => {
  const resources = Array.from({ length: 3500 }, (_, index) => {
    const content = Buffer.from('curriculum-object-' + index);
    return { content, path: 'web/curriculum/' + index + '.txt', sha256: checksum(content), sizeBytes: content.length };
  });
  for (let start = 0; start < resources.length; start += 40) {
    await Promise.all(resources.slice(start, start + 40).map(file => bucket.put('objects/' + file.sha256, file.content)));
    await db.batch(resources.slice(start, start + 40).map(file => ({ sql: 'INSERT INTO "GrowingResourceObjects" ("Sha256","SizeBytes") VALUES (?1,?2)', params: [file.sha256, file.sizeBytes] })));
  }
  const m = manifest(13); m.files.push(...resources.map(({ content: _content, ...file }) => file));
  let listCalls = 0;
  const paged = new Proxy(bucket, { get(target, property) {
    if (property === 'list') return (options: R2ListOptions) => { listCalls++; return target.list(options); };
    const value = Reflect.get(target, property); return typeof value === 'function' ? value.bind(target) : value;
  } });
  const response = await request('/api/resource-releases/publish', 'POST', JSON.stringify(envelope(m)), true, {}, { ...env, RESOURCE_FILES: paged } as Env);
  assert.equal(response.status, 201);
  assert.equal(listCalls, 4, 'The complete curriculum must not need thousands of R2 HEAD requests');
  assert.equal((await (await request(latest())).json() as any).resourceVersion, 13);
});

test('createdAt rejects non-protocol timestamps through publication', async t => {
  for (const createdAt of [
    '2026-12-02', '2026-12-02T00:00:00', '2026-12-02 00:00:00Z',
    '2026-12-02t00:00:00z', '2026-12-02T00:00Z', '2026-12-02T00:00:00.Z',
    '2026-12-02T00:00:00.1234567890Z', '2026-12-02T00:00:00+0800',
    '2026-12-02T00:00:00+08', '2026-12-02T00:00:00+18:01',
    '2026-12-02T00:00:00-18:01', '2026-12-02T00:00:00+19:00',
    '2026-12-02T00:00:00+08:60', '2026-12-02T24:00:00Z',
    '2026-12-02T23:60:00Z', '2016-12-31T23:59:60Z',
    '2026-02-29T00:00:00Z', '1900-02-29T00:00:00Z',
    '2026-04-31T00:00:00Z', '2026-00-01T00:00:00Z',
    '2026-13-01T00:00:00Z', '2026-01-00T00:00:00Z',
    '2026-01-32T00:00:00Z', '0000-01-01T00:00:00Z',
    '+010000-01-01T00:00:00Z', '2026-1-02T00:00:00Z',
    '2026-12-02T0:00:00Z', '2026-12-02T00:00:00Z\n',
    ' 2026-12-02T00:00:00Z', '２０２６-12-02T00:00:00Z', '', null,
  ]) {
    await t.test(JSON.stringify(createdAt), async () => {
      assert.equal((await publish(manifest(1000, { createdAt, shellContract: 2 }))).status, 400);
    });
  }
});

test('createdAt accepts explicit valid dates and preserves signed precision through publication', async t => {
  assert.ok([200, 201].includes((await request('/api/resource-releases/files/' + hash, 'PUT', bytes, true)).status));
  const dates = [
    '2026-12-02T00:00:00Z', '2026-12-02T23:59:59+08:00',
    '2026-12-02T00:00:00-05:30', '2026-12-02T00:00:00+00:00',
    '2026-12-02T00:00:00-00:00', '2026-12-02T00:00:00+18:00',
    '2026-12-02T00:00:00-18:00', '2024-02-29T00:00:00Z',
    '2000-02-29T00:00:00Z', '0001-01-01T00:00:00+18:00',
    '9999-12-31T23:59:59-18:00',
    ...Array.from({ length: 9 }, (_, i) => '2026-12-02T00:00:00.' + '123456789'.slice(0, i + 1) + 'Z'),
  ];
  for (const [index, createdAt] of dates.entries()) {
    await t.test(createdAt, async () => {
      const value = manifest(1000 + index, { createdAt, shellContract: 2 });
      assert.equal((await publish(value, 'preview')).status, 201);
      assert.equal(await (await request('/updates/resources/manifests/' + value.resourceVersion + '.json')).text(), JSON.stringify(value));
    });
  }
});

