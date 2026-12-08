import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {connect,type Database} from '../src/database';
import {publishItems,retryingSend} from '../../scripts/media-release.mjs';
import {digest,checkedFile,embedLesson,collect} from '../../scripts/media-release-plan.mjs';
import {lessonMedia} from '../src/lesson-media';
import {mediaRelease} from '../src/media-releases';
import {HttpError} from '../src/database';
import {createHandler,type Env} from '../src/index';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const temp=fs.mkdtempSync(path.join(root,'.nmai/tmp/media-publisher-test-'));
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:'export default {fetch(){return new Response("ok")}}',compatibilityDate:'2026-10-22',d1Databases:['DB'],r2Buckets:['MEDIA']}));
let db:Database,bucket:R2Bucket;
const credential='b'.repeat(64);
async function send(url:string,init:RequestInit={}){
 const pathname='/api/media-releases'+url;
 try{return await mediaRelease(new Request('https://test.local'+pathname,{...init,headers:{...init.headers,Authorization:'Bearer '+credential,'X-Growing-Client':'1'}}),pathname,db,{RESOURCE_FILES:bucket,MEDIA_PUBLISH_TOKEN:credential});}
 catch(e){if(e instanceof HttpError)return Response.json({error:e.message},{status:e.status});throw e;}
}
before(async()=>{
 db=connect(await mf.getD1Database('DB'));bucket=await mf.getR2Bucket('MEDIA') as any;
 for(const name of ['0029_question_media.sql','0030_physics_lesson_media.sql','0031_physics_question_media.sql']){
  for(const sql of fs.readFileSync(path.join(root,'growing/cloudflare/migrations',name),'utf8').replace(/^\s*--.*$/gm,'').split(';').filter(s=>s.trim()))await db.query(sql);
 }
});
after(async()=>{await mf.dispose();fs.rmSync(temp,{recursive:true,force:true});});
const bytes=Buffer.from('<!doctype html><html><head></head><body>verified media</body></html>');
const meta={sha256:digest(bytes),sizeBytes:bytes.length};
fs.writeFileSync(path.join(temp,'media.html'),bytes);
const file={path:'media.html',...meta};
function math(id:string){return {type:'math-question',key:['math-question','math-8a-01',id,'video'],manifest:{identity:{questionId:id,unitId:'math-8a-01',contentHash:'a'.repeat(64)},mode:'video',title:'test',reason:'test',mime:'text/html',...meta},files:{file}};}
function physics(kind:string){return {type:'physics',key:['physics-'+kind,'physics-8a-01',kind],manifest:{...(kind==='question'?{kind}:{}),unitId:'physics-8a-01',nodeId:'phy-echo',question:{id:kind,prompt:'test',type:'choice',options:['a','b'],answer:0},...(kind==='question'?{}:{concept:meta}),solution:meta},files:kind==='question'?{solution:file}:{concept:file,solution:file}};}
test('four media categories publish to real isolated D1/R2 and rerun without uploading',async()=>{
 const plan={items:[math('first'),physics('lesson'),physics('question'),{type:'math-lesson',key:['math-lesson','math-8a-01','node'],manifest:{mediaId:meta.sha256},files:{concept:file}}]};
 const receipts:any={};const report=await publishItems(temp,plan,send,receipts);
 assert.equal(report.uploaded,4);assert.equal(Object.keys(receipts).length,4);
 const again=await publishItems(temp,plan,send,receipts);assert.equal(again.uploaded,0);assert.equal(again.reused,4);
 assert.equal((await db.query<any>("SELECT COUNT(*) AS n FROM GrowingQuestionMedia WHERE Status='ready'"))[0].n,1);
 assert.equal((await db.query<any>('SELECT COUNT(*) AS n FROM GrowingPhysicsMedia WHERE Ready=1'))[0].n,2);
 const response=await lessonMedia(meta.sha256,bucket);assert.equal(await response.text(),bytes.toString());assert.match(response.headers.get('Cache-Control')!,/private/);
 await assert.rejects(()=>lessonMedia('../question-media/first',bucket));
});
test('read-back failure leaves draft unpublished; rerun resumes existing upload',async()=>{
 const plan={items:[math('retry')]};
 const broken=async(url:string,init:RequestInit={})=>url.endsWith('/file')&&!init.method?new Response(null,{status:503}):send(url,init);
 await assert.rejects(()=>publishItems(temp,plan,broken),/read-back failed/);
 assert.equal((await db.query<any>("SELECT Status AS status FROM GrowingQuestionMedia WHERE QuestionId='retry'"))[0].status,'uploaded');
 const report=await publishItems(temp,plan,send);assert.equal(report.reused,1);
 assert.equal((await db.query<any>("SELECT Status AS status FROM GrowingQuestionMedia WHERE QuestionId='retry'"))[0].status,'ready');
});
test('fast publication records only successful items for queue retry and never reads media back',async()=>{
 const completed:string[]=[];
 const guarded=async(url:string,init:RequestInit={})=>{
  if(url.endsWith('/file')&&!init.method)assert.fail('fast publish must not download media');
  if(url==='/math'&&JSON.parse(String(init.body)).identity.questionId==='queue-fail')return new Response(null,{status:503});
  return send(url,init);
 };
 await assert.rejects(()=>publishItems(temp,{items:[math('queue-ok'),math('queue-fail')]},guarded,{},()=>{},true,item=>completed.push(item.key[2])),/503/);
 assert.deepEqual(completed,['queue-ok']);
 const report=await publishItems(temp,{items:[math('queue-fail')]},send,{},()=>{},true,item=>completed.push(item.key[2]));
 assert.equal(report.uploaded,1);assert.deepEqual(completed,['queue-ok','queue-fail']);
});
test('changed local bytes stop before creating any row; path escapes rejected',async()=>{
 const item=math('bad');item.files.file={...file,sha256:'f'.repeat(64)};
 await assert.rejects(()=>publishItems(temp,{items:[item]},send),/hash mismatch/);
 assert.equal((await db.query<any>("SELECT COUNT(*) AS n FROM GrowingQuestionMedia WHERE QuestionId='bad'"))[0].n,0);
 assert.throws(()=>checkedFile(temp,path.join(root,'growing/package.json'),meta));
});

