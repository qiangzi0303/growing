import { connect, Store, HttpError, profile, requiresRoleSelection, validateStudyProfile, type Database, type User } from "./database";
import { hash, passwordHash, random, sessionCookie, sessionToken, verifyPassword } from "./auth";
import { studyReport } from './study-time';
import { Pomodoros } from './pomodoros';
import { dailyLearning, dailyLearningRange } from './daily-learning';
import { uploadLearningEvents } from './learning-events';
import { uploadDailyPractice, readDailyPractice } from './daily-practices';
import { learningOverview } from './learning-overview';
import { buildUnitReports } from "./unit-reports";
import { Administration } from "./administration";
import { appRelease, type ReleaseEnv } from "./releases";
import { resourceRelease, type ResourceReleaseEnv } from './resource-releases';
import { Rankings } from "./rankings";
import handwriting from '../../app/src/main/assets/web/app-design/handwriting-core.js';
import { assess, type VisionEnv } from './handwriting-vision';
import { QuestionBank, questionUnits } from './question-bank';
import { PaperImportJobs } from './paper-import-jobs';
import { enqueuePhotoJob } from './photo-processing-agent';
import { PhotoReview } from './photo-review';
import { paperAI } from './paper-ai';
import { QuestionAttempts } from './question-attempts';
import { StudentKnowledge } from './student-knowledge';
import { connectManagedRealtime, type RealtimeEnv } from './realtime';
import { asrConfig, recallAsr, type RecallAsrEnv } from './recall-asr';
import { consoleAssets } from './console-assets';
import { ManagedAI, resolveManagedModel, type ManagedAIEnv } from './managed-ai';
import { TrialQuestionBoundary, activeTrial } from './trial-question-boundary';
import { DailyQuotes } from './daily-quotes';
import { QuestionMedia } from './question-media';
import { PhysicsMedia } from './physics-media';
import { lessonMedia } from './lesson-media';
import { mediaRelease, type MediaReleaseEnv } from './media-releases';
import {chatKey,validChatDocument} from './unit-chat';

export interface Env extends ReleaseEnv, ResourceReleaseEnv, MediaReleaseEnv, VisionEnv, RealtimeEnv, ManagedAIEnv, RecallAsrEnv {
  ASSETS: Fetcher;
  DB?: D1Database;
  PHOTO_PROCESSING_QUEUE?: Queue<{id:string;revision:number}>;
  AUTH_LIMITER: { limit(options: { key: string }): Promise<{ success: boolean }> };
  AI_USAGE_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}
const nativeOrigin = "https://appassets.androidplatform.net";
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export const allowedKey = (key: string) => ["growing-math-lessons-v1", "growing-physics-lessons-v1", "growing-english-source-lessons-v1", "fraction-minute-v1", "wordops_8A_unit3"].includes(key) ||
  /^growing-oral-v1:(?:math-(?:7a-0[1-6]|7b-(?:0[7-9]|1[0-2])|8[ab]-\d{2}|9a-0[1-4]|9b-0[5-8])|physics-(?:8a-0[1-5]|8b-(?:0[6-9]|10)|9a-1[1-4]|9b-1[5-8])|english-(?:[78][ab]-0[1-8]|9a-0[1-8]|9b-0[1-4])):[a-zA-Z0-9_-]{1,96}(?::[a-zA-Z0-9_-]{1,96})?$/.test(key) ||
  /^growing-english-(?:doubts|sentences)-v1:english-(?:[78][ab]-0[1-8]|9a-0[1-8]|9b-0[1-4])$/.test(key) ||
  /^growing-diagnosis-(?:year8|physics)-v1:(?:math-(?:7a-0[1-6]|7b-(?:0[7-9]|1[0-2])|8a-0[1-5]|8b-(?:0[6-9]|1[01])|9a-0[1-4]|9b-0[5-8])|physics-(?:8a-0[1-5]|8b-(?:0[6-9]|10)|9a-1[1-4]|9b-1[5-8]))$/.test(key) ||
  /^growing-diagnosis-v1:(math-(?:7a-0[1-6]|7b-(?:0[7-9]|1[0-2])|8a-0[1-5]|8b-(?:0[6-9]|1[01])|9a-0[1-4]|9b-0[5-8])|physics-(?:8a-0[1-5]|8b-(?:0[6-9]|10)|9a-1[1-4]|9b-1[5-8]))$/.test(key) ||
  /^growing-(english-course|unit-rewards)-v1:(english-(?:[78][ab]-0[1-8]|9a-0[1-8]|9b-0[1-4])|math-(?:7a-0[1-6]|7b-(?:0[7-9]|1[0-2])|8[ab]-\d{2}|9a-0[1-4]|9b-0[5-8])|physics-(?:8a-0[1-5]|8b-(?:0[6-9]|10)|9a-1[1-4]|9b-1[5-8]))$/.test(key) ||
  (key.startsWith("growing-activity-v1:") && uuid.test(key.slice("growing-activity-v1:".length))) || handwriting.KEY.test(key) || chatKey.test(key);
