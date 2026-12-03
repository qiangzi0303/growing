import { createHash, createPublicKey, verify, timingSafeEqual } from 'node:crypto';
import { HttpError, type Database } from './database';

export interface ResourceReleaseEnv {
  RESOURCE_FILES?: R2Bucket;
  RESOURCE_PUBLISH_TOKEN?: string;
  RESOURCE_PUBLIC_KEYS?: string;
}
interface ResourceFile { path: string; sha256: string; sizeBytes: number }
interface ResourceManifest {
  schemaVersion: 1; resourceVersion: number; shellContract: number;
  minApkVersionCode: number; maxApkVersionCode?: number;
  keyId: string; commit: string; createdAt: string; notes: string; files: ResourceFile[];
}
interface ReleaseRow {
  ResourceVersion: number; ShellContract: number; MinApkVersionCode: number;
  MaxApkVersionCode: number | null; ManifestSha256: string; SignatureSha256: string; KeyId: string;
}
const maxFile = 25 * 1024 * 1024, maxManifest = 4 * 1024 * 1024;
const shaPattern = /^[a-f0-9]{64}$/;
const frozen = new Set(['sync-core.js', 'pomodoro-sync.js', 'trial-question-manifest.js', 'trial-question-reset.js', 'trial-question-client.js', 'cloud-agent.js'].map(name => 'web/cloud/' + name));
const sha = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex');
const objectKey = (hash: string) => 'objects/' + hash;
const positive = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) > 0;
function fail(status: number, message: string): never { throw new HttpError(status, message); }

async function boundedBody(request: Request, limit: number) {
  if (Number(request.headers.get('Content-Length')) > limit) fail(413, '资源发布请求超过大小限制。');
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader(), chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > limit) { await reader.cancel(); fail(413, '资源发布请求超过大小限制。'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const data = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { data.set(chunk, offset); offset += chunk.byteLength; }
  return data;
}

function parseJson(raw: string): any {
  try { return JSON.parse(raw); } catch { return fail(400, '资源清单 JSON 无效。'); }
}

function configuredKeys(value?: string): Record<string, string> {
  let keys: unknown;
  try { keys = JSON.parse(value || 'null'); } catch { fail(503, '资源签名公钥尚未正确配置。'); }
  if (!keys || typeof keys !== 'object' || Array.isArray(keys) || !Object.keys(keys).length || Object.keys(keys).length > 8 ||
      Object.entries(keys).some(([key, value]) => !/^[A-Za-z0-9._-]{1,80}$/.test(key) || typeof value !== 'string' || value.length > 2048)) fail(503, '资源签名公钥尚未正确配置。');
  return keys as Record<string, string>;
}

async function authorized(request: Request, token?: string) {
  if (!token) fail(503, '资源发布凭据尚未配置。');
  const provided = request.headers.get('Authorization') || '';
  if (provided.length > 512 || !provided.startsWith('Bearer ') ||
      !timingSafeEqual(createHash('sha256').update(provided.slice(7)).digest(), createHash('sha256').update(token!).digest())) fail(401, '资源发布凭据无效。');
}

function validCreatedAt(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const match = /^([0-9]{4})-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])T(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](?:\.[0-9]{1,9})?(?:Z|[+-](?:(?:0[0-9]|1[0-7]):[0-5][0-9]|18:00))$/.exec(value);
  if (!match || match[0] !== value) return false;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return year > 0 && day <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}

