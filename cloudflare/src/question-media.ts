import { createHash } from 'node:crypto';
import { HttpError, nowSql, type Database, type User } from './database';
import { QuestionBank } from './question-bank';

type Identity = {
  questionId: string; unitId: string; studentId: string | null; contentHash: string;
  revision: number | null; figureVersion: number | null;
  topic: string; bankRevision: string; sourceKey: string; slotId: string;
};
type Media = {
  id: string; identity: Identity; mode: 'video' | 'interactive-2d' | 'interactive-3d';
  title: string; reason: string; mime: 'text/html' | 'video/mp4'; sha256: string;
  sizeBytes: number; status: 'draft' | 'uploaded' | 'ready' | 'disabled'; createdAt: string; updatedAt: string;
};
const fail = (status: number, message: string): never => { throw new HttpError(status, message); };
const digest = (input: string | Uint8Array) => createHash('sha256').update(input).digest('hex');
const hashPattern = /^[a-f0-9]{64}$/;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const fields = '"Id" AS id,"Identity" AS identity,"Mode" AS mode,"Title" AS title,"Reason" AS reason,"Mime" AS mime,"Sha256" AS sha256,"SizeBytes" AS sizeBytes,"Status" AS status,"CreatedAt" AS createdAt,"UpdatedAt" AS updatedAt';
const key = (id: string) => 'question-media/' + id;
const maxHtml = 25 * 1024 * 1024, maxVideo = 100 * 1024 * 1024;
export const mediaCsp = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' data: blob:; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data: blob:; media-src data: blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'; sandbox allow-scripts";
const text = (value: unknown, max: number): value is string => typeof value === 'string' && value.length <= max && !/[\x00-\x1f]/.test(value);
function identity(value: any): Identity {
  if (!value || !text(value.questionId, 200) || !value.questionId || !/^math-8[ab]-\d{2}$/.test(value.unitId) || !hashPattern.test(value.contentHash) ||
      value.studentId != null && (typeof value.studentId !== 'string' || !uuid.test(value.studentId))) fail(400, '题目身份或内容版本无效。');
  for (const field of ['topic', 'bankRevision', 'sourceKey', 'slotId']) if (value[field] != null && !text(value[field], 300)) fail(400, '题目学习关联无效。');
  for (const field of ['revision', 'figureVersion']) if (value[field] != null && (!Number.isSafeInteger(value[field]) || value[field] < 0)) fail(400, '题目修订无效。');
  if (value.studentId && (!uuid.test(value.questionId) || value.revision == null || value.figureVersion == null)) fail(400, '私人题目须关联原题及题图版本。');
  return { questionId: value.questionId, unitId: value.unitId, studentId: value.studentId || null, contentHash: value.contentHash,
    revision: value.revision ?? null, figureVersion: value.figureVersion ?? null, topic: value.topic || '', bankRevision: value.bankRevision || '',
    sourceKey: value.sourceKey || '', slotId: value.slotId || value.questionId };
}
const decode = (row: any): Media => ({ ...row, identity: JSON.parse(row.identity) });