const json = (data: unknown, status = 200, headers?: HeadersInit) => Response.json(data, { status, headers });
const error = (status: number, message: string): never => { throw new HttpError(status, message); };
async function body(request: Request, limit = 2_200_000): Promise<Record<string, unknown>> {
  if (Number(request.headers.get("Content-Length")) > limit) error(413, "请求内容过大。");
  if (!request.body) error(400, "请求内容为空。");
  const reader = request.body!.getReader(), decoder = new TextDecoder();
  let size = 0, text = "";
  while (true) {
    const { done, value } = await reader.read(); if (done) break;
    size += value.byteLength;
    if (size > limit) { await reader.cancel(); error(413, "请求内容过大。"); }
    text += decoder.decode(value, { stream: true });
  }
  try {
    const value = JSON.parse(text + decoder.decode());
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch { /* Fall through to a stable client error. */ }
  return error(400, "请求格式不正确。");
}
function validateDocument(key: string, value: unknown, revision: unknown) {
  if (!allowedKey(key) || !Number.isSafeInteger(revision) || Number(revision) < 0 || Number(revision) >= Number.MAX_SAFE_INTEGER ||
      (value !== null && (typeof value !== "string" || value.length > 1_000_000))) error(400, "不支持的学习记录或记录过大。");
  if (value === null) return;
  let data: any;
  try { data = JSON.parse(value as string); } catch { return error(400, "学习记录格式不正确。"); }
  if (!data || typeof data !== "object" || Array.isArray(data)) error(400, "学习记录必须是 JSON 对象。");
  const stack = [{ value: data, depth: 1 }];
  while (stack.length) {
    const item = stack.pop()!;
    if (item.depth > 64) error(400, "学习记录嵌套过深。");
    for (const child of Object.values(item.value)) if (child && typeof child === "object") stack.push({ value: child, depth: item.depth + 1 });
  }
  if (key === "fraction-minute-v1" && Object.hasOwn(data, "connection")) error(400, "请移除本机 AI 连接配置后再同步。");
  if (handwriting.KEY.test(key) && ((value as string).length > 900000 || !handwriting.validate(data))) error(400, '手写原稿格式无效或超过限制。');
  if (chatKey.test(key) && ((value as string).length > 900000 || !validChatDocument(key,data))) error(400,'单元对话格式无效或超过限制。');
}
export function createHandler(database: (env: Env) => Database = env => {
  if (!env.DB) error(503, "数据库尚未配置。");
  return connect(env.DB!);
}, aiFetch: typeof fetch = fetch) {
  return async (request: Request, env: Env, ctx: Pick<ExecutionContext, "waitUntil">): Promise<Response> => {
    let db: Database | undefined;
    try {
      const url = new URL(request.url);
      if (url.protocol !== "https:" && !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) { url.protocol = "https:"; return Response.redirect(url.toString(), 308); }
      let path: string;
      try { path = decodeURIComponent(url.pathname); } catch { return json({ error: "地址格式不正确。" }, 400); }
      if (/[\\\x00]/.test(path) || path.split("/").some(p => p === "." || p === "..")) return json({ error: "地址格式不正确。" }, 400);
      const api = path === "/api" || path.startsWith("/api/");
      if (request.method === "OPTIONS") return decorate(new Response(null, { status: 204 }), request);
      if (api && ["POST", "PUT", "DELETE"].includes(request.method) && request.headers.get("X-Growing-Client") !== "1") error(400, "请求缺少客户端标识。");
      if (path === "/api/health" && request.method === "GET") return decorate(json({ service: "Growing", framework: "Cloudflare Workers", database: "Cloudflare D1 (SQLite)", status: "running" }), request);
      if(path.startsWith('/api/media-releases/'))return decorate(await mediaRelease(request,path,database(env),env),request,true);
      if (path.startsWith('/updates/resources/') || path.startsWith('/api/resource-releases/')) {
        db = database(env);
        return decorate(await resourceRelease(request, path, db, env), request, true);
      }
      if (path.startsWith('/downloads/') || path.startsWith('/api/releases/')) {
        db = database(env);
        return decorate(await appRelease(request, path, db, env), request);
      }
      if (!api && !path.startsWith("/learn/")) {
        if (!["GET", "HEAD"].includes(request.method)) error(405, "不支持的请求方法。");
        if (path.startsWith('/console/')) return decorate(await consoleAssets(request, path, env.ASSETS), request);
        // Never let an encoded path be reinterpreted by Static Assets after authorization.
        url.pathname = path === "/" ? "/index.html" : path;
        return staticAsset(await env.ASSETS.fetch(new Request(url, request)), request, path, false);
      }
      db = database(env);
      const store = new Store(db);
      // These plain-text learning messages are public; editing remains administrator-only.
      if (path === '/api/daily-quotes' && request.method === 'GET') return decorate(json(await new DailyQuotes(db).published()),request);
      if (path === "/api/ready" && request.method === "GET") { await store.ready(); return decorate(json({ ready: true }), request); }
      const limited = (path === "/api/auth/register" || path === "/api/auth/login" || path === "/api/student/invitations" || path === "/api/parent/children" || path === "/api/parent/children/account") && request.method === "POST";
      if (limited) {
        const ip = request.headers.get("CF-Connecting-IP") ?? "local";
        if (!(await env.AUTH_LIMITER.limit({ key: "auth:" + ip })).success) error(429, "操作过于频繁，请稍后重试。");
      }
      if (request.method === "POST" && (path === "/api/auth/register" || path === "/api/auth/login")) {
        const data = await body(request);
        const name = typeof data.username === "string" ? data.username.trim() : "";
        if (typeof data.password !== "string" || data.password.length < 8 || data.password.length > 128 || !/^[\p{L}\p{N}_]{2,24}$/u.test(name)) error(path.endsWith("login") ? 401 : 400, "请输入有效的用户名和 8—128 位密码。");
        let user: User;
        if (path.endsWith("register")) {
          const display = typeof data.displayName === "string" ? data.displayName.trim() : "";
          if (!display || display.length > 40 || (data.role !== "Student" && data.role !== "Parent")) error(400, "请填写有效的姓名和身份。");
          const studyProfileJson = data.role === 'Student' && data.studyProfile !== undefined
            ? JSON.stringify(validateStudyProfile(data.studyProfile)) : null;
          user = { id: crypto.randomUUID(), username: name, displayName: display, role: data.role as User["role"], roleConfirmed: 1, studyProfileJson, passwordHash: await passwordHash(data.password as string) };
          await store.register(user);
        } else {
          const found = await store.findUser(name.toUpperCase());
          const matched = found ? await verifyPassword(data.password as string, found.passwordHash) : (await passwordHash(data.password as string), false);
          if (!found || !matched) error(401, "用户名或密码不正确。");
          user = found!;
        }
        const token = random(32), expiresAt = new Date(Date.now() + 14 * 86400_000).toISOString();
        await store.createSession(await hash(token), user.id, expiresAt, user.passwordHash, user.role);
        return decorate(json({ user: profile(user), token, expiresAt }, 200, { "Set-Cookie": sessionCookie(token, request, expiresAt) }), request);
      }
      const token = sessionToken(request);
      const tokenHash = token && /^[a-f0-9]{64}$/i.test(token) ? await hash(token) : "";
      const user = tokenHash ? await store.authenticate(tokenHash) : undefined;
      if (!user) error(401, "云登录已失效，请重新登录。");
      const current = user!;
      if (path === '/api/auth/role' && request.method === 'POST') {
        const data = await body(request);
        if (data.role !== 'Student' && data.role !== 'Parent') error(400, '请选择学生或家长。');
        return decorate(json(profile(await store.confirmRole(current.id, data.role as 'Student' | 'Parent'))), request);
      }
      if (requiresRoleSelection(current) && !(path === '/api/auth/me' && request.method === 'GET') && !(path === '/api/auth/logout' && request.method === 'POST'))
        error(403, '请先选择学生或家长身份。');
      if (path.startsWith("/api/admin/") && current.role !== "Admin") error(403, "需要管理员权限。");
      if (path.startsWith("/api/student/") && current.role !== "Student") error(403, "当前账号没有权限。");
      if (path.startsWith("/learn/") && current.role !== "Student" && current.role !== "Admin") error(403, "当前账号没有权限。");
      if (path.startsWith("/api/parent/") && current.role !== "Parent" && !(current.role === "Admin" && (request.method === "GET" || ["/api/parent/children", "/api/parent/children/account"].includes(path) && request.method === "POST"))) error(403, "当前账号没有权限。");
      let result: Response;
      if (path === '/api/recall/asr') {
        if (current.role !== 'Student' && current.role !== 'Admin') error(403, '当前账号没有权限。');
        const realtime = env.QWEN_ASR_KEY ? undefined : await resolveManagedModel(db,env,'realtime');
        const response = await recallAsr(request, asrConfig(env,realtime),
          async () => (await env.AI_LIMITER.limit({key:'recall:'+current.id})).success);
        return response.status===101 ? response : decorate(response,request);
      }
      if(path.startsWith('/api/lesson-media/')&&request.method==='GET')return decorate(await lessonMedia(path.slice('/api/lesson-media/'.length),env.RESOURCE_FILES),request);
      // Request-scoped identity is carried only to existing server-side vision workflows.
      env={...env,MANAGED_AI_CONTEXT:{db,userId:current.id,feature:path}};
      if(path==='/api/admin/physics-media'&&request.method==='POST')return decorate(json(await new PhysicsMedia(db,current,env.RESOURCE_FILES).register(await body(request,100000))),request);
      const physicsAdmin=/^\/api\/admin\/physics-media\/([a-f0-9]{64})\/(concept|solution|publish)$/.exec(path);
      if(physicsAdmin){const service=new PhysicsMedia(db,current,env.RESOURCE_FILES),id=physicsAdmin[1],mode=physicsAdmin[2];
        if(mode==='publish'&&request.method==='POST')return decorate(json(await service.publish(id)),request);
        if(mode!=='publish'&&request.method==='PUT')return decorate(json(await service.upload(id,mode as 'concept'|'solution',request)),request);
      }
      if(path==='/api/physics-media/lookup'&&request.method==='POST')return decorate(json(await new PhysicsMedia(db,current,env.RESOURCE_FILES).lookup(await body(request,5000))),request);
      const physicsFile=/^\/api\/physics-media\/([a-f0-9]{64})\/(concept|solution|attempt)$/.exec(path);
      if(physicsFile){const service=new PhysicsMedia(db,current,env.RESOURCE_FILES),id=physicsFile[1],mode=physicsFile[2];
        if(mode==='attempt'&&request.method==='POST')return decorate(json(await service.attempt(id,await body(request,5000))),request);
        if(mode!=='attempt'&&request.method==='GET')return decorate(await service.file(id,mode as 'concept'|'solution',request),request);
      }
      if (path === '/api/admin/question-media') {
        const media = new QuestionMedia(db,current,env.RESOURCE_FILES);
        if (request.method === 'GET') return decorate(json(await media.list(url.searchParams)),request);
        if (request.method === 'POST') return decorate(json(await media.create(await body(request,30000))),request);
      }
      const adminMedia = /^\/api\/admin\/question-media\/([a-f0-9]{64})\/(file|publish|disable)$/.exec(path);
      if (adminMedia) {
        const media = new QuestionMedia(db,current,env.RESOURCE_FILES),id = adminMedia[1],action = adminMedia[2];
        if (action === 'file' && request.method === 'PUT') return decorate(json(await media.upload(id,request)),request);
        if (action === 'file' && request.method === 'GET') return decorate(await media.file(id,request,true),request);
        if (action === 'publish' && request.method === 'POST') return decorate(json(await media.publish(id)),request);
        if (action === 'disable' && request.method === 'POST') return decorate(json(await media.disable(id)),request);
      }
      if (path === '/api/question-bank/media/lookup' && request.method === 'POST')
        return decorate(json(await new QuestionMedia(db,current,env.RESOURCE_FILES).lookup(await body(request,100000))),request);
      const studentMedia = /^\/api\/question-bank\/media\/([a-f0-9]{64})\/file$/.exec(path);
      if (studentMedia && request.method === 'GET') return decorate(await new QuestionMedia(db,current,env.RESOURCE_FILES).file(studentMedia[1],request),request);
      if (path === '/api/ai/config' && request.method === 'GET') {
        if (!(await env.AI_LIMITER.limit({key:'ai-config:'+current.id})).success) error(429,'请求过于频繁。');
        return decorate(json(await new ManagedAI(db,env).config(),200,{'Cache-Control':'no-store, private'}),request);
      }
      if (path === '/api/ai/usage' && request.method === 'POST') {
        // Reporting is much more frequent than paid model calls, especially realtime responses.
        if (env.AI_USAGE_LIMITER && !(await env.AI_USAGE_LIMITER.limit({key:current.id})).success) error(429,'用量上报过于频繁。');
        return decorate(json(await new ManagedAI(db,env).usage(current.id,await body(request,8000))),request);
      }
      if (path === '/api/admin/ai/models' && request.method === 'GET') return decorate(json(await new ManagedAI(db,env).list()),request);
      if (path === '/api/admin/daily-quotes' && request.method === 'GET') return decorate(json(await new DailyQuotes(db).list()),request);
      if (path === '/api/admin/daily-quotes' && request.method === 'PUT') return decorate(json(await new DailyQuotes(db).save(await body(request,1_500_000))),request);
      if (/^\/api\/admin\/ai\/models\/[^/]+$/.test(path) && request.method === 'PUT') return decorate(json(await new ManagedAI(db,env).save(path.split('/').at(-1)!,await body(request,12000))),request);
      if (path === '/api/admin/ai/usage' && request.method === 'GET') return decorate(json(await new ManagedAI(db,env).stats(url.searchParams)),request);
      if (path==='/api/realtime/connect'&&request.method==='POST') {
        if (!(await env.AI_LIMITER.limit({key:'realtime:'+current.id})).success) error(429,'语音请求过于频繁，请稍后重试。');
        const config=await resolveManagedModel(db,env,'realtime');
        if(!config)error(503,'实时语音尚未配置或未启用，请联系管理员。');
        return decorate(await connectManagedRealtime(await body(request,130000),config!,request.signal,aiFetch),request);
      }
      if (path==='/api/realtime/config'&&request.method==='GET')
        error(410,'实时语音已改为统一配置后直连，请刷新网页或升级应用。');
      if (path === '/api/handwriting/ai' && request.method === 'POST') {
        if (current.role !== 'Student' && current.role !== 'Admin') error(403,'当前账号没有识别权限。');
        return decorate(await assess(await body(request,9_100_000),env,current.id,request.signal,aiFetch),request);
      }
      if(path.startsWith('/api/question-bank/')){
        const bank=new QuestionBank(db,current);
        if(/^\/api\/question-bank\/questions\/[a-f0-9-]{36}\/paper-ai$/.test(path)&&request.method==='POST'){
          const data=await body(request,40000),student=await bank.authorize(data.studentId);
          return decorate(await paperAI(db,student,path.split('/').at(-2)!,data,env,current.id,request.signal,aiFetch),request);
        }
        if(path==='/api/question-bank/catalog'&&request.method==='GET'){
          const books = profile(current).studyProfile;
          if (!books) return decorate(json(questionUnits),request);
          const units = questionUnits.filter(unit => {
            const subject = unit.subject as keyof typeof books.editions;
            return unit.id.startsWith(subject+'-'+books.grade) &&
              books.editions[subject] === (subject === 'english' ? 'yilin' : 'suke');
          });
          return decorate(json(units),request);
        }
        if(path==='/api/question-bank/exams'&&request.method==='POST')
          return decorate(json(await bank.examPaper(await body(request,13000000))),request);
        if(path==='/api/question-bank/unit-wrong'&&request.method==='POST')
          return decorate(json(await bank.unitWrongQuestion(await body(request,4000))),request);
        if(path==='/api/question-bank/import'&&request.method==='POST')
          return decorate(json(await bank.import(await body(request,2_100_000),env,request.signal,aiFetch)),request);
        if(path==='/api/question-bank/import-jobs'&&request.method==='POST'){
          if(env.PHOTO_PROCESSING_QUEUE&&!env.ZHIPU_API_KEY)error(503,'后台拍照识别密钥尚未配置，请联系管理员。');
          const job=await new PaperImportJobs(db,current).create(await body(request,2_100_000),!!env.PHOTO_PROCESSING_QUEUE);
          await enqueuePhotoJob(env,job);
          return decorate(json(job),request);
        }
        if(path==='/api/question-bank/import-jobs'&&request.method==='GET'){
          const student=await bank.authorize(url.searchParams.get('studentId'));
          return decorate(json(await new PaperImportJobs(db,current).list(student,url.searchParams.get('subject')||undefined)),request);
        }
        if(/^\/api\/question-bank\/import-jobs\/[a-f0-9-]{36}(?:\/(?:step|progress|retry))?$/.test(path)){
          const jobs=new PaperImportJobs(db,current),id=path.split('/')[4];
          if(path===`/api/question-bank/import-jobs/${id}`&&request.method==='DELETE'){
            const data=await body(request,4000),student=await bank.authorize(data.studentId);
            return decorate(json(await jobs.remove(student,id,data.revision)),request);
          }
          if(path.endsWith('/step')&&request.method==='POST'){
            const data=await body(request,2_100_000),student=await bank.authorize(data.studentId);
            return decorate(json(await jobs.step(student,id,data,env,request.signal,aiFetch)),request);
          }
          if(path.endsWith('/retry')&&request.method==='POST'){
            const data=await body(request,4000),student=await bank.authorize(data.studentId);
            if(!env.PHOTO_PROCESSING_QUEUE)error(503,'后台处理队列尚未配置。');
            const job=await jobs.retry(student,id,data.revision);
            await enqueuePhotoJob(env,job);
            return decorate(json(job),request);
          }
          if(!path.endsWith('/step')&&!path.endsWith('/retry')&&request.method==='GET'){
            const student=await bank.authorize(url.searchParams.get('studentId'));
            return decorate(json(path.endsWith('/progress')?await jobs.progress(student,id):await jobs.get(student,id)),request);
          }
        }
        if(/^\/api\/question-bank\/papers\/[a-f0-9-]{36}\/confirm$/.test(path)&&request.method==='POST'){
          const data=await body(request,4000),student=await bank.authorize(data.studentId);
          return decorate(json(await bank.confirmPaper(student,path.split('/').at(-2)!,data)),request);
        }
        if(/^\/api\/question-bank\/questions\/[a-f0-9-]{36}\/paper-mark$/.test(path)&&request.method==='POST'){
          const data=await body(request,4000),student=await bank.authorize(data.studentId);
          return decorate(json(await bank.markPaperQuestion(student,path.split('/').at(-2)!,data)),request);
        }
        if(/^\/api\/question-bank\/papers\/[a-f0-9-]{36}\/pages$/.test(path)&&request.method==='POST'){
          const data=await body(request,550000),student=await bank.authorize(data.studentId);
          return decorate(json(await bank.restorePage(student,path.split('/').at(-2)!,data)),request);
        }
        if(/^\/api\/question-bank\/questions\/[a-f0-9-]{36}\/figures$/.test(path)){
          const id=path.split('/').at(-2)!;
          if(request.method==='GET'){const student=await bank.authorize(url.searchParams.get('studentId'));return decorate(json(await bank.figure(student,id)),request);}
          if(request.method==='PUT'){const data=await body(request,550000),student=await bank.authorize(data.studentId);return decorate(json(await bank.saveFigure(student,id,data)),request);}
        }
        if(/^\/api\/question-bank\/questions\/[a-f0-9-]{36}\/drawing$/.test(path)&&request.method==='POST'){
          const data=await body(request,4000),student=await bank.authorize(data.studentId);
          return decorate(json(await bank.drawFigure(student,path.split('/').at(-2)!,data,env,request.signal,aiFetch)),request);
        }
        if(/^\/api\/question-bank\/questions\/[a-f0-9-]{36}\/(followup|correct)$/.test(path)&&request.method==='POST'){
          const data=await body(request,path.endsWith('/correct')?1140000:40000),student=await bank.authorize(data.studentId),review=new PhotoReview(db,current,id=>bank.authorize(id));
          return decorate(json(await review[path.endsWith('/followup')?'followup':'correct'](student,path.split('/').at(-2)!,data,env,request.signal,aiFetch)),request);
        }
        if(/^\/api\/question-bank\/questions\/[a-f0-9-]{36}\/review$/.test(path)&&request.method==='GET'){
          const student=await bank.authorize(url.searchParams.get('studentId'));
          return decorate(json(await new PhotoReview(db,current,id=>bank.authorize(id)).read(student,path.split('/').at(-2)!)),request);
        }
        if(/^\/api\/question-bank\/questions\/[a-f0-9-]{36}\/format$/.test(path)&&request.method==='POST'){
          const data=await body(request,4000),student=await bank.authorize(data.studentId);
          return decorate(json(await bank.format(student,path.split('/').at(-2)!,data,env,request.signal,aiFetch)),request);
        }
        if(path==='/api/question-bank/attempts'&&request.method==='POST'){
          const data=await body(request,4000),student=await bank.authorize(data.studentId);
          return decorate(json(await new QuestionAttempts(db,current).record(student,data)),request);
        }
        if(/^\/api\/question-bank\/questions\/[a-f0-9-]{36}$/.test(path)&&request.method==='PUT'){
          const data=await body(request,20000),student=await bank.authorize(data.studentId);
          return decorate(json(await bank.edit(student,path.split('/').at(-1)!,data)),request);
        }
        const student=await bank.authorize(url.searchParams.get('studentId'));
        if(path==='/api/question-bank/unit-wrong-history'&&request.method==='GET'){
          const page=Number(url.searchParams.get('page')||1);
          if(!Number.isSafeInteger(page)||page<1||page>100000)error(400,'页码无效。');
          return decorate(json(await bank.unitWrongHistory(student,page)),request);
        }
        if(path==='/api/question-bank/cache-access'&&request.method==='GET')return decorate(json({authorized:true}),request);
        if(path==='/api/question-bank/unit-summary'&&request.method==='GET')return decorate(json(await bank.unitSummary(student,url.searchParams.get('subject')??'math')),request);
        if(path==='/api/question-bank/paper-graph'&&request.method==='GET')return decorate(json(await bank.paperGraph(student,url.searchParams.get('subject')??'math',url.searchParams.get('paperId')??undefined)),request);
        if(path==='/api/question-bank/papers'&&request.method==='GET')return decorate(json(await bank.papers(student,url.searchParams.get('subject'))),request);
        if(path==='/api/question-bank/repeated'&&request.method==='GET'){
          const page=Number(url.searchParams.get('page')||1);
          if(!Number.isSafeInteger(page)||page<1||page>100000)error(400,'页码无效。');
          return decorate(json(await new QuestionAttempts(db,current).repeated(student,page)),request);
        }
        if(path==='/api/question-bank/attempt-stats'&&request.method==='GET')
          return decorate(json(await new QuestionAttempts(db,current).stats(student,url.searchParams.get('kind'))),request);
        if(path==='/api/question-bank/attempts'&&request.method==='GET'){
          const page=Number(url.searchParams.get('page')||1);
          if(!Number.isSafeInteger(page)||page<1||page>100000)error(400,'页码无效。');
          return decorate(json(await new QuestionAttempts(db,current).history(student,url.searchParams.get('kind'),url.searchParams.get('questionId'),page)),request);
        }
        if(path==='/api/question-bank/questions'&&request.method==='GET'){
          const page=Number(url.searchParams.get('page')||1);
          if(!Number.isSafeInteger(page)||page<1||page>10000)error(400,'页码无效。');
          return decorate(json(await bank.list(student,url.searchParams.get('unitId')??'all',page,url.searchParams.get('repeated')==='1',url.searchParams.get('wrong')==='1',url.searchParams.get('nodeId')||'')),request);
        }
        if(path==='/api/question-bank/practice-candidates'&&request.method==='GET')return decorate(json(await bank.practiceCandidates(student,url.searchParams.get('unitId')||'')),request);
        if(/^\/api\/question-bank\/papers\/[a-f0-9-]{36}$/.test(path)&&request.method==='GET')
          return decorate(json(await bank.paper(student,path.split('/').at(-1)!)),request);
        error(404,'未找到题库接口。');
      }
      const admin = new Administration(db);
      if(path==='/api/admin/trial-questions/plan'&&request.method==='GET')return decorate(json(await new TrialQuestionBoundary(db).plan()),request);
      if(path==='/api/admin/trial-questions/apply'&&request.method==='POST'){
        const data=await body(request,2000);
        return decorate(json(await new TrialQuestionBoundary(db).apply(data.fingerprint,current.id)),request);
      }
      if(path==='/api/student/trial-questions'&&request.method==='GET'){
        const active=await activeTrial(db);return decorate(json({version:active?.version??null}),request);
      }
      const childState = async (id: string) => {
        if (current.role !== 'Admin') return store.childState(current.id, id);
        await admin.requireStudent(id);
        return store.state(id);
      };
      const days = () => { const n = Number(url.searchParams.get('days') ?? 30); if (![7,30,90].includes(n)) error(400, '请选择 7、30 或 90 天。'); return n; };
      if(path==='/api/student/pomodoros'&&request.method==='POST') return decorate(json(await new Pomodoros(db).upload(current.id,await body(request,1_000_000))),request);
      if(path==='/api/student/learning-events'&&request.method==='POST') {
        // The browser cookie may change in another tab after this queue was created.
        if(request.headers.get('X-Growing-Learning-Account')!==current.id) error(409,'学习账号已变更，原账号记录已保留；请登录对应账号后补传。');
        return decorate(json(await uploadLearningEvents(db,current.id,await body(request,1_000_000))),request);
      }
      if(path==='/api/student/daily-practices'&&request.method==='POST') {
        if(request.headers.get('X-Growing-Learning-Account')!==current.id) error(409,'学习账号已变更，原账号记录已保留。');
        return decorate(json(await uploadDailyPractice(db,current.id,await body(request,8_100_000))),request);
      }
      if(/^\/api\/(parent\/children|admin\/students)\/[^/]+\/daily-practices\/[^/]+$/.test(path)&&request.method==='GET') {
        const id=path.split('/')[4];if(!uuid.test(id))error(404,'未找到学生。');
        await childState(id);
        return decorate(json(await readDailyPractice(db,id,path.split('/')[6])),request);
      }
      if(['/api/admin/learning-overview','/api/parent/learning-overview'].includes(path)&&request.method==='GET') return decorate(json(await learningOverview(db,current,url.searchParams)),request);
      if(/^\/api\/(parent\/children|admin\/students)\/[^/]+\/daily-learning$/.test(path)&&request.method==='GET') {
        const id=path.split('/')[4];if(!uuid.test(id))error(404,'未找到学生。');
        const docs=await childState(id);
        const range=dailyLearningRange(url.searchParams.get('from'),url.searchParams.get('to'),url.searchParams.get('subject'));
        return decorate(json(await dailyLearning(db,id,docs,range)),request);
      }
      if(/^\/api\/(parent\/children|admin\/students)\/[^/]+\/pomodoros$/.test(path)&&request.method==='GET') {
        const id=path.split('/')[4];if(!uuid.test(id))error(404,'未找到学生。');
        await childState(id);
        return decorate(json(await new Pomodoros(db).daily(id,url.searchParams.get('day'),url.searchParams.get('subject'))),request);
      }
      const page = () => { const n = Number(url.searchParams.get('page') ?? 1); if (!Number.isSafeInteger(n) || n < 1 || n > 100000) error(400, '页码无效。'); return n; };
      const rankings=new Rankings(db);
      const rankingResponse=async(id:string)=>{
        const board=url.searchParams.get('board');
        return json(board===null?await rankings.list(id):await rankings.board(id,board,page()));
      };
      if(path==='/api/student/knowledge'&&request.method==='GET') result=json(await new StudentKnowledge(db,current,store).read(url.searchParams.get('unit') ?? '', url.searchParams.get('q') ?? '', url.searchParams.get('topic') ?? ''));
      else if(path==='/api/student/knowledge/notes'&&request.method==='POST') result=json(await new StudentKnowledge(db,current,store).addNote(await body(request,8000)),201);
      else if(path==='/api/student/rankings'&&request.method==='GET') result=await rankingResponse(current.id);
      else if(/^\/api\/(parent\/children|admin\/students)\/[^/]+\/rankings$/.test(path)&&request.method==='GET'){
        const id=path.split('/')[4];if(!uuid.test(id))error(404,'未找到学生。');
        await childState(id);result=await rankingResponse(id);
      }
      else if(/^\/api\/(parent\/children|admin\/students)\/[^/]+\/handwriting$/.test(path)&&request.method==='GET'){
        const id=path.split('/')[4];if(!uuid.test(id))error(404,'未找到学生。');
        const docs=(await childState(id)).filter(d=>handwriting.KEY.test(d.key)&&d.value!==null);
        const key=url.searchParams.get('key');
        if(key!==null){
          if(!handwriting.KEY.test(key))error(400,'手写记录编号无效。');
          const found=docs.find(d=>d.key===key);if(!found)error(404,'未找到手写原稿。');
          const original=JSON.parse(found!.value!);if(!handwriting.validate(original))error(400,'手写原稿无法读取。');
          result=json({key,original});
        }else{
          const rows=docs.flatMap(d=>{try{const original=JSON.parse(d.value!);if(!handwriting.validate(original))return [];return [{key:d.key,unitId:original.unitId,subject:original.subject,title:original.prompt.slice(0,120),pages:original.pages.length,updatedAt:original.updatedAt,grade:original.grades.filter((g:any)=>g.revision===original.revision).at(-1)??null}];}catch{return [];}}).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
          const n=page();result=json({page:n,pageSize:10,total:rows.length,rows:rows.slice((n-1)*10,n*10)});
        }
      }
      else if(/^\/api\/(parent\/children|admin\/students)\/[^/]+\/unit-report$/.test(path)&&request.method==='GET'){
        const id=path.split('/')[4];if(!uuid.test(id))error(404,'未找到学生。');
        result=json(buildUnitReports(await childState(id)));
      }
      else if(path==='/api/admin/leaderboards/rebuild'&&request.method==='POST')result=json(await rankings.rebuild(page()));
      else if (path === '/api/admin/overview' && request.method === 'GET') result = json(await admin.overview());
      else if (path === '/api/admin/trend' && request.method === 'GET') result = json(await admin.trend(days()));
      else if (path === '/api/admin/members' && request.method === 'GET') {
        const q = url.searchParams.get('q') ?? '', role = url.searchParams.get('role') ?? '';
        if (q.length > 40 || !['','Student','Parent','Admin'].includes(role)) error(400, '筛选条件无效。');
        result = json(await admin.members(q, role, page()));
      } else if (/^\/api\/admin\/members\/[^/]+\/role$/.test(path) && request.method === 'POST') {
        const id = path.split('/')[4]; if (!uuid.test(id)) error(404, '未找到会员。');
        const data = await body(request, 1024);
        if ((data.role !== 'Student' && data.role !== 'Parent') || (data.expectedRole !== 'Student' && data.expectedRole !== 'Parent')) error(400, '请选择学生或家长。');
        result = json(await admin.changeRole(id, data.expectedRole as 'Student' | 'Parent', data.role as 'Student' | 'Parent'));
      } else if (/^\/api\/admin\/members\/[^/]+\/children$/.test(path) && request.method === 'POST') {
        const id = path.split('/')[4]; if (!uuid.test(id)) error(404, '未找到家长。');
        const data = await body(request, 1024);
        if (typeof data.studentId !== 'string' || !uuid.test(data.studentId)) error(400, '请选择学生账号。');
        result = json(await admin.addChild(id, data.studentId as string));
      } else if (/^\/api\/admin\/members\/[^/]+\/children\/[^/]+$/.test(path) && request.method === 'DELETE') {
        const id = path.split('/')[4], student = path.split('/')[6];
        if (!uuid.test(id) || !uuid.test(student)) error(404, '未找到亲子绑定。');
        result = json(await admin.removeChild(id, student));
      } else if (/^\/api\/admin\/members\/[^/]+\/password$/.test(path) && request.method === 'POST') {
        const id = path.split('/')[4]; if (!uuid.test(id)) error(404, '未找到会员。');
        const data = await body(request, 4096);
        if (typeof data.newPassword !== 'string' || data.newPassword.length < 8 || data.newPassword.length > 128 || !data.newPassword.trim()) error(400, '请输入 8—128 位且非全空白的新密码。');
        if (data.confirmPassword !== data.newPassword) error(400, '两次输入的新密码不一致。');
        await store.changePassword(id, await passwordHash(data.newPassword as string));
        result = json({changed:true,reauthenticate:id===current.id}, 200, id===current.id?{'Set-Cookie':sessionCookie('',request)}:undefined);
      } else if (/^\/api\/admin\/members\/[^/]+$/.test(path) && request.method === 'GET') {
        const id = path.split('/')[4]; if (!uuid.test(id)) error(404, '未找到会员。');
        result = json(await admin.member(id));
      } else if (/^\/api\/admin\/students\/[^/]+\/report$/.test(path) && request.method === 'GET') {
        const id = path.split('/')[4]; if (!uuid.test(id)) error(404, '未找到学生。');
        result = json(await admin.studentReport(id, days()));
      } else if (path === '/api/admin/redemptions' && request.method === 'GET') {
        const student = url.searchParams.get('student') ?? '', parent = url.searchParams.get('parent') ?? '';
        if ((student && !uuid.test(student)) || (parent && !uuid.test(parent))) error(400, '会员编号无效。');
        result = json(await admin.confirmations(page(), student, parent));
      } else if (/^\/api\/parent\/children\/[^/]+\/(growth|rewards|confirm-redemption)$/.test(path)) {
        const id = path.split('/')[4]; if (!uuid.test(id)) error(404, '未找到学生。');
        if (path.endsWith('/confirm-redemption') && request.method === 'POST') {
          const data = await body(request);
          if (data.confirm !== true || typeof data.documentKey !== 'string' || !data.documentKey.startsWith('growing-unit-rewards-v1:') || !allowedKey(data.documentKey) || typeof data.hash !== 'string' || !/^[a-f0-9]{64}$/.test(data.hash)) error(400, '请核对并确认已实际兑现这笔记录。');
          result = json(await admin.confirm(current.id, id, data.documentKey as string, data.hash as string));
        } else if (request.method === 'GET' && !path.endsWith('/confirm-redemption')) {
          const docs = await childState(id);
          result = json(path.endsWith('/growth') ? await admin.growth(id, days(), await studyReport(db,id,docs)) : await admin.rewards(id, docs));
        } else return decorate(json({ error: '不支持的请求方法。' }, 405), request);
      } else if (path.startsWith("/learn/")) {
        if (!["GET", "HEAD"].includes(request.method)) error(405, "不支持的请求方法。");
        url.pathname = path;
        result = await env.ASSETS.fetch(new Request(url, request));
        if (/\.(?:js|css|woff2?|webp|png|svg)$/.test(path)) return staticAsset(result, request, path, true);
        if (request.method !== "HEAD" && result.ok && result.headers.get("Content-Type")?.includes("text/html")) {
          const html = (await result.text()).replace(/<head\b[^>]*>/i, '$&<script src="/cloud-storage.js?v=20261125-embedded-rewards-1"></script>');
          const headers = new Headers(result.headers); headers.delete("Content-Length"); headers.delete("ETag"); headers.delete("Content-Encoding");
          result = new Response(html, { status: result.status, headers });
        }
      } else if (path === '/api/me/study-profile' && request.method === 'PUT') {
        if (current.role !== 'Student') error(403, '仅学生本人可以修改年级和教材。');
        const expected = request.headers.get('X-Growing-Learning-Account');
        if (expected !== null && expected !== current.id) error(409, '账号已切换，请重新登录后修改教材。');
        const studyProfile = validateStudyProfile(await body(request, 2048));
        await store.saveStudyProfile(current.id, studyProfile);
        result = json({ studyProfile });
      } else if (path === "/api/auth/me" && request.method === "GET") result = json(profile(current));
      else if (path === "/api/auth/logout" && request.method === "POST") { await store.logout(tokenHash); result = new Response(null, { status: 204, headers: { "Set-Cookie": sessionCookie("", request) } }); }
      else if (path === "/api/student/state" && request.method === "GET") result = json(await store.state(current.id));
      else if (path.startsWith("/api/student/state/") && request.method === "PUT") {
        const data = await body(request), key = path.slice("/api/student/state/".length);
        validateDocument(key, data.value, data.revision);
        result = json(await store.save(current.id, key, data.value as string | null, data.revision as number));
      } else if (path === "/api/student/invitations" && request.method === "POST") {
        const code = random(6).toUpperCase(), expiresAt = new Date(Date.now() + 600_000).toISOString();
        await store.invite(current.id, await hash(code), expiresAt); result = json({ code, expiresAt });
      } else if (path === "/api/student/parents" && request.method === "GET") result = json(await store.parents(current.id));
      else if (path.startsWith("/api/student/parents/") && request.method === "DELETE") {
        const id = path.slice("/api/student/parents/".length); if (!uuid.test(id)) error(404, "未找到家长。");
        await store.revoke(current.id, id); result = new Response(null, { status: 204 });
      } else if (path === "/api/parent/children/account" && request.method === "POST") {
        const data = await body(request);
        const name = typeof data.studentUsername === 'string' ? data.studentUsername.trim() : '';
        if (!/^[\p{L}\p{N}_]{2,24}$/u.test(name) || typeof data.studentPassword !== 'string' || data.studentPassword.length < 8 || data.studentPassword.length > 128)
          error(400, '请填写孩子的学生账号和 8—128 位密码。');
        const student = await store.findUser(name.toUpperCase());
        const matched = student ? await verifyPassword(data.studentPassword as string, student.passwordHash) : (await passwordHash(data.studentPassword as string), false);
        if (!student || !matched) error(400, '孩子的账号或密码不正确。');
        if (student!.role !== 'Student' || requiresRoleSelection(student!)) error(400, '请使用已确认学生身份的孩子账号。');
        result = json(await store.bindStudent(current.id, student!.id));
      } else if (path === "/api/parent/children" && request.method === "POST") {
        const data = await body(request), code = typeof data.code === "string" ? data.code.trim().toUpperCase() : "";
        if (!/^[a-f0-9]{12}$/i.test(code)) error(400, "请输入学生提供的 12 位绑定码。");
        result = json(await store.bind(current.id, await hash(code)));
      } else if (path === "/api/parent/children" && request.method === "GET") result = json(await store.children(current.id));
      else if (/^\/api\/parent\/children\/[^/]+\/report$/.test(path) && request.method === "GET") {
        const id = path.split("/")[4]; if (!uuid.test(id)) error(404, "未找到学生。");
        result = json(await studyReport(db,id,await childState(id)));
      } else result = json({ error: "未找到接口。" }, 404);
      return decorate(result, request);
    } catch (e) {
      if (e instanceof HttpError) return decorate(json({ error: e.message, ...e.extra }, e.status), request);
      if(String(e).includes('growing_trial_old_question'))return decorate(json({error:'此单元旧题已退役，请刷新课堂；原稿未被覆盖。'},409),request);
      // Database errors may include SQL/connection details; do not expose or log them.
      const code = (e as { code?: unknown })?.code;
      console.error("Growing request failed", { code: typeof code === "string" && /^[A-Z0-9]{5}$/.test(code) ? code : "INTERNAL" });
      return decorate(json({ error: "服务暂不可用，请稍后重试。" }, 503), request);
    } finally {
      if (db) ctx.waitUntil(db.close().catch(() => undefined));
    }
  };
}
function staticAsset(response: Response, request: Request, path: string, gated: boolean) {
  const result = decorate(response, request);
  if (![200, 304].includes(result.status) || result.headers.has('Set-Cookie') ||
      !/\.(?:js|css|woff2?|webp|png|svg)$/.test(path) ||
      result.headers.get('Content-Type')?.includes('text/html')) return result;
  const version = new URL(request.url).searchParams.get('assetRev') || '';
  const stamped = /^\/[\w.-]+\.(js|css)$/.test(path) && /^[a-f0-9]{20}$/.test(version);
  // Revalidate protected files through the authenticated route on every reuse.
  result.headers.set('Cache-Control', gated ? 'private, no-cache' :
    stamped ? 'public, max-age=31536000, immutable' : 'public, no-cache');
  return result;
}
function decorate(response: Response, request: Request, preserveCache = false) {
  const headers = new Headers(response.headers);
  if (!preserveCache) headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff"); headers.set("Referrer-Policy", "same-origin");
  if (new URL(request.url).protocol === "https:") headers.set("Strict-Transport-Security", "max-age=31536000");
  if (request.headers.get("Origin") === nativeOrigin) {
    headers.set("Access-Control-Allow-Origin", nativeOrigin);
    headers.set("Access-Control-Allow-Headers", "Content-Type,Authorization,X-Growing-Client,X-Duck-Client,X-Growing-Learning-Account");
    headers.set("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    headers.append("Vary", "Origin");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
export default { fetch: createHandler() };