export function validateResourceManifest(raw: string): ResourceManifest {
  if (Buffer.byteLength(raw, 'utf8') > maxManifest) fail(413, '资源清单超过大小限制。');
  const m = parseJson(raw);
  if (!m || typeof m !== 'object' || Array.isArray(m) || m.schemaVersion !== 1 || !positive(m.resourceVersion) ||
      !positive(m.shellContract) || m.shellContract > 2147483647 || !positive(m.minApkVersionCode) || m.minApkVersionCode > 2147483647 ||
      (m.maxApkVersionCode !== undefined && (!positive(m.maxApkVersionCode) || m.maxApkVersionCode < m.minApkVersionCode || m.maxApkVersionCode > 2147483647)) ||
      typeof m.keyId !== 'string' || !/^[A-Za-z0-9._-]{1,80}$/.test(m.keyId) ||
      typeof m.commit !== 'string' || !/^[a-f0-9]{40,64}$/.test(m.commit) ||
      !validCreatedAt(m.createdAt) ||
      typeof m.notes !== 'string' || m.notes.length > 4000 || !Array.isArray(m.files) || !m.files.length || m.files.length > 10000) fail(400, '资源清单字段无效。');
  const paths = new Set<string>(), hashes = new Map<string, number>(); let total = 0;
  for (const file of m.files) {
    if (!file || typeof file !== 'object' || typeof file.path !== 'string' || file.path.length > 1024 ||
        !file.path.startsWith('web/') || /[\\%?#:\x00-\x1f\x7f-\x9f\uD800-\uDFFF]/.test(file.path) ||
        file.path.split('/').some((part: string) => !part || part.startsWith('.')) || frozen.has(file.path) ||
        /\.(?:dex|so|class|jar|apk|exe|dll)$/i.test(file.path) || paths.has(file.path) ||
        typeof file.sha256 !== 'string' || !shaPattern.test(file.sha256) || !Number.isSafeInteger(file.sizeBytes) ||
        file.sizeBytes < 0 || file.sizeBytes > maxFile) fail(400, '资源路径、哈希或大小无效。');
    if (hashes.has(file.sha256) && hashes.get(file.sha256) !== file.sizeBytes) fail(400, '相同资源哈希的大小不一致。');
    paths.add(file.path); hashes.set(file.sha256, file.sizeBytes); total += file.sizeBytes;
    if (total > 512 * 1024 * 1024) fail(400, '资源集合超过大小限制。');
  }
  for (const entry of ['web/app-design/index.html', 'web/cloud/index.html']) {
    if (!m.files.some((file: ResourceFile) => file.path === entry && file.sizeBytes > 0)) fail(400, '资源清单缺少有效入口。');
  }
  return m;
}

function verifiedSignature(raw: string, signature: unknown, keyId: string, keys: Record<string, string>) {
  if (typeof signature !== 'string' || !signature.length || signature.length > 1368 || !/^[A-Za-z0-9+/]+={0,2}$/.test(signature)) fail(400, '资源签名无效。');
  const bytes = Buffer.from(signature, 'base64');
  if (!bytes.length || bytes.length > 1024 || bytes.toString('base64') !== signature || !Object.hasOwn(keys, keyId)) fail(400, '资源签名或公钥标识无效。');
  try {
    const key = createPublicKey({ key: Buffer.from(keys[keyId], 'base64'), type: 'spki', format: 'der' });
    if (key.asymmetricKeyType !== 'rsa' || (key.asymmetricKeyDetails?.modulusLength || 0) < 2048 || !verify('RSA-SHA256', Buffer.from(raw), key, bytes)) fail(400, '资源签名校验失败。');
  } catch (error) { if (error instanceof HttpError) throw error; fail(400, '资源签名校验失败。'); }
  return bytes;
}

async function verifyObjects(files: ResourceFile[], db: Database, bucket: R2Bucket) {
  const wanted = new Map(files.map(file => [file.sha256, file.sizeBytes])), hashes = [...wanted.keys()];
  // D1's bound-parameter limit is below the complete curriculum file count.
  for (let start = 0; start < hashes.length; start += 90) {
    const chunk = hashes.slice(start, start + 90);
    const rows = await db.query<{ Sha256: string; SizeBytes: number }>('SELECT "Sha256","SizeBytes" FROM "GrowingResourceObjects" WHERE "Sha256" IN (' + chunk.map(() => '?').join(',') + ')', chunk);
    if (rows.length !== chunk.length || rows.some(row => wanted.get(row.Sha256) !== row.SizeBytes)) fail(409, '资源尚未全部上传并校验。');
  }
  // Listing checks actual R2 existence without a subrequest for every file.
  // Keep objects immutable; external bucket deletion is never a supported cleanup operation.
  let cursor: string | undefined;
  for (let page = 0; page < 128; page++) {
    const listed = await bucket.list({ prefix: 'objects/', limit: 1000, ...(cursor ? { cursor } : {}) });
    for (const object of listed.objects) {
      const hash = object.key.slice('objects/'.length);
      if (wanted.has(hash)) {
        if (wanted.get(hash) !== object.size) fail(409, '已上传资源大小不匹配。');
        wanted.delete(hash);
      }
    }
    if (!wanted.size) return;
    if (!listed.truncated) fail(409, '对象存储中缺少发布资源。');
    cursor = listed.cursor;
  }
  fail(503, '资源存储目录过大，需要维护后再发布。');
}

export async function resourceRelease(request: Request, path: string, db: Database, env: ResourceReleaseEnv): Promise<Response> {
  const publishing = path.startsWith('/api/resource-releases/');
  if (publishing) await authorized(request, env.RESOURCE_PUBLISH_TOKEN);
  if (!env.RESOURCE_FILES) fail(503, '资源对象存储尚未配置。');
  const bucket = env.RESOURCE_FILES!, keys = configuredKeys(env.RESOURCE_PUBLIC_KEYS);
  const upload = /^\/api\/resource-releases\/files\/([a-f0-9]{64})$/.exec(path);
  if (upload && request.method === 'PUT') {
    const bytes = await boundedBody(request, maxFile), hash = sha(bytes);
    if (hash !== upload[1]) fail(400, '资源校验和不匹配。');
    const existing = await bucket.head(objectKey(hash));
    if (existing && existing.size !== bytes.length) fail(409, '已有资源对象不一致。');
    if (!existing) await bucket.put(objectKey(hash), bytes, { httpMetadata: { contentType: 'application/octet-stream' }, customMetadata: { sha256: hash } });
    await db.query('INSERT INTO "GrowingResourceObjects" ("Sha256","SizeBytes") VALUES (?1,?2) ON CONFLICT DO NOTHING', [hash, bytes.length]);
    return Response.json({ sha256: hash, sizeBytes: bytes.length }, { status: existing ? 200 : 201 });
  }
  if (path === '/api/resource-releases/publish' && request.method === 'POST') {
    // JSON escaping can make the envelope larger than its decoded manifest.
    const envelope = await boundedBody(request, maxManifest * 6 + 4096);
    let text: string;
    try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(envelope); }
    catch { return fail(400, '资源发布参数必须使用 UTF-8。'); }
    const input = parseJson(text);
    if (!input || typeof input.manifest !== 'string' || !['stable', 'preview'].includes(input.channel)) fail(400, '资源发布参数无效。');
    const manifest = validateResourceManifest(input.manifest), signature = verifiedSignature(input.manifest, input.signature, manifest.keyId, keys);
    await verifyObjects(manifest.files, db, bucket);
    const manifestHash = sha(input.manifest), signatureHash = sha(signature);
    await bucket.put('manifests/' + manifestHash, input.manifest, { httpMetadata: { contentType: 'application/json; charset=utf-8' } });
    await bucket.put('signatures/' + signatureHash, signature, { httpMetadata: { contentType: 'application/octet-stream' } });
    await db.query('INSERT INTO "GrowingResourceReleases" ("ResourceVersion","ShellContract","MinApkVersionCode","MaxApkVersionCode","ManifestSha256","SignatureSha256","KeyId") VALUES (?1,?2,?3,?4,?5,?6,?7) ON CONFLICT DO NOTHING', [manifest.resourceVersion, manifest.shellContract, manifest.minApkVersionCode, manifest.maxApkVersionCode ?? null, manifestHash, signatureHash, manifest.keyId]);
    const [saved] = await db.query<ReleaseRow>('SELECT * FROM "GrowingResourceReleases" WHERE "ResourceVersion"=?1', [manifest.resourceVersion]);
    if (!saved || saved.ManifestSha256 !== manifestHash || saved.SignatureSha256 !== signatureHash) fail(409, '资源版本号已存在且内容不同。');
    const inserted = await db.query('INSERT INTO "GrowingResourceChannels" ("ResourceVersion","Channel") SELECT ?1,?2 WHERE NOT EXISTS (SELECT 1 FROM "GrowingResourceChannels" c JOIN "GrowingResourceReleases" r ON r."ResourceVersion"=c."ResourceVersion" WHERE c."Channel"=?2 AND r."ShellContract"=?3 AND r."ResourceVersion">?1) ON CONFLICT DO NOTHING RETURNING "ResourceVersion"', [manifest.resourceVersion, input.channel, manifest.shellContract]);
    const existing = await db.query('SELECT 1 FROM "GrowingResourceChannels" WHERE "ResourceVersion"=?1 AND "Channel"=?2', [manifest.resourceVersion, input.channel]);
    if (!existing.length) fail(409, '不能发布低于此兼容分支当前版本的资源。');
    return Response.json({ published: true, resourceVersion: manifest.resourceVersion, channel: input.channel }, { status: inserted.length ? 201 : 200 });
  }
  if (publishing || !['GET', 'HEAD'].includes(request.method)) fail(405, '资源请求方法或路径无效。');
  if (path === '/updates/resources/latest') {
    const query = new URL(request.url).searchParams;
    const shell = Number(query.get('shellContract')), apk = Number(query.get('apkVersionCode')), channel = query.get('channel') || 'stable';
    if (!positive(shell) || shell > 2147483647 || !positive(apk) || apk > 2147483647 || !['stable', 'preview'].includes(channel)) fail(400, '资源兼容参数无效。');
    const [found] = await db.query<ReleaseRow>('SELECT r.* FROM "GrowingResourceReleases" r JOIN "GrowingResourceChannels" c ON c."ResourceVersion"=r."ResourceVersion" WHERE c."Channel"=?1 AND r."ShellContract"=?2 AND r."MinApkVersionCode"<=?3 AND (r."MaxApkVersionCode" IS NULL OR r."MaxApkVersionCode">=?3) ORDER BY r."ResourceVersion" DESC LIMIT 1', [channel, shell, apk]);
    if (!found) return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
    const body = JSON.stringify({ resourceVersion: found.ResourceVersion, manifestUrl: '/updates/resources/manifests/' + found.ResourceVersion + '.json', signatureUrl: '/updates/resources/manifests/' + found.ResourceVersion + '.sig' });
    return new Response(request.method === 'HEAD' ? null : body, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  const download = /^\/updates\/resources\/files\/([a-f0-9]{64})$/.exec(path);
  const document = /^\/updates\/resources\/manifests\/([1-9][0-9]*)\.(json|sig)$/.exec(path);
  let storageKey: string, hash: string, contentType = 'application/octet-stream';
  if (download) { hash = download[1]; storageKey = objectKey(hash); }
  else if (document && positive(Number(document[1]))) {
    const [found] = await db.query<ReleaseRow>('SELECT r.* FROM "GrowingResourceReleases" r WHERE r."ResourceVersion"=?1 AND EXISTS (SELECT 1 FROM "GrowingResourceChannels" c WHERE c."ResourceVersion"=r."ResourceVersion")', [Number(document[1])]);
    if (!found) fail(404, '资源版本不存在。');
    const json = document[2] === 'json'; hash = json ? found.ManifestSha256 : found.SignatureSha256;
    storageKey = (json ? 'manifests/' : 'signatures/') + hash;
    if (json) contentType = 'application/json; charset=utf-8';
  } else return fail(404, '资源不存在。');
  const object = request.method === 'HEAD' ? await bucket.head(storageKey) : await bucket.get(storageKey);
  if (!object) fail(404, '资源文件不存在。');
  const body = request.method === 'HEAD' ? null : (object as R2ObjectBody).body;
  const headers = { 'Content-Type': contentType, 'Content-Length': String(object.size), ETag: '"' + hash + '"', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' };
  if (request.headers.get('If-None-Match') === headers.ETag) {
    await body?.cancel();
    return new Response(null, { status: 304, headers });
  }
  return new Response(body, { headers });
}