export class QuestionMedia {
  constructor(private db: Database, private user: User, private bucket?: R2Bucket) {}
  private admin() { if (this.user.role !== 'Admin') fail(403, '需要管理员权限。'); }
  private storage() { if (!this.bucket) fail(503, '讲解资源存储尚未配置。'); return this.bucket!; }
  private async row(id: string) {
    if (!hashPattern.test(id)) fail(404, '未找到讲解资源。');
    const [row] = await this.db.query<any>(`SELECT ${fields} FROM "GrowingQuestionMedia" WHERE "Id"=?1`, [id]);
    if (!row) fail(404, '未找到讲解资源。');
    return decode(row);
  }
  private async currentPhoto(id: Identity, student: string) {
    if (!id.studentId) return;
    if (id.studentId !== student) fail(404, '未找到讲解资源。');
    const [q] = await this.db.query<any>(`SELECT q."Revision" AS revision,q."FigureVersion" AS figureVersion,q."UnitId" AS unitId,q."Reviewed" AS reviewed,q."AutoVerifiedRevision" AS verified,p."Mode" AS mode
      FROM "GrowingPhotoQuestions" q JOIN "GrowingQuestionPapers" p ON p."Id"=q."PaperId" WHERE q."Id"=?1 AND p."StudentId"=?2 AND p."Subject"='math'`, [id.questionId, student]);
    if (!q) fail(404, '未找到讲解资源。');
    if (q.revision !== id.revision || q.figureVersion !== id.figureVersion || q.unitId !== id.unitId) fail(409, '题目已更新，请重新进入题目。');
    if (q.mode === 'paper-draft' || (!q.reviewed && q.verified !== q.revision)) fail(409, '题目尚未核准。');
  }
  async list(params: URLSearchParams) {
    this.admin();
    const questionId = params.get('questionId') || '', studentId = params.get('studentId');
    if (!text(questionId, 200) || studentId && !uuid.test(studentId)) fail(400, '筛选条件无效。');
    const rows = await this.db.query<any>(`SELECT ${fields} FROM "GrowingQuestionMedia" WHERE (?1='' OR "QuestionId"=?1) AND (?2 IS NULL OR "StudentId"=?2) ORDER BY rowid DESC LIMIT 200`, [questionId, studentId]);
    return { items: rows.map(decode) };
  }
  async create(data: Record<string, any>) {
    this.admin();
    const i = identity(data.identity), modes = ['video', 'interactive-2d', 'interactive-3d'];
    if (!modes.includes(data.mode) || !['text/html', 'video/mp4'].includes(data.mime) || data.mode !== 'video' && data.mime !== 'text/html' ||
        !text(data.title, 120) || !data.title.trim() || !text(data.reason || '', 1000) || !hashPattern.test(data.sha256) ||
        !Number.isSafeInteger(data.sizeBytes) || data.sizeBytes < 1 || data.sizeBytes > (data.mime === 'text/html' ? maxHtml : maxVideo)) fail(400, '讲解清单无效或文件超过大小限制。');
    if (i.studentId) { await new QuestionBank(this.db, this.user).authorize(i.studentId); await this.currentPhoto(i, i.studentId); }
    const id = digest(JSON.stringify([i.studentId, i.unitId, i.questionId, i.contentHash, data.mode, data.sha256]));
    await this.db.query(`INSERT INTO "GrowingQuestionMedia" ("Id","QuestionId","UnitId","StudentId","ContentHash","Identity","Mode","Title","Reason","Mime","Sha256","SizeBytes","Status","CreatedAt","UpdatedAt")
      VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,'draft',${nowSql},${nowSql}) ON CONFLICT("Id") DO NOTHING`,
      [id, i.questionId, i.unitId, i.studentId || '', i.contentHash, JSON.stringify(i), data.mode, data.title, data.reason || '', data.mime, data.sha256, data.sizeBytes]);
    const saved = await this.row(id);
    if (saved.sizeBytes !== data.sizeBytes || saved.mime !== data.mime || JSON.stringify(saved.identity) !== JSON.stringify(i)) fail(409, '相同成品已存在不同的关联信息。');
    return saved;
  }
  async upload(id: string, request: Request) {
    this.admin();
    const row = await this.row(id), bucket = this.storage();
    if (!request.body) fail(400, '文件内容为空。');
    const declared = request.headers.get('Content-Length');
    if (declared !== null && Number(declared) !== row.sizeBytes) fail(400, '文件大小与清单不一致。');
    // Allocate once at the declared, bounded size instead of retaining chunks plus a second copy.
    const bytes = new Uint8Array(row.sizeBytes), reader = request.body!.getReader(); let count = 0;
    try {
      while (true) {
        const result = await reader.read(); if (result.done) break;
        if (count + result.value.byteLength > bytes.length) { await reader.cancel(); fail(413, '文件超过清单大小。'); }
        bytes.set(result.value, count); count += result.value.byteLength;
      }
    } finally { reader.releaseLock(); }
    if (count !== row.sizeBytes || digest(bytes) !== row.sha256) fail(400, '文件大小或 SHA256 校验失败。');
    if (row.mime === 'video/mp4' ? new TextDecoder().decode(bytes.subarray(4, 8)) !== 'ftyp' : !/<(?:!doctype\s+html|html)(?:\s|>)/i.test(new TextDecoder().decode(bytes.subarray(0, 4096)))) fail(400, '文件格式与清单不一致。');
    const previous = await bucket.head(key(id));
    if (!previous) await bucket.put(key(id), bytes, { httpMetadata: { contentType: row.mime }, customMetadata: { sha256: row.sha256 } });
    else if (previous.size !== row.sizeBytes || previous.customMetadata?.sha256 !== row.sha256) fail(409, '后台已有文件与清单不一致。');
    await this.db.query(`UPDATE "GrowingQuestionMedia" SET "Status"='uploaded',"UpdatedAt"=${nowSql} WHERE "Id"=?1 AND "Status"='draft'`, [id]);
    return this.row(id);
  }
  async publish(id: string) {
    this.admin(); const row = await this.row(id);
    if (row.identity.studentId) await this.currentPhoto(row.identity, row.identity.studentId);
    const object = await this.storage().head(key(id));
    if (!object || object.size !== row.sizeBytes || object.customMetadata?.sha256 !== row.sha256 || row.status === 'draft') fail(409, '请先完整上传并校验成品。');
    const [changed] = await this.db.batch([
      { sql: `UPDATE "GrowingQuestionMedia" SET "Status"='ready',"PublishedAt"=coalesce("PublishedAt",${nowSql}),"UpdatedAt"=${nowSql} WHERE "Id"=?1 AND NOT EXISTS (
          SELECT 1 FROM "GrowingQuestionMedia" n WHERE n."QuestionId"="GrowingQuestionMedia"."QuestionId" AND n."UnitId"="GrowingQuestionMedia"."UnitId" AND n."StudentId"="GrowingQuestionMedia"."StudentId" AND (n."Mode"="GrowingQuestionMedia"."Mode" OR n."ContentHash"<>"GrowingQuestionMedia"."ContentHash") AND n.rowid>"GrowingQuestionMedia".rowid AND n."PublishedAt" IS NOT NULL) RETURNING "Id"`, params: [id] },
      { sql: `UPDATE "GrowingQuestionMedia" SET "Status"='disabled',"UpdatedAt"=${nowSql} WHERE "Id"<>?1 AND "QuestionId"=?2 AND "UnitId"=?3 AND "StudentId"=?4 AND ("Mode"=?5 OR "ContentHash"<>?6) AND "Status"='ready' AND EXISTS (SELECT 1 FROM "GrowingQuestionMedia" n WHERE n."Id"=?1 AND n."Status"='ready')`, params: [id, row.identity.questionId, row.identity.unitId, row.identity.studentId || '', row.mode, row.identity.contentHash] }
    ]);
    if (!changed.length) fail(409, '已有更新版本发布，旧任务不能覆盖。');
    return this.row(id);
  }
  async disable(id: string) {
    this.admin(); await this.row(id);
    await this.db.query(`UPDATE "GrowingQuestionMedia" SET "Status"='disabled',"UpdatedAt"=${nowSql} WHERE "Id"=?1`, [id]);
    return this.row(id);
  }
  async lookup(data: Record<string, any>) {
    const student = await new QuestionBank(this.db, this.user).authorize(data.studentId);
    if (!Array.isArray(data.questions) || data.questions.length > 100) fail(400, '每次最多查询 100 道题。');
    const identities = data.questions.map(identity) as Identity[];
    if (identities.some(i => i.studentId && i.studentId !== student)) fail(404, '未找到讲解资源。');
    const questionIds = [...new Set(identities.map(i => i.questionId))];
    const privateIds = [...new Set(identities.filter(i => i.studentId).map(i => i.questionId))];
    const candidates: any[] = [], photos = new Map<string, any>();
    // Keep 100-question pages under D1's per-request query and bound-parameter limits.
    for (let start = 0; start < questionIds.length; start += 40) {
      const chunk = questionIds.slice(start, start + 40);
      candidates.push(...await this.db.query<any>(`SELECT "Id" AS id,"Mode" AS mode,"Mime" AS mime,"QuestionId" AS questionId,"UnitId" AS unitId,"StudentId" AS studentId,"ContentHash" AS contentHash
        FROM "GrowingQuestionMedia" WHERE "StudentId" IN ('',?1) AND "QuestionId" IN (${chunk.map((_, index) => '?' + (index + 2)).join(',')}) AND "Status"='ready' ORDER BY "Mode"`, [student, ...chunk]));
    }
    for (let start = 0; start < privateIds.length; start += 40) {
      const chunk = privateIds.slice(start, start + 40);
      const rows = await this.db.query<any>(`SELECT q."Id" AS id,q."Revision" AS revision,q."FigureVersion" AS figureVersion,q."UnitId" AS unitId
        FROM "GrowingPhotoQuestions" q JOIN "GrowingQuestionPapers" p ON p."Id"=q."PaperId"
        WHERE p."StudentId"=?1 AND p."Subject"='math' AND p."Mode"<>'paper-draft' AND (q."Reviewed"=1 OR q."AutoVerifiedRevision"=q."Revision")
        AND q."Id" IN (${chunk.map((_, index) => '?' + (index + 2)).join(',')})`, [student, ...chunk]);
      for (const row of rows) photos.set(row.id, row);
    }
    return { items: identities.map(i => {
      const photo = photos.get(i.questionId);
      const current = !i.studentId || photo && photo.revision === i.revision && photo.figureVersion === i.figureVersion && photo.unitId === i.unitId;
      const rows = current ? candidates.filter(r => r.studentId === (i.studentId || '') && r.unitId === i.unitId && r.questionId === i.questionId && r.contentHash === i.contentHash) : [];
      // Administrator titles may contain the answer. Locked discovery returns only fixed labels.
      return { identity: i, resources: rows.map(({ id, mode, mime }) => ({ id, mode, mime, title: mode === 'video' ? '视频讲解' : mode === 'interactive-3d' ? '3D 演示' : '动手探索' })) };
    }) };
  }
  private async unlocked(row: Media, student: string, params: URLSearchParams) {
    const i = row.identity, context = params.get('context') || 'bank', requestedScope = params.get('scope') || '';
    if (!['bank', 'application'].includes(context) || requestedScope.length > 300) fail(400, '学习入口无效。');
    const [record] = await this.db.query<{ value: string }>('SELECT "Value" AS value FROM "GrowingDocuments" WHERE "StudentId"=?1 AND "Key"=\'growing-math-lessons-v1\'', [student]);
    let state: any; try { state = JSON.parse(record?.value || '{}'); } catch { fail(409, '学习记录暂不可用，请先同步。'); }
    const source = state.sourcePractice?.[i.unitId];
    if (i.bankRevision) {
      if (!source || source.revision !== i.bankRevision) fail(403, '请先同步当前题目的有效作答记录。');
      const scopes = Object.entries(source.scopes || {}).filter(([scope, value]: [string, any]) =>
        (requestedScope ? scope === requestedScope : true) && (context === 'bank' ? scope.startsWith('bank:') : /^(application|review):/.test(scope)) && Array.isArray(value?.ids) && value.ids.includes(i.slotId));
      if (!scopes.length) fail(403, '请先完成对应入口的作答并同步。');
      const history = source.review?.questions?.[i.slotId];
      if (context === 'application' && Number(history?.wrongCount) >= 2) return;
      if (context === 'bank') {
        let wrong = 0; const seen = new Set<string>();
        for (const attempt of history?.attempts || []) {
          if (!attempt || typeof attempt.id !== 'string' || seen.has(attempt.id) || !['correct', 'incorrect'].includes(attempt.verdict)) continue;
          seen.add(attempt.id); if (wrong >= 2) return; if (attempt.verdict === 'incorrect') wrong++;
        }
        // Match the application's compatibility path for legacy records without a complete event array.
        if (Number(history?.wrongCount) >= 3) return;
      }
    } else if (context === 'application' && i.topic) {
      const topic = state.topics?.[i.topic], mistake = topic?.practiceMistakes?.[JSON.stringify([i.slotId, i.sourceKey])];
      if (Number.isSafeInteger(mistake?.count) && mistake.count >= 2) return;
    }
    fail(403, '讲解尚未解锁；完成有效作答后请先同步学习记录。');
  }
  async file(id: string, request: Request, admin = false) {
    const row = await this.row(id), params = new URL(request.url).searchParams;
    if (admin) { this.admin(); if (row.status === 'draft') fail(409, '文件尚未上传。'); }
    else {
      const student = await new QuestionBank(this.db, this.user).authorize(params.get('studentId'));
      if (row.status !== 'ready' || row.identity.studentId && row.identity.studentId !== student) fail(404, '未找到可用讲解。');
      if (params.get('contentHash') !== row.identity.contentHash) fail(409, '题目版本已变更，请重新进入题目。');
      await this.currentPhoto(row.identity, student); await this.unlocked(row, student, params);
    }
    const bucket = this.storage();
    const headers = new Headers({ 'Content-Type': row.mime === 'text/html' ? 'text/html; charset=utf-8' : row.mime,
      'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
    if (row.mime === 'text/html') headers.set('Content-Security-Policy', mediaCsp);
    else headers.set('Accept-Ranges', 'bytes');
    const range = request.headers.get('Range'); let start = 0, end = row.sizeBytes - 1, partial = false;
    if (range && row.mime === 'video/mp4') {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || !match[1] && !match[2]) return new Response(null, { status: 416, headers: { ...Object.fromEntries(headers), 'Content-Range': 'bytes */' + row.sizeBytes } });
      if (match[1]) { start = Number(match[1]); end = match[2] ? Math.min(Number(match[2]), end) : end; }
      else { const suffix = Number(match[2]); start = Math.max(0, row.sizeBytes - suffix); if (!suffix) start = row.sizeBytes; }
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end || start >= row.sizeBytes) return new Response(null, { status: 416, headers: { ...Object.fromEntries(headers), 'Content-Range': 'bytes */' + row.sizeBytes } });
      partial = true; headers.set('Content-Range', `bytes ${start}-${end}/${row.sizeBytes}`);
    }
    const object = await bucket.get(key(id), partial ? { range: { offset: start, length: end - start + 1 } } : undefined);
    if (!object || object.size !== row.sizeBytes || object.customMetadata?.sha256 !== row.sha256) fail(409, '讲解文件缺失，请联系管理员重新上传。');
    if (row.mime === 'text/html') {
      // The student fetches into a sandboxed srcdoc/blob. Preserve CSP when HTTP headers are no longer attached.
      const html = await object!.text(), policy = mediaCsp.split('; frame-ancestors')[0];
      const safeHtml = '<!doctype html><meta http-equiv="Content-Security-Policy" content="' + policy + '">' + html.replace(/^\s*<!doctype\s+html[^>]*>/i, '');
      return new Response(safeHtml, { headers });
    }
    headers.set('Content-Length', String(end - start + 1));
    return new Response(object!.body, { status: partial ? 206 : 200, headers });
  }
}