test('transport retries recover a committed upload and interrupted read-back without duplicate rows',async()=>{
 let lostUpload=true,lostRead=true;const delays:number[]=[];
 const flaky=retryingSend(async(url,init={})=>{
  const response=await send(url,init);
  if(init.method==='PUT'&&lostUpload){lostUpload=false;await response.arrayBuffer();throw new TypeError('fetch failed');}
  if(url.endsWith('/file')&&!init.method&&lostRead){
   lostRead=false;await response.arrayBuffer();
   return new Response(new ReadableStream({start(controller){controller.error(new TypeError('terminated'));}}));
  }
  return response;
 },async ms=>{delays.push(ms);});
 const receipts:any={};await publishItems(temp,{items:[math('transport-retry')]},flaky,receipts);
 assert.deepEqual(delays,[2000,2000]);assert.equal(Object.keys(receipts).length,1);
 const rows=await db.query<any>("SELECT Status AS status FROM GrowingQuestionMedia WHERE QuestionId='transport-retry'");
 assert.equal(rows.length,1);assert.equal(rows[0].status,'ready');
});

test('transport retries are bounded and permanent HTTP errors are returned immediately',async()=>{
 let calls=0;const delays:number[]=[];
 const unavailable=retryingSend(async()=>{calls++;throw new TypeError('fetch failed');},async ms=>{delays.push(ms);});
 await assert.rejects(()=>unavailable('/status'),/after 4 attempts/);
 assert.equal(calls,4);assert.deepEqual(delays,[2000,4000,8000]);
 for(const status of [401,403,409]){
  calls=0;
  const denied=retryingSend(async()=>{calls++;return new Response(null,{status});},async()=>{assert.fail('must not retry');});
  assert.equal((await denied('/math')).status,status);assert.equal(calls,1);
 }
 calls=0;
 const temporary=retryingSend(async()=>new Response('ok',{status:++calls===1?503:200}),async()=>{});
 assert.equal(await (await temporary('/status')).text(),'ok');assert.equal(calls,2);
});
test('a remotely disabled item is not silently re-enabled by release',async()=>{
 const plan={items:[math('disabled')]};await publishItems(temp,plan,send);
 await db.query("UPDATE GrowingQuestionMedia SET Status='disabled' WHERE QuestionId='disabled'");
 await assert.rejects(()=>publishItems(temp,plan,send),/disabled remotely/);
 assert.equal((await db.query<any>("SELECT Status AS status FROM GrowingQuestionMedia WHERE QuestionId='disabled'"))[0].status,'disabled');
});
test('release credential cannot manage accounts or import private student media',async()=>{
 const url='/api/media-releases/status';
 await assert.rejects(()=>mediaRelease(new Request('https://test.local'+url,{headers:{Authorization:'Bearer wrong','X-Growing-Client':'1'}}),url,db,{RESOURCE_FILES:bucket,MEDIA_PUBLISH_TOKEN:credential}),e=>e instanceof HttpError&&e.status===401);
 const privateItem=math('private');Object.assign(privateItem.manifest.identity,{studentId:'20000000-0000-4000-8000-000000000001'});
 assert.equal((await send('/math',{method:'POST',body:JSON.stringify(privateItem.manifest)})).status,403);
 assert.equal((await send('/users',{method:'POST',body:'{}'})).status,404);
 const handler=createHandler(()=>db),env={RESOURCE_FILES:bucket,MEDIA_PUBLISH_TOKEN:credential} as Env;
 const denied=await handler(new Request('https://test.local/api/lesson-media/'+meta.sha256),env,{waitUntil(){}});
 assert.equal(denied.status,401);
 const status=await handler(new Request('https://test.local/api/media-releases/status',{headers:{Authorization:'Bearer '+credential,'X-Growing-Client':'1'}}),env,{waitUntil(){}});
 assert.equal(status.status,200);
});
test('unverified concepts do not enter generated catalogs',async()=>{
 const dir=path.join(temp,'数学/知识点视频/math-8a-01');fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify({unitId:'math-8a-01',status:'draft',lessons:[{id:'draft',file:'missing.html'}]}));
 const plan=await collect(temp);assert.equal(plan.items.length,0);assert.equal(plan.skipped[0].reason,'not-verified');
 const embedded=embedLesson(bytes.toString(),{id:'test'},'v1');assert.match(embedded,/math-lesson-embed/);assert.match(embedded,/e.source!==parent/);
});
