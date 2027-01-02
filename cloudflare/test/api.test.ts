import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { createHandler, type Env } from "../src/index";
import { connect, type Database, Store, nowSql } from "../src/database";
import { hash, passwordHash, verifyPassword } from "../src/auth";
import { rankingStatements } from '../src/rankings';
import { Administration } from '../src/administration';
import rankingRules from '../src/ranking-rules.json';
import diagnosis from '../../app/src/main/assets/web/app-design/diagnosis-engine.js';
import diagnosisRules from '../src/diagnosis-rules.json';
import sentenceRules from '../src/english-sentence-rules.json';
import englishRules from '../src/english-rules.json';
import handwritingCore from '../../app/src/main/assets/web/app-design/handwriting-core.js';
import thermalSource from '../../app/src/main/assets/web/app-design/thermal-source-bank.js';

const mf = new Miniflare(convertV4MiniflareOptions({ modules: true, script: 'export default {fetch(){return new Response("ok")}}', compatibilityDate: '2026-10-22', d1Databases: ['DB'] }));
let db: Database;
let aiMode = 'ok', aiRequests: {url:string;headers:Headers;data:any}[] = [];
let handwrittenOutput:any={needsReview:false,score:65,parts:[15,20,20,10],feedback:'第1页第2步忽略了符号，请订正。',corrections:[{location:'第1页第2步',issue:'通分时漏了负号',correction:'括号前的减号应分配到括号内各项'}],knowledge:[{nodeId:'add',score:45,feedback:'第2步通分时应保留减号'}]};
let originalReview:any={needsReview:false,verdict:'partial',feedback:'第（1）问正确，第（2）问推理依据不足。',corrections:[{location:'第（2）问第3步',original:'由两角相等得两三角形全等',issue:'两个角相等只能说明对应角相等，缺少对应边条件。',correction:'先证明对应边相等，再使用ASA判定。'}],answerAnnotations:[{page:1,x:.1,y:.2,width:.5,height:.1,kind:'incorrect',comment:'此处缺少对应边条件。'}]};
let paperOutput:any={format:'math-text-v1',title:'混合试卷',warnings:['第2页有图形，请核对原图'],questions:[
  {number:'1',text:String.raw`计算 \(\frac{x^{2}-1}{x-1}\)，其中 \(x\ne1\)。`,answer:'',unitId:'math-8b-10',confidence:.98,reason:'分式化简',uncertain:[],pages:[1]},
  {number:'2',text:'图中给定条件【不清楚】',answer:'',unitId:'invented-unit',confidence:.99,reason:'不能匹配',uncertain:['图中条件需核对'],pages:[2]},
  {number:'3',text:'Read about friendship.',answer:'',unitId:'english-8a-01',confidence:.5,reason:'仅凭主题不能确定',uncertain:[],pages:[2]},
]};
let formatOutput:any={format:'math-text-v1',text:String.raw`计算 \(\frac{x^{2}-1}{x-1}\)。`,answer:'',uncertain:[]};
let formatHook:(()=>Promise<void>)|undefined;
const handler = createHandler(() => db, (async (url: string | URL | Request, options?: RequestInit) => {
  aiRequests.push({url:String(url),headers:new Headers(options?.headers),data:JSON.parse(options?.body as string)});
  if(aiMode==='network')throw Error('upstream-private-details');
  if(aiMode==='failure')return new Response('upstream-private-details',{status:401});
  if(aiMode==='forbidden')return new Response('upstream-private-details',{status:403});
  if(aiMode==='invalid')return Response.json({not:'a completion'});
  if(aiMode==='large')return new Response('x'.repeat(256001));
  if(aiMode==='format'){const hook=formatHook;formatHook=undefined;if(hook)await hook();return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(formatOutput)}}]});}
  if(aiMode==='paper')return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(paperOutput)}}]});
  if(aiMode==='handwritten')return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(handwrittenOutput)}}]});
  if(aiMode==='original-review')return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(originalReview)}}]});
  const content=aiMode==='bad-recognition'?'{"text":"","uncertain":[]}':'{"text":"第1页：x=2","uncertain":[]}';
  return Response.json({choices:[{finish_reason:aiMode==='truncated'?'length':'stop',message:{content:aiMode==='empty'?'':content,reasoning_content:'private reasoning'}}],private:'must-not-return'});
}) as typeof fetch);
const pg = { query: async <T = Record<string, any>>(sql: string, params: unknown[] = []) => ({ rows: await db.query<T>(sql, params) }) };
let limited = false;
let aiLimited = false;
const env = {
  ASSETS: { fetch: async (request: Request) => {
    const path = new URL(request.url).pathname;
    try {
      const file = await readFile(new URL("../public" + path, import.meta.url));
      return new Response(new Uint8Array(file), { headers: { "Content-Type": path.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript" } });
    } catch { return new Response("Not found", { status: 404 }); }
  } },
  AUTH_LIMITER: { limit: async () => ({ success: !limited }) },
  AI_LIMITER: { limit: async () => ({ success: !aiLimited }) },
  HANDWRITING_VISION_MODELS: JSON.stringify([{name:'test-vision',model:'test-vision',endpoint:'https://vision.test/v1',apiKey:'server-only-test-secret'}]),
} as unknown as Env;
const context = { waitUntil: (_promise: Promise<unknown>) => {} };
let counter = 0;
const password = "Test-Only-1987!";

test('thermal originals persist through the real state API and reject invalid version or source ID',async()=>{
 const student=await register(),bank=thermalSource.bank('physics-8a-04');
 assert.ok(bank);const q=bank.questions.find(q=>q.type==='solution');assert.ok(q);
 const doc={...handwritingCore.create('physics',bank.unit,q.prompt),bankRevision:bank.revision,sourceQuestionId:q.id,practiceAttempt:'application:'+q.topic};
 const key='growing-handwriting-v1:'+crypto.randomUUID();
 const saved=await call('/api/student/state/'+key,'PUT',{revision:0,value:JSON.stringify(doc)},student.token);assert.equal(saved.status,200,await saved.text());
 for(const patch of [{bankRevision:'jnh-thermal-20261201-v2'},{unitId:'physics-8a-01'},{sourceQuestionId:'jnhthermal-170697-999'}]){
  const response=await call('/api/student/state/growing-handwriting-v1:'+crypto.randomUUID(),'PUT',{revision:0,value:JSON.stringify({...doc,...patch})},student.token);assert.equal(response.status,400,await response.text());
 }
});

test('mixed solution blanks persist with originals and reject illegal sources through the state API',async()=>{
 const student=await register(),bank=thermalSource.bank('physics-8a-04');
 assert.ok(bank);const q=bank.questions.find(q=>q.type==='solution');assert.ok(q);
 const doc={...handwritingCore.create('physics',bank.unit,q.prompt),bankRevision:bank.revision,sourceQuestionId:q.id,practiceAttempt:'application:'+q.topic,blankText:'x'.repeat(6000),pages:[[{tool:'pen',width:4,points:[[20,40,.5]]}],[]],photos:[null,'data:image/jpeg;base64,/9j/AAAA']};
 const key=handwritingCore.PREFIX+crypto.randomUUID(),path='/api/student/state/'+key;
 let response=await call(path,'PUT',{revision:0,value:JSON.stringify(doc)},student.token);assert.equal(response.status,200,await response.clone().text());
 const saved=await response.json() as any;
 let state=await (await call('/api/student/state','GET',undefined,student.token)).json() as any[];
 assert.deepEqual(JSON.parse(state.find(d=>d.key===key).value),doc);
 const cleared={...doc,blankText:'',revision:doc.revision+1};
 response=await call(path,'PUT',{revision:saved.revision,value:JSON.stringify(cleared)},student.token);assert.equal(response.status,200,await response.clone().text());
 state=await (await call('/api/student/state','GET',undefined,student.token)).json() as any[];
 assert.deepEqual(JSON.parse(state.find(d=>d.key===key).value),cleared);
 for(const patch of [{blankText:'x'.repeat(6001)},{blankText:null},{blankText:7},{sourceQuestionId:'unknown'},{bankRevision:'forged'},{practiceAttempt:''},{mode:'essay'},{subject:'english',unitId:'english-8a-01'}]){
  response=await call('/api/student/state/'+handwritingCore.PREFIX+crypto.randomUUID(),'PUT',{revision:0,value:JSON.stringify({...doc,...patch})},student.token);assert.equal(response.status,400,await response.text());
 }
 const unsourced={...handwritingCore.create('math','math-8a-01'),blankText:'2'};
 response=await call('/api/student/state/'+handwritingCore.PREFIX+crypto.randomUUID(),'PUT',{revision:0,value:JSON.stringify(unsourced)},student.token);assert.equal(response.status,400,await response.text());
});

test('unit chat persists images and drafts per student and unit; rejects malformed documents and stale revisions',async()=>{
 const a=await register(),b=await register();
 const at=Date.now(),id=crypto.randomUUID(),image={id:crypto.randomUUID(),name:'question.jpg',data:'data:image/jpeg;base64,YQ=='};
 const turn={version:1,id,at,question:'图片问题',images:[image],answer:'解释',context:'课堂',status:'done',error:''};
 for(const unit of ['math-8a-04','physics-8a-04','english-8a-04']){
  const key='growing-unit-chat-v1:'+unit+':'+at+'-'+id;
  const response=await call('/api/student/state/'+key,'PUT',{revision:0,value:JSON.stringify(turn)},a.token);
  assert.equal(response.status,200,await response.clone().text());
  const conflict=await call('/api/student/state/'+key,'PUT',{revision:0,value:JSON.stringify({...turn,answer:'stale'})},a.token);assert.equal(conflict.status,409);
 }
 const draftKey='growing-unit-chat-v1:english-8a-04:draft';
 assert.equal((await call('/api/student/state/'+draftKey,'PUT',{revision:0,value:JSON.stringify({id,at,text:'未发送',images:[image]})},a.token)).status,200);
 const rows=await (await call('/api/student/state','GET',undefined,a.token)).json() as any[];
 assert.equal(rows.filter(row=>row.key.startsWith('growing-unit-chat-v1:')).length,4);
 assert.equal(JSON.parse(rows.find(row=>row.key===draftKey).value).images[0].data,image.data);
 const other=await (await call('/api/student/state','GET',undefined,b.token)).json() as any[];assert.equal(other.some(row=>row.key.startsWith('growing-unit-chat-v1:')),false);
 for(const patch of [{images:[{...image,data:'https://tracker.test/a'}]},{images:Array(5).fill(image)},{question:'a'.repeat(8001)},{status:'fake'}]){
  const uid=crypto.randomUUID(),key='growing-unit-chat-v1:math-8a-04:'+at+'-'+uid;
  assert.equal((await call('/api/student/state/'+key,'PUT',{revision:0,value:JSON.stringify({...turn,...patch,id:uid})},a.token)).status,400);
 }
});

test('English source practice persists through state API and stays student scoped',async()=>{
 const a=await register(),b=await register(),key='growing-english-source-lessons-v1';
 const value=JSON.stringify({version:1,topics:{},sourcePractice:{'english-8a-07':{revision:'jnh-20261202-v1',review:{version:1,questions:{}},scopes:{all:{answers:{'conjunction-1':'but'}}}}}});
 const saved=await call('/api/student/state/'+key,'PUT',{revision:0,value},a.token);
 assert.equal(saved.status,200,await saved.text());
 const state=await (await call('/api/student/state','GET',undefined,a.token)).json() as any[];
 assert.equal(state.find(d=>d.key===key)?.value,value);
 const other=await (await call('/api/student/state','GET',undefined,b.token)).json() as any[];
 assert.equal(other.some(d=>d.key===key),false);
 assert.equal((await call('/api/student/state/'+key+'-other','PUT',{revision:0,value},a.token)).status,400);
});

test('source course replacement atomically retires only its old documents and blocks stale restoration',async()=>{
 const s=await register(),store=new Store(db),unit='math-8a-04',key='growing-math-lessons-v1';
 const oldKey='growing-handwriting-v1:'+crypto.randomUUID(),otherKey='growing-handwriting-v1:'+crypto.randomUUID();
 await store.save(s.user.id,key,JSON.stringify({version:1,topics:{coordinates:{old:true},pythagoras:{draft:'keep'}}}),0);
 await store.save(s.user.id,oldKey,JSON.stringify({subject:'math',unitId:unit}),0);
 await store.save(s.user.id,otherKey,JSON.stringify({subject:'math',unitId:'math-8a-03'}),0);
 await store.save(s.user.id,'growing-diagnosis-v1:'+unit,JSON.stringify({old:true}),0);
 const next={version:1,topics:{pythagoras:{draft:'keep'}},sourcePractice:{[unit]:{revision:'word-20261130-v1',review:{version:1,questions:{}},scopes:{}}}};
 const saved=await store.save(s.user.id,key,JSON.stringify(next),1),state=await store.state(s.user.id);
 assert.equal(state.find(d=>d.key===oldKey)?.value,null);assert.equal(state.find(d=>d.key==='growing-diagnosis-v1:'+unit)?.value,null);
 assert.ok(state.find(d=>d.key===otherKey)?.value);assert.equal(JSON.parse(saved.value!).topics.pythagoras.draft,'keep');
 await assert.rejects(store.save(s.user.id,key,JSON.stringify({version:1,topics:{coordinates:{old:true}}}),saved.revision),/旧成绩/);
 await assert.rejects(store.save(s.user.id,oldKey,JSON.stringify({subject:'math',unitId:unit}),2),/旧版题目/);
 assert.equal((await store.state(s.user.id)).find(d=>d.key===key)?.revision,saved.revision);
});
test('personal knowledge and notes are student-scoped; no client id can select another student',async()=>{
  const a=await register(),b=await register(),p=await register('Parent');
  assert.equal((await call('/api/student/knowledge')).status,401);
  assert.equal((await call('/api/student/knowledge','GET',undefined,p.token)).status,403);
  const value=JSON.stringify({version:1,topics:{'tri-lines':{attempts:[{score:4,feedback:'personal-gap-A',criticalErrors:[],at:'2026-10-31T00:00:00Z'}],bestQuiz:0}}});
  assert.equal((await call('/api/student/state/growing-math-lessons-v1','PUT',{value,revision:0},a.token)).status,200);
  let response=await call('/api/student/knowledge?unit=math-8a-01','GET',undefined,a.token);
  let data=await response.json() as any;assert.equal(response.status,200);assert.equal(data.student.id,a.user.id);assert.equal(data.topics.find((t:any)=>t.id==='tri-lines').status,'weak');
  response=await call('/api/student/knowledge?studentId='+a.user.id,'GET',undefined,b.token);data=await response.json() as any;
  assert.equal(data.student.id,b.user.id);assert.equal(data.counts.weak,0);assert.ok(!JSON.stringify(data).includes('personal-gap-A'));
  response=await call('/api/student/knowledge/notes','POST',{unitId:'math-8a-01',text:'note-only-A'},a.token);assert.equal(response.status,201);
  const questions=JSON.parse(await readFile(new URL('../src/math-wrong-question-rules.json',import.meta.url),'utf8'));
  for(const correct of [false,false,true])assert.equal((await call('/api/question-bank/attempts','POST',{studentId:a.user.id,attemptId:crypto.randomUUID(),kind:'math',questionId:questions[0].id,correct},a.token)).status,200);
  response=await call('/api/student/knowledge','GET',undefined,a.token);data=await response.json() as any;assert.equal(data.notes[0].text,'note-only-A');
  assert.equal(data.wrongQuestions.length,1);assert.equal(data.wrongQuestions[0].wrongCount,2);assert.equal(data.wrongQuestions[0].status,'latest-correct');assert.ok(!JSON.stringify(data.reminders).includes(questions[0].title));
  response=await call('/api/student/knowledge','GET',undefined,b.token);assert.ok(!(await response.text()).includes('note-only-A'));
  assert.equal((await call('/api/student/knowledge/notes','POST',{studentId:b.user.id,unitId:'math-8a-01',text:'injected'},a.token)).status,400);
  assert.equal((await call('/api/student/knowledge/notes','POST',{unitId:'unknown',text:'x'},a.token)).status,400);
  assert.equal((await call('/api/student/knowledge/notes','POST',{unitId:'math-8a-01',text:'x'.repeat(1201)},a.token)).status,400);
  assert.equal((await call('/api/student/knowledge/notes','POST',{unitId:'math-8a-01',text:'x'},p.token)).status,403);
});
test('knowledge mistake focus combines owned paper mistakes and original feedback for the current topic only',async()=>{
  const a=await register(),b=await register(),paper=crypto.randomUUID(),question=crypto.randomUUID(),at='2026-10-31T10:00:00Z';
  await db.query('INSERT INTO "GrowingQuestionPapers" ("Id","StudentId","RequestId","Fingerprint","Title","Warnings","CreatedAt") VALUES (?1,?2,?3,?3,?4,?5,?6)',[paper,a.user.id,crypto.randomUUID(),'期中复习卷A','[]',at]);
  await db.query('INSERT INTO "GrowingPhotoQuestions" ("Id","PaperId","Number","Text","Answer","UnitId","Reason","Uncertain","Pages","Format") VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)',[question,paper,'7','中线连接顶点与对边中点','PRIVATE_REFERENCE_ANSWER','math-8a-01','这是归类理由，不能当成错因','[]','[1]','math-text-v1']);
  assert.equal((await call('/api/question-bank/attempts','POST',{studentId:a.user.id,attemptId:crypto.randomUUID(),kind:'photo',questionId:question,correct:false},a.token)).status,200);
  const work={version:1,subject:'math',unitId:'math-8a-01',mode:'solution',prompt:'画中线并说明条件',pages:[[{tool:'pen',width:4,points:[[10,10,.5]]}]],revision:1,recognition:null,
    grades:[{source:'handwriting',revision:1,at,needsReview:false,score:65,parts:[15,20,20,10],feedback:'需要订正作图条件',corrections:[{location:'第1页第2步',issue:'中点当成垂足',correction:'标出对边中点'}],knowledge:[{nodeId:'tri-lines',score:40,feedback:'个人批改A：第2步把中点当成垂足，中线不一定垂直。'}]}],updatedAt:at};
  assert.equal((await call('/api/student/state/growing-handwriting-v1:'+crypto.randomUUID(),'PUT',{revision:0,value:JSON.stringify(work)},a.token)).status,200);
  let data=await (await call('/api/student/knowledge?unit=math-8a-01&topic=tri-lines','GET',undefined,a.token)).json() as any;
  assert.equal(data.context.mistakeFocus.length,2);
  const photo=data.context.mistakeFocus.find((m:any)=>m.source==='paper-question'),written=data.context.mistakeFocus.find((m:any)=>m.source==='written-work');
  assert.equal(photo.paperTitle,'期中复习卷A');assert.equal(photo.questionNumber,'7');assert.equal(photo.cause,null);assert.match(written.cause,/个人批改A/);
  assert.ok(!JSON.stringify(data.context).includes('PRIVATE_REFERENCE_ANSWER'));assert.ok(!JSON.stringify(data.context).includes('这是归类理由'));assert.ok(!JSON.stringify(data.context).includes('"points"'));
  data=await (await call('/api/student/knowledge?unit=math-8a-01&topic=equilateral','GET',undefined,a.token)).json() as any;assert.equal(data.context.mistakeFocus.length,0);
  data=await (await call('/api/student/knowledge?unit=math-8a-01&topic=tri-lines&studentId='+a.user.id,'GET',undefined,b.token)).json() as any;
  assert.equal(data.context.mistakeFocus.length,0);assert.ok(!JSON.stringify(data).includes('个人批改A'));assert.ok(!JSON.stringify(data).includes('期中复习卷A'));
});
async function call(path: string, method = "GET", data?: unknown, token?: string, extra: Record<string, string> = {}) {
  const request = new Request("https://learn.test" + path, { method, headers: { "X-Growing-Client": "1", "CF-Connecting-IP": "192.0.2.1", "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}), ...extra }, ...(data === undefined ? {} : { body: JSON.stringify(data) }) });
  return handler(request, env, context);
}
async function register(role = "Student") {
  const name = "user_" + ++counter;
  const response = await call("/api/auth/register", "POST", { username: name, displayName: name, role, password });
  assert.equal(response.status, 200, await response.clone().text());
  return { ...await response.json() as any, name, response };
}
test('legacy realtime config requests upgrade; managed signalling rejects unconfigured or limited calls without forwarding credentials',async()=>{
  assert.equal((await call('/api/realtime/config')).status,401);
  const account=await register();
  assert.equal((await call('/api/realtime/config','GET',undefined,account.token)).status,410);
  let forwarded=false;
  const proxy=createHandler(()=>db,(async(url,options)=>{
    forwarded=true;assert.equal(new Headers(options?.headers).get('Authorization'),'Bearer test-qwen-session-key');assert.equal(options?.body,'v=0\r\noffer');
    return new Response('v=0\r\nanswer');
  }) as typeof fetch);
  const request=()=>new Request('https://learn.test/api/realtime/connect',{method:'POST',headers:{'Content-Type':'application/json','X-Growing-Client':'1','X-Duck-Client':'1',Authorization:'Bearer '+account.token,Origin:'https://appassets.androidplatform.net'},body:JSON.stringify({apiKey:'test-qwen-session-key',sdp:'v=0\r\noffer',voice:'Tina'})});
  const response=await proxy(request(),env,context);assert.equal(response.status,503);assert.equal(forwarded,false);assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://appassets.androidplatform.net');assert.match(await response.text(),/配置|启用/);
  const limitedEnv={...env,AI_LIMITER:{limit:async()=>({success:false})}};forwarded=false;assert.equal((await proxy(request(),limitedEnv,context)).status,429);assert.equal(forwarded,false);
});
const invite = async (token: string) => (await (await call("/api/student/invitations", "POST", undefined, token)).json() as any).code;
before(async () => {
  db = connect(await mf.getD1Database('DB') as unknown as D1Database);
  const sql = await readFile(new URL('../migrations/0001_initial.sql', import.meta.url), 'utf8');
  const statements = sql.replace(/--[^\n]*/g,'').split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql}));
  await db.batch(statements); await db.batch(statements);
  const rankings=await readFile(new URL('../migrations/0003_rankings.sql',import.meta.url),'utf8');
  await db.batch(rankings.replace(/--[^\n]*/g,'').split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql})));
  const diagnosisMigration=await readFile(new URL('../migrations/0004_diagnosis_rankings.sql',import.meta.url),'utf8');
  const fixture=crypto.randomUUID();
  await db.query(`INSERT INTO "GrowingUsers" ("Id","Username","NormalizedName","DisplayName","Role","PasswordHash","CreatedAt") VALUES (?1,?2,?2,'migration','Student','test-only',${nowSql})`,[fixture,'migration_'+fixture.slice(0,8)]);
  await db.query(`INSERT INTO "GrowingDocuments" ("StudentId","Key","Value","Revision","UpdatedAt") VALUES (?1,'growing-math-lessons-v1','{"preserved":true}',1,${nowSql})`,[fixture]);
  await db.query(`INSERT INTO "GrowingRankings" ("StudentId","BoardId","Kind","Subject","Term","Title","ConceptDone","ConceptTotal","TestDone","TestTotal","Score","UpdatedAt") VALUES (?1,'math-8a-01','unit','math','upper','migration',6,12,12,12,8500,${nowSql})`,[fixture]);
  await db.batch(diagnosisMigration.replace(/--[^\n]*/g,'').split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql})));
  const [migrated]=await db.query<any>('SELECT * FROM "GrowingRankings" WHERE "StudentId"=?1',[fixture]);
  assert.equal(migrated.Score,5500);assert.equal(migrated.DiagnosisDone,0);assert.equal(migrated.DiagnosisTotal,12);
  assert.equal((await db.query<any>('SELECT "Value" FROM "GrowingDocuments" WHERE "StudentId"=?1',[fixture]))[0].Value,'{"preserved":true}');
  const roleMigration=await readFile(new URL('../migrations/0005_role_confirmation.sql',import.meta.url),'utf8');
  await db.batch(roleMigration.replace(/--[^\n]*/g,'').split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql})));
  const studyMigration=await readFile(new URL('../migrations/0038_study_profile.sql',import.meta.url),'utf8');
  await db.batch(studyMigration.replace(/--[^\n]*/g,'').split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql})));
  const [legacyProfile] = await db.query('SELECT "StudyProfile" FROM "GrowingUsers" WHERE "Id"=?1', [fixture]);
  assert.equal(legacyProfile.StudyProfile, null);
  const [legacyRole]=await db.query<any>('SELECT "Role", "RoleConfirmed" FROM "GrowingUsers" WHERE "Id"=?1',[fixture]);
  assert.equal(legacyRole.Role,'Student');assert.equal(legacyRole.RoleConfirmed,0);
  assert.equal((await db.query<any>('SELECT "Value" FROM "GrowingDocuments" WHERE "StudentId"=?1',[fixture]))[0].Value,'{"preserved":true}');
  await db.batch(['GrowingRankings','GrowingDocuments'].map(table=>({sql:`DELETE FROM "${table}" WHERE "StudentId"=?1`,params:[fixture]})));
  await db.query('DELETE FROM "GrowingUsers" WHERE "Id"=?1',[fixture]);
  const photoMigration=await readFile(new URL('../migrations/0007_photo_question_bank.sql',import.meta.url),'utf8');
  const photoStatements=photoMigration.split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql}));
  await db.batch(photoStatements);await db.batch(photoStatements);
  const timeMigration=await readFile(new URL('../migrations/0008_study_time.sql',import.meta.url),'utf8');
  const timeStatements=timeMigration.split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql}));
  await db.batch(timeStatements);await db.batch(timeStatements);
  const attemptMigration=await readFile(new URL('../migrations/0009_question_attempts.sql',import.meta.url),'utf8');
  const attemptStatements=attemptMigration.split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql}));
  await db.batch(attemptStatements);await db.batch(attemptStatements);
  const mathMigration=await readFile(new URL('../migrations/0010_math_question_format.sql',import.meta.url),'utf8');
  await db.batch(mathMigration.split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql})));
  const reviewMigration=await readFile(new URL('../migrations/0011_photo_review.sql',import.meta.url),'utf8');
  await db.batch(reviewMigration.split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql})));
  const figureMigration=await readFile(new URL('../migrations/0012_question_figures.sql',import.meta.url),'utf8');
  await db.batch(figureMigration.split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql})));
  const drawingMigration=await readFile(new URL('../migrations/0013_question_svg.sql',import.meta.url),'utf8');
  await db.batch(drawingMigration.split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql})));
  const paperMigration=await readFile(new URL('../migrations/0014_photo_papers.sql',import.meta.url),'utf8');
  await db.batch(paperMigration.split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql})));
  const subjectMigration=await readFile(new URL('../migrations/0015_paper_subject.sql',import.meta.url),'utf8');
  await db.batch(subjectMigration.split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql})));
  const classificationMigration=await readFile(new URL('../migrations/0016_paper_classification.sql',import.meta.url),'utf8');
  await db.batch(classificationMigration.replace(/--[^\n]*/g,'').split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql})));
  for(const migration of ['0017_paper_import_jobs.sql','0018_photo_question_type.sql','0019_photo_practice.sql','0020_managed_ai.sql','0021_english_score_version.sql','0022_photo_processing_agent.sql','0023_pomodoro_records.sql','0033_learning_events.sql']){
    const sql=await readFile(new URL('../migrations/'+migration,import.meta.url),'utf8');
    await db.batch(sql.replace(/--[^\n]*/g,'').split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql})));
  }
});
after(async () => { await mf.dispose(); });

const photoPages=['data:image/jpeg;base64,/9j/AA==','data:image/jpeg;base64,/9j/AQ=='];
test('question attempts count repeated mistakes per student and keep lifetime mistakes after correct answers',async()=>{
  const s=await register(),other=await register(),p=await register('Parent'),a=await administrator();await bindStudent(s,p);
  const path='/api/question-bank/attempts',questionId='1025141010-28';
  const input={studentId:s.user.id,kind:'math',questionId,attemptId:crypto.randomUUID(),correct:false};
  const duplicates=await Promise.all([call(path,'POST',input,s.token),call(path,'POST',input,s.token)]);
  for(const r of duplicates){assert.equal(r.status,200);assert.equal((await r.json() as any).wrongCount,1);}
  assert.equal((await call(path,'POST',{...input,correct:true},s.token)).status,409);
  assert.equal((await call(path,'POST',{...input,questionId:'1025141010-29'},s.token)).status,409);
  let response=await call(path,'POST',{...input,attemptId:crypto.randomUUID()},p.token);assert.equal(response.status,200);
  let report=await response.json() as any;assert.equal(report.wrongCount,2);assert.equal(report.totalCount,2);
  response=await call(path,'POST',{...input,attemptId:crypto.randomUUID(),correct:true},s.token);report=await response.json() as any;
  assert.equal(report.wrongCount,2);assert.equal(report.correctCount,1);assert.equal(report.totalCount,3);
  assert.equal(report.rows.length,3);assert.equal(report.rows[0].correct,1);assert.ok(report.rows.every((r:any)=>Number.isFinite(Date.parse(r.at))));
  const repeatedPath='/api/question-bank/repeated?studentId='+s.user.id;
  const repeated=await (await call(repeatedPath,'GET',undefined,p.token)).json() as any;
  assert.equal(repeated.total,1);assert.equal(repeated.rows[0].questionId,questionId);assert.equal(repeated.rows[0].wrongCount,2);assert.ok(repeated.rows[0].title.includes('分式'));
  assert.equal((await call(repeatedPath,'GET',undefined,other.token)).status,404);
  assert.equal((await call(repeatedPath+'&page=0','GET',undefined,s.token)).status,400);
  const query='?studentId='+s.user.id+'&kind=math&questionId='+questionId;
  assert.equal((await call(path+query,'GET',undefined,other.token)).status,404);
  assert.equal((await call(path,'POST',{...input,attemptId:crypto.randomUUID()},other.token)).status,404);
  assert.equal((await call(path+query,'GET',undefined,a.token)).status,200);
  const own=await (await call('/api/question-bank/attempt-stats?studentId='+other.user.id+'&kind=math','GET',undefined,other.token)).json();assert.deepEqual(own,[]);
  await call('/api/student/parents/'+p.user.id,'DELETE',undefined,s.token);
  assert.equal((await call(path+query,'GET',undefined,p.token)).status,404);
  assert.equal((await call(repeatedPath,'GET',undefined,p.token)).status,404);
  assert.equal((await call(path,'POST',{...input,attemptId:crypto.randomUUID()},p.token)).status,404);
});

test('question attempts reject forged counters and unknown questions, and history is paginated without losing totals',async()=>{
  const s=await register(),path='/api/question-bank/attempts';
  const input={studentId:s.user.id,kind:'math',questionId:'1025141010-01',attemptId:crypto.randomUUID(),correct:false};
  assert.equal((await call(path,'POST',input)).status,401);
  for(const patch of [{correct:0},{correct:'false'},{attemptId:'bad'},{wrongCount:100},{totalCount:100},{createdAt:'2020-01-01'}])
    assert.equal((await call(path,'POST',{...input,...patch},s.token)).status,400);
  assert.equal((await call(path,'POST',{...input,questionId:'1025141010-99'},s.token)).status,404);
  assert.equal((await call(path,'POST',{...input,kind:'invented'},s.token)).status,400);
  for(let i=0;i<23;i++)assert.equal((await call(path,'POST',{...input,attemptId:crypto.randomUUID(),correct:i%2===0},s.token)).status,200);
  const query='?studentId='+s.user.id+'&kind=math&questionId='+input.questionId;
  const first=await (await call(path+query,'GET',undefined,s.token)).json() as any;
  const second=await (await call(path+query+'&page=2','GET',undefined,s.token)).json() as any;
  assert.equal(first.totalCount,23);assert.equal(first.wrongCount,11);assert.equal(first.correctCount,12);
  assert.equal(first.rows.length,20);assert.equal(second.rows.length,3);assert.equal(second.totalCount,23);
  assert.equal(new Set([...first.rows,...second.rows].map(r=>r.attemptId)).size,23);
  assert.equal((await call(path+query+'&page=0','GET',undefined,s.token)).status,400);
});

test('photo question mistake counts survive edits and repeated-only filtering is applied before pagination',async()=>{
  const s=await register(),other=await register();aiMode='paper';
  let imported:any;try{imported=await (await call('/api/question-bank/import','POST',{studentId:s.user.id,requestId:crypto.randomUUID(),pages:photoPages},s.token)).json();}finally{aiMode='ok';}
  const q=imported.questions[0],path='/api/question-bank/attempts';
  for(let i=0;i<2;i++)assert.equal((await call(path,'POST',{studentId:s.user.id,kind:'photo',questionId:q.id,attemptId:crypto.randomUUID(),correct:false},s.token)).status,200);
  assert.equal((await call(path,'POST',{studentId:other.user.id,kind:'photo',questionId:q.id,attemptId:crypto.randomUUID(),correct:false},other.token)).status,404);
  const list='/api/question-bank/questions?studentId='+s.user.id+'&repeated=1';
  let filtered=await (await call(list,'GET',undefined,s.token)).json() as any;assert.equal(filtered.total,1);assert.equal(filtered.rows[0].id,q.id);
  assert.equal((await call('/api/question-bank/questions/'+q.id,'PUT',{studentId:s.user.id,number:'新题号',text:q.text,answer:q.answer,unitId:'math-8a-01',revision:q.revision},s.token)).status,200);
  filtered=await (await call(list+'&unitId=math-8a-01','GET',undefined,s.token)).json() as any;assert.equal(filtered.total,1);
  const counts=await (await call('/api/question-bank/attempt-stats?studentId='+s.user.id+'&kind=photo','GET',undefined,s.token)).json() as any[];
  assert.equal(counts[0].wrongCount,2);assert.equal(counts[0].questionId,q.id);
  assert.deepEqual(await (await call('/api/question-bank/attempt-stats?studentId='+s.user.id+'&kind=math','GET',undefined,s.token)).json(),[]);
});

test('subject time reports keep today and lifetime totals, deduplicate syncs and survive course reset',async()=>{
  const s=await register(),p=await register('Parent'),a=await administrator();await bindStudent(s,p);
  const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10),yesterday=new Date(Date.parse(today+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  const key='growing-activity-v1:'+crypto.randomUUID(),path='/api/student/state/'+key,activity={days:{[yesterday]:{数学:60},[today]:{数学:120,英语:240,物理:30}}};
  const save=async(key:string,value:any,revision:number)=>{const response=await call('/api/student/state/'+key,'PUT',{revision,value:value===null?null:JSON.stringify(value)},s.token);assert.equal(response.status,200,await response.clone().text());};
  await save(key,activity,0);await save(key,activity,1);
  const course='growing-math-lessons-v1';await save(course,{tools:{days:{[today]:{a:{ms:300000}}}}},0);
  const report=async()=>await (await call('/api/admin/students/'+s.user.id+'/report?days=7','GET',undefined,a.token)).json() as any;
  let r=await report();assert.equal(r.report.today,today);assert.equal(r.report.timezone,'Asia/Shanghai');
  assert.equal(r.report.subjects[0].todayMinutes,5);assert.equal(r.report.subjects[0].totalMinutes,6);
  assert.equal(r.report.subjects[1].todayMinutes,4);assert.equal(r.report.subjects[2].todayMinutes,.5);
  await save(course,{topics:{}},1);r=await report();assert.equal(r.report.subjects[0].totalMinutes,6);
  await save(key,null,2);r=await report();assert.equal(r.report.subjects[0].todayMinutes,5);assert.equal(r.report.subjects[1].totalMinutes,4);
  assert.equal(r.growth.points.at(-1).subjects[0].minutes,5);
  const parent=await (await call('/api/parent/children/'+s.user.id+'/report','GET',undefined,p.token)).json() as any;assert.deepEqual(parent.subjects,r.report.subjects);
  const second=await register();const isolated=await (await call('/api/admin/students/'+second.user.id+'/report','GET',undefined,a.token)).json() as any;assert.ok(isolated.report.subjects.every((x:any)=>x.totalMinutes===0&&x.todayMinutes===0));
});
test('photo bank authenticates uploads and rejects invalid images or target students before AI',async()=>{
  const s=await register(),p=await register('Parent'),input={studentId:s.user.id,requestId:crypto.randomUUID(),pages:photoPages},path='/api/question-bank/import';
  const before=aiRequests.length;
  assert.equal((await call(path,'POST',input)).status,401);
  assert.equal((await call(path,'POST',input,p.token)).status,404);
  assert.equal((await call(path,'POST',input,s.token,{'X-Growing-Client':''})).status,400);
  for(const patch of [{pages:[]},{pages:Array(5).fill(photoPages[0])},{pages:['https://private.test/photo']},{pages:['data:image/svg+xml;base64,AA==']},{pages:['data:image/jpeg;base64,/9j/'+'A'.repeat(500000)]},{requestId:'invalid'},{model:'override'},{endpoint:'https://private.test'}])
    assert.equal((await call(path,'POST',{...input,...patch},s.token)).status,400);
  assert.equal(aiRequests.length,before);
  aiLimited=true;try{assert.equal((await call(path,'POST',input,s.token)).status,429);}finally{aiLimited=false;}
  const catalog=await (await call('/api/question-bank/catalog','GET',undefined,s.token)).json() as any[];
  assert.equal(catalog.length,37);
  assert.ok(catalog.every(u=>/^(math|english|physics)-8[ab]-/.test(u.id)));
  assert.ok(catalog.some(u=>u.id==='math-8b-10'));
  assert.ok(catalog.some(u=>u.id==='english-8b-01'));
});

test('photo imports atomically retain standard math and originals, classify uncertain questions, deduplicate concurrent retries and allow reviewed corrections',async()=>{
  const s=await register(),other=await register(),p=await register('Parent'),a=await administrator();await bindStudent(s,p);
  const input={studentId:s.user.id,requestId:crypto.randomUUID(),pages:photoPages},path='/api/question-bank/import';aiMode='paper';
  try{
    const responses=await Promise.all([call(path,'POST',input,p.token),call(path,'POST',{...input,requestId:crypto.randomUUID()},s.token)]);
    for(const r of responses)assert.equal(r.status,200,await r.clone().text());
    const [first,second]=await Promise.all(responses.map(r=>r.json())) as any[];
    assert.equal(first.paperId,second.paperId);assert.equal(first.questions.length,3);assert.ok(first.questions.every((q:any)=>!q.reviewed));
    assert.deepEqual(first.questions.map((q:any)=>q.unitId),['math-8b-10','','']);
    assert.ok(first.questions.every((q:any)=>q.answer===''));
    const sent=aiRequests.at(-1)!;assert.equal(sent.data.messages[1].content.filter((c:any)=>c.type==='image_url').length,2);
    assert.equal(sent.headers.get('Authorization'),'Bearer server-only-test-secret');
    assert.equal(JSON.stringify(first).includes('server-only-test-secret'),false);
    const before=aiRequests.length;
    const retry=await call(path,'POST',input,s.token);assert.equal(retry.status,200);assert.equal((await retry.json() as any).duplicate,true);assert.equal(aiRequests.length,before);
    assert.equal((await call(path,'POST',{...input,pages:[photoPages[1]]},s.token)).status,409);
    const query='?studentId='+s.user.id;
    const all=await (await call('/api/question-bank/questions'+query,'GET',undefined,s.token)).json() as any;
    assert.equal(all.total,3);assert.equal((await (await call('/api/question-bank/questions'+query+'&unitId=','GET',undefined,p.token)).json() as any).total,2);
    const originalPath='/api/question-bank/papers/'+first.paperId+query;
    const source=await call(originalPath,'GET',undefined,p.token);assert.equal(source.status,200);assert.equal(source.headers.get('cache-control'),'no-store');
    assert.deepEqual((await source.json() as any).pages,photoPages.map((image,i)=>({page:i+1,image})));
    assert.ok(first.questions.every((q:any)=>q.format==='math-text-v1'));
    assert.equal((await db.query<any>('SELECT count(*) AS n FROM "GrowingQuestionPages" WHERE "PaperId"=?1',[first.paperId]))[0].n,2);
    for(const token of [other.token])for(const target of [originalPath,'/api/question-bank/questions'+query])assert.equal((await call(target,'GET',undefined,token)).status,404);
    assert.equal((await call(originalPath,'GET',undefined,a.token)).status,200);
    const q=all.rows.find((q:any)=>q.unitId===''),edit={studentId:s.user.id,revision:q.revision,number:q.number,text:'核对后的完整题目',answer:'家长补充的答案',unitId:'math-8a-02'},editPath='/api/question-bank/questions/'+q.id;
    assert.equal((await call(editPath,'PUT',edit,other.token)).status,404);
    assert.equal((await call(editPath,'PUT',{...edit,unitId:'made-up'},p.token)).status,400);
    assert.equal((await call(editPath,'PUT',{...edit,unitId:'physics-8a-02'},p.token)).status,400);
    assert.equal((await call(editPath,'PUT',edit,p.token)).status,200);
    assert.equal((await call(editPath,'PUT',edit,s.token)).status,409);
    const corrected=await (await call('/api/question-bank/questions'+query+'&unitId=math-8a-02','GET',undefined,s.token)).json() as any;
    assert.equal(corrected.total,1);assert.equal(corrected.rows[0].reviewed,true);assert.equal(corrected.rows[0].text,edit.text);
    await call('/api/student/parents/'+p.user.id,'DELETE',undefined,s.token);
    assert.equal((await call(originalPath,'GET',undefined,p.token)).status,404);
    assert.equal((await call(editPath,'PUT',{...edit,revision:2},p.token)).status,404);
  }finally{aiMode='ok';}
});

test('legacy photo questions become standard math without changing identity, review state or attempt history',async()=>{
  const s=await register(),other=await register(),parent=await register('Parent');await bindStudent(s,parent);
  let q:any;
  aiMode='paper';try{q=(await (await call('/api/question-bank/import','POST',{studentId:s.user.id,requestId:crypto.randomUUID(),pages:photoPages},s.token)).json() as any).questions[0];}finally{aiMode='ok';}
  await db.query(`UPDATE "GrowingPhotoQuestions" SET "Text"='计算 (x²-1)/(x-1)。',"Format"='legacy',"Reviewed"=1,"Revision"=4 WHERE "Id"=?1`,[q.id]);
  await db.query('INSERT INTO "GrowingQuestionPages" ("PaperId","Page","Image") VALUES (?1,1,?2) ON CONFLICT DO NOTHING',[q.paperId,photoPages[0]]);
  await call('/api/question-bank/attempts','POST',{studentId:s.user.id,kind:'photo',questionId:q.id,attemptId:crypto.randomUUID(),correct:false},s.token);
  const path='/api/question-bank/questions/'+q.id+'/format',input={studentId:s.user.id,revision:4},before=aiRequests.length,original=structuredClone(formatOutput);
  assert.equal((await call(path,'POST',input,other.token)).status,404);
  assert.equal((await call(path,'POST',{...input,revision:3},s.token)).status,409);
  assert.equal(aiRequests.length,before);
  aiMode='format';
  try{
    formatOutput={...original,text:String.raw`\(\frac{x}{\)`};
    assert.equal((await call(path,'POST',input,parent.token)).status,502);
    assert.equal((await db.query<any>('SELECT "Revision" AS r,"Format" AS f FROM "GrowingPhotoQuestions" WHERE "Id"=?1',[q.id]))[0].r,4);
    formatOutput=original;
    assert.equal((await call(path,'POST',input,parent.token)).status,200);
    const sent=aiRequests.at(-1)!;assert.equal(sent.data.messages[1].content.filter((p:any)=>p.type==='image_url').length,0,'reviewed text is authoritative');
    const converted=(await (await call('/api/question-bank/questions?studentId='+s.user.id,'GET',undefined,s.token)).json() as any).rows[0];
    assert.equal(converted.id,q.id);assert.equal(converted.revision,5);assert.equal(converted.reviewed,true);assert.equal(converted.unitId,q.unitId);assert.equal(converted.format,'math-text-v1');assert.equal(converted.text,original.text);
    const stats=await (await call('/api/question-bank/attempt-stats?studentId='+s.user.id+'&kind=photo','GET',undefined,s.token)).json() as any[];assert.equal(stats.find(r=>r.questionId===q.id).wrongCount,1);
    const count=aiRequests.length;assert.equal((await call(path,'POST',input,s.token)).status,200);assert.equal(aiRequests.length,count);
    for(const text of [String.raw`\(\unknowncommand{x}\)`,'<img src=x>','计算 x²=1'])assert.equal((await call('/api/question-bank/questions/'+q.id,'PUT',{...input,revision:5,number:q.number,text,answer:'',unitId:q.unitId},s.token)).status,400);
  }finally{aiMode='ok';formatOutput=original;formatHook=undefined;}
});

test('legacy math conversion cannot overwrite a concurrent correction or outlive a parent binding',async()=>{
  const s=await register(),p=await register('Parent');await bindStudent(s,p);
  let q:any;aiMode='paper';try{q=(await (await call('/api/question-bank/import','POST',{studentId:s.user.id,requestId:crypto.randomUUID(),pages:photoPages},s.token)).json() as any).questions[0];}finally{aiMode='ok';}
  await db.query(`UPDATE "GrowingPhotoQuestions" SET "Format"='legacy' WHERE "Id"=?1`,[q.id]);
  const path='/api/question-bank/questions/'+q.id+'/format';aiMode='format';
  try{
    formatHook=async()=>{await db.query(`UPDATE "GrowingPhotoQuestions" SET "Text"='人工核对内容',"Revision"="Revision"+1 WHERE "Id"=?1`,[q.id]);};
    assert.equal((await call(path,'POST',{studentId:s.user.id,revision:1},s.token)).status,409);
    assert.equal((await db.query<any>('SELECT "Text" AS t FROM "GrowingPhotoQuestions" WHERE "Id"=?1',[q.id]))[0].t,'人工核对内容');
    formatHook=async()=>{await call('/api/student/parents/'+p.user.id,'DELETE',undefined,s.token);};
    assert.equal((await call(path,'POST',{studentId:s.user.id,revision:2},p.token)).status,404);
    assert.equal((await db.query<any>('SELECT "Revision" AS r FROM "GrowingPhotoQuestions" WHERE "Id"=?1',[q.id]))[0].r,2);
  }finally{aiMode='ok';formatHook=undefined;}
});

test('dedicated paper OCR routes legacy transcription to Qwen and keeps original grading on DeepSeek',async()=>{
  const student=await register(),previous=env.PAPER_RECOGNITION_MODELS;
  try{
    env.PAPER_RECOGNITION_MODELS=JSON.stringify([{name:'qwen-ocr',model:'qwen3.5-ocr',endpoint:'https://qwen.test/v1',apiKey:'qwen-test-secret'}]);
    aiMode='paper';
    assert.equal((await call('/api/question-bank/import','POST',{studentId:student.user.id,requestId:crypto.randomUUID(),pages:photoPages},student.token)).status,200);
    assert.equal(aiRequests.at(-1)?.url,'https://qwen.test/v1/chat/completions');
    assert.equal(aiRequests.at(-1)?.data.model,'qwen3.5-ocr');
    aiMode='original-review';
    assert.equal((await call('/api/handwriting/ai','POST',{kind:'review-original',questionNumber:'1',prompt:'计算1+1',pages:['data:image/png;base64,iVBORw0KGgoAAA==']},student.token)).status,200);
    assert.equal(aiRequests.at(-1)?.url,'https://vision.test/v1/chat/completions');
    assert.equal(aiRequests.at(-1)?.data.model,'test-vision');
  }finally{env.PAPER_RECOGNITION_MODELS=previous;aiMode='ok';}
});

test('incomplete photo recognition, missing configuration and provider failures leave the bank empty',async()=>{
  const s=await register(),input={studentId:s.user.id,requestId:crypto.randomUUID(),pages:photoPages},path='/api/question-bank/import',original=structuredClone(paperOutput),config=env.HANDWRITING_VISION_MODELS;
  try{
    env.HANDWRITING_VISION_MODELS='[]';assert.equal((await call(path,'POST',input,s.token)).status,503);env.HANDWRITING_VISION_MODELS=config;
    aiMode='paper';paperOutput={...original,questions:[]};assert.equal((await call(path,'POST',input,s.token)).status,502);
    paperOutput=structuredClone(original);paperOutput.questions[0].pages=[3];assert.equal((await call(path,'POST',input,s.token)).status,502);
    for(const text of [String.raw`\(\frac{x}{\)`,'![题目](https://example.test/photo.png)','计算 x²=1']){paperOutput=structuredClone(original);paperOutput.questions[0].text=text;assert.equal((await call(path,'POST',input,s.token)).status,502);}
    paperOutput=original;aiMode='truncated';assert.equal((await call(path,'POST',input,s.token)).status,502);
    aiMode='failure';const failed=await call(path,'POST',input,s.token);assert.equal(failed.status,502);assert.equal((await failed.text()).includes('upstream-private-details'),false);
    const rows=await (await call('/api/question-bank/questions?studentId='+s.user.id,'GET',undefined,s.token)).json() as any;assert.equal(rows.total,0);
    assert.equal((await db.query<any>('SELECT count(*) AS n FROM "GrowingQuestionPages" p JOIN "GrowingQuestionPapers" b ON b."Id"=p."PaperId" WHERE b."StudentId"=?1',[s.user.id]))[0].n,0);
  }finally{paperOutput=original;env.HANDWRITING_VISION_MODELS=config;aiMode='ok';}
});

test('handwriting vision authenticates, validates images, protects credentials and falls back', async()=>{
  const student=await register(),parent=await register('Parent'),path='/api/handwriting/ai';
  const input={kind:'recognize',subject:'math',unitId:'math-8b-10',prompt:'计算 2+3',pages:['data:image/png;base64,iVBORw0KGgoAAA==','data:image/png;base64,iVBORw0KGgoAAA==']};
  const count=aiRequests.length;
  assert.equal((await call(path,'POST',input)).status,401);
  assert.equal((await call(path,'POST',input,parent.token)).status,403);
  assert.equal((await call(path,'POST',input,student.token,{'X-Growing-Client':''})).status,400);
  for(const patch of [{pages:[]},{pages:Array(9).fill(input.pages[0])},{pages:['https://private.test/image.png']},{pages:['data:image/svg+xml;base64,AA==']},{unitId:'other'},{subject:'other'},{kind:'other'},{prompt:''},{model:'override'},{endpoint:'https://private.test'},{key:'client-key'},{messages:[]}])
    assert.equal((await call(path,'POST',{...input,...patch},student.token)).status,400);
  assert.equal(aiRequests.length,count);
  const response=await call(path,'POST',input,student.token);
  assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
  const output=await response.json() as any;assert.deepEqual(output,{text:'第1页：x=2',uncertain:[]});
  const sent=aiRequests.at(-1)!;
  assert.equal(sent.url,'https://vision.test/v1/chat/completions');
  assert.equal(sent.headers.get('Authorization'),'Bearer server-only-test-secret');
  assert.equal(sent.data.model,'test-vision');assert.equal(sent.data.stream,false);
  assert.equal(sent.data.messages[1].content.filter((c:any)=>c.type==='image_url').length,2);
  assert.equal(sent.data.messages[1].content[2].image_url.url,input.pages[0]);
  assert.equal((await call(path,'POST',input,undefined,{Cookie:student.response.headers.get('set-cookie')!.split(';')[0]})).status,200);
  const native=await call(path,'POST',input,student.token,{Origin:'https://appassets.androidplatform.net'});
  assert.equal(native.status,200);assert.equal(native.headers.get('access-control-allow-origin'),'https://appassets.androidplatform.net');
  const before=aiRequests.length;
  aiLimited=true;assert.equal((await call(path,'POST',input,student.token)).status,429);aiLimited=false;
  const config=env.HANDWRITING_VISION_MODELS!;
  env.HANDWRITING_VISION_MODELS='';assert.equal((await call(path,'POST',input,student.token)).status,503);env.HANDWRITING_VISION_MODELS=config;
  assert.equal(aiRequests.length,before);
  for(const mode of ['failure','forbidden','network','invalid','large','truncated','empty','bad-recognition']){
    aiMode=mode;const failed=await call(path,'POST',input,student.token);assert.equal(failed.status,502);
    const message=await failed.text();assert.ok(!message.includes('private'));assert.ok(!message.includes('server-only-test-secret'));
  }
  aiMode='ok';
  env.HANDWRITING_VISION_MODELS=JSON.stringify([...JSON.parse(config),...JSON.parse(config)]);
  let tried=0;
  const fallback=createHandler(()=>db,(async(...args:Parameters<typeof fetch>)=>{tried++;return tried===1?new Response('private',{status:429}):Response.json({choices:[{finish_reason:'stop',message:{content:'{"text":"2","uncertain":[]}'}}]});}) as typeof fetch);
  const retry=await fallback(new Request('https://learn.test'+path,{method:'POST',headers:{'X-Growing-Client':'1',Authorization:'Bearer '+student.token},body:JSON.stringify(input)}),env,context);
  assert.equal(retry.status,200);assert.equal(tried,2);env.HANDWRITING_VISION_MODELS=config;
  assert.equal((await call(path,'POST',input,student.token,{'Content-Length':'9100001'})).status,413);
});

test('original paper review sends the actual image and returns cited errors without personal scores',async()=>{
  const student=await register(),parent=await register('Parent'),original=structuredClone(originalReview),path='/api/handwriting/ai';
  const image='data:image/png;base64,iVBORw0KGgoAAA==',input={kind:'review-original',questionNumber:'22',prompt:'分小问证明线段相等。',pages:[image]};
  try{
    aiMode='original-review';
    assert.equal((await call(path,'POST',input)).status,401);
    assert.equal((await call(path,'POST',input,parent.token)).status,403);
    const response=await call(path,'POST',input,student.token);assert.equal(response.status,200);
    const result=await response.json() as any;
    assert.deepEqual(result,{...original,source:'original-paper'});
    assert.equal(result.score,undefined);assert.equal(result.knowledge,undefined);assert.equal(result.solution,undefined);
    const sent=aiRequests.at(-1)!.data;
    assert.equal(sent.messages[1].content.filter((c:any)=>c.type==='image_url').length,1);
    assert.equal(sent.messages[1].content.find((c:any)=>c.type==='image_url').image_url.url,image);
    const reviewContext=JSON.parse(sent.messages[1].content[0].text);
    assert.equal(reviewContext.questionNumber,'22');assert.equal(reviewContext.prompt,input.prompt);
    assert.equal(reviewContext.subject,'math');assert.equal(reviewContext.pageCount,1);
    assert.match(reviewContext.answerSource,/只批改指定题号的原卷笔迹/);
    assert.match(reviewContext.answerSource,/不得将照片批改当作当前学生的新成绩/);
    assert.match(sent.messages[0].content,/不能把教师批注当成学生原句/);
    assert.match(sent.messages[0].content,/每处错误必须.*引用图片/);
    assert.match(sent.messages[0].content,/逐小问独立判断/);
    assert.match(sent.messages[0].content,/不另写完整解答/);
    assert.match(sent.messages[0].content,/answerAnnotations/);
    const before=aiRequests.length;
    for(const patch of [{pages:[]},{pages:Array(5).fill(image)},{pages:['https://fake.test/image.png']},{questionNumber:''},{prompt:''},{reference:'旧核对摘要'},{studentId:student.user.id}])assert.equal((await call(path,'POST',{...input,...patch},student.token)).status,400);
    assert.equal(aiRequests.length,before);
    for(const patch of [{solution:'多余的完整解答'},{verdict:'invented'},{needsReview:true},{answerAnnotations:[{...original.answerAnnotations[0],page:2}]},{answerAnnotations:[{...original.answerAnnotations[0],x:.9}]},{feedback:''},{corrections:[{location:'第2步',issue:'错误',correction:'改正'}]},{score:0}]){
      originalReview={...original,...patch};assert.equal((await call(path,'POST',input,student.token)).status,502);
    }
    originalReview={needsReview:true,verdict:'review',feedback:'第（2）问最后一行裁剪不全，无法判断最终证明。',corrections:[],answerAnnotations:[]};
    const partial=await call(path,'POST',input,student.token);assert.equal(partial.status,200);assert.equal((await partial.json() as any).needsReview,true);
    aiLimited=true;assert.equal((await call(path,'POST',input,student.token)).status,429);aiLimited=false;
  }finally{originalReview=original;aiMode='ok';aiLimited=false;}
});

test('direct handwritten grading sees every original without transcription and returns verified corrections and course nodes',async()=>{
  const student=await register(),parent=await register('Parent'),path='/api/handwriting/ai',original=structuredClone(handwrittenOutput);
  const image='data:image/png;base64,iVBORw0KGgoAAA==';
  const input={kind:'grade',subject:'math',unitId:'math-8b-10',prompt:'按原稿计算分式',pages:[image,image],nodeIds:['add']};
  try{
    aiMode='handwritten';
    assert.equal((await call(path,'POST',input)).status,401);
    assert.equal((await call(path,'POST',input,parent.token)).status,403);
    const response=await call(path,'POST',input,student.token);assert.equal(response.status,200);
    const out=await response.json() as any;assert.deepEqual(out,{...original,source:'handwriting'});assert.equal(out.text,undefined);assert.equal(out.verifiedText,undefined);
    const sent=aiRequests.at(-1)!.data;
    assert.equal(sent.messages[1].content.filter((c:any)=>c.type==='image_url').length,2);
    assert.equal(sent.messages[1].content[2].image_url.url,image);
    assert.match(sent.messages[0].content,/直接查看所有学生手写原稿/);
    assert.equal(JSON.parse(sent.messages[1].content[0].text).knowledgePoints[0].nodeId,'add');
    // Three subjects use the visual endpoint and their own real course candidates and rubric.
    for(const [subject,unitId,nodeId,parts]of [['math','math-8a-03','pythagoras',[15,20,20,10]],['physics','physics-8a-05','phy-speed',[15,20,20,10]],['english','english-8a-01','eng1-forms',[20,10,25,10]]] as const){
      handwrittenOutput={...original,parts:[...parts],knowledge:[{nodeId,score:60,feedback:'原稿中本知识点的具体用法需要订正'}]};
      const r=await call(path,'POST',{...input,subject,unitId,nodeIds:undefined},student.token);assert.equal(r.status,200,await r.clone().text());
      const context=JSON.parse(aiRequests.at(-1)!.data.messages[1].content[0].text);assert.ok(context.knowledgePoints.some((k:any)=>k.nodeId===nodeId));
    }
    handwrittenOutput=original;
    const diagram=await call(path,'POST',{...input,questionImage:image,studentText:'补充说明',reference:'只作核验参考'},student.token);assert.equal(diagram.status,200);
    const context=JSON.parse(aiRequests.at(-1)!.data.messages[1].content[0].text);assert.equal(context.pageCount,2);assert.equal(context.questionImagePage,3);
    assert.equal(aiRequests.at(-1)!.data.messages[1].content.filter((c:any)=>c.type==='image_url').length,3);
    const before=aiRequests.length;
    for(const patch of [{nodeIds:['phy-speed']},{nodeIds:['invented']},{nodeIds:['add','add']},{nodeIds:[]},{questionImage:'https://example.test/image.png'},{verifiedText:'do not require transcription'},{reference:'x'.repeat(12001)}])assert.equal((await call(path,'POST',{...input,...patch},student.token)).status,400);
    assert.equal(aiRequests.length,before);
    for(const patch of [{score:100},{parts:[65,0,0,0]},{knowledge:[]},{knowledge:[{nodeId:'phy-speed',score:60,feedback:'wrong subject'}]},{corrections:undefined},{corrections:[{location:'页1',issue:'错误',correction:'订正',url:'https://fake.test'}]},{needsReview:true}]){
      handwrittenOutput={...original,...patch};assert.equal((await call(path,'POST',input,student.token)).status,502);
    }
    handwrittenOutput={needsReview:true,score:null,parts:null,feedback:'第2页关键分母不清楚，请补充。',corrections:[]};
    const review=await call(path,'POST',input,student.token);assert.equal(review.status,200);assert.equal((await review.json() as any).score,null);
    handwrittenOutput=original;aiLimited=true;assert.equal((await call(path,'POST',input,student.token)).status,429);aiLimited=false;
    // New direct-image results sync without a recognition record and remain visible to bound parents.
    const key='growing-handwriting-v1:'+crypto.randomUUID(),at=new Date().toISOString();
    const doc={version:1,subject:'math',unitId:'math-8b-10',mode:'solution',prompt:input.prompt,pages:[[{tool:'pen',width:4,points:[[10,10,.5]]}]],revision:0,recognition:null,grades:[{...out,revision:0,at}],updatedAt:at};
    assert.equal((await call('/api/student/state/'+key,'PUT',{revision:0,value:JSON.stringify(doc)},student.token)).status,200);
    await call('/api/parent/children','POST',{code:await invite(student.token)},parent.token);
    const family=await (await call('/api/parent/children/'+student.user.id+'/handwriting?key='+key,'GET',undefined,parent.token)).json() as any;
    assert.deepEqual(family.original.grades[0].corrections,original.corrections);assert.equal(family.original.recognition,null);
  }finally{handwrittenOutput=original;aiMode='ok';aiLimited=false;}
});

test('handwritten originals sync independently; parents see only bound children and credentials never sync',async()=>{
  const student=await register(),parent=await register('Parent'),other=await register('Parent');
  const key='growing-handwriting-v1:'+crypto.randomUUID();
  const original={version:1,subject:'math',unitId:'math-8a-01',mode:'solution',prompt:'求解 x² = 4，写出过程',pages:[[{tool:'pen',width:4,points:[[10,10,.2],[50,60,.8]]}]],revision:0,recognition:null,grades:[],updatedAt:new Date().toISOString()};
  const path='/api/student/state/'+key;
  assert.equal((await call(path,'PUT',{revision:0,value:JSON.stringify(original)},student.token)).status,200);
  assert.equal((await call(path,'PUT',{revision:0,value:JSON.stringify(original)},student.token)).status,409);
  const rows=await (await call('/api/student/state','GET',undefined,student.token)).json() as any[];assert.deepEqual(JSON.parse(rows.find(d=>d.key===key).value),original);
  assert.deepEqual((await (await call('/api/student/rankings','GET',undefined,student.token)).json() as any).boards,[]);
  for(const bad of [{...original,apiKey:'must-not-upload'},{...original,unitId:'math-8a-99'},{...original,pages:[[{tool:'pen',width:4,points:[[999,1,.5]]}]]}])assert.equal((await call(path,'PUT',{revision:1,value:JSON.stringify(bad)},student.token)).status,400);
  assert.equal((await call('/api/student/state/growing-vision-ai-v1','PUT',{revision:0,value:'{"key":"not-uploaded"}'},student.token)).status,400);
  await call('/api/parent/children','POST',{code:await invite(student.token)},parent.token);
  const parentPath='/api/parent/children/'+student.user.id+'/handwriting';
  const list=await (await call(parentPath,'GET',undefined,parent.token)).json() as any;assert.equal(list.total,1);assert.equal(list.rows[0].pages,1);assert.equal(list.rows[0].original,undefined);
  const detail=await (await call(parentPath+'?key='+key,'GET',undefined,parent.token)).json() as any;assert.deepEqual(detail.original,original);
  assert.equal((await call(parentPath+'?key='+key,'GET',undefined,other.token)).status,404);
  assert.equal((await call(parentPath,'GET',undefined,student.token)).status,403);
  assert.equal((await call(parentPath+'?key=bad','GET',undefined,parent.token)).status,400);
  assert.equal((await call(parentPath+'?page=0','GET',undefined,parent.token)).status,400);
  await call('/api/student/parents/'+parent.user.id,'DELETE',undefined,student.token);
  assert.equal((await call(parentPath+'?key='+key,'GET',undefined,parent.token)).status,404);
});

test('per-node handwritten assessment syncs and remains restricted to bound families',async()=>{
  const student=await register(),parent=await register('Parent'),other=await register('Parent');
  const key='growing-handwriting-v1:'+crypto.randomUUID(),at=new Date().toISOString();
  const grade={revision:0,at,score:65,parts:[15,20,20,10],feedback:'第2步通分错误',needsReview:false,knowledge:[{nodeId:'add',score:45,feedback:'通分后应保留减号'},{nodeId:'sign',score:70,feedback:'分母变号需同时改变分子符号'}]};
  const original={version:1,subject:'math',unitId:'math-8b-10',mode:'solution',prompt:'计算分式并写出过程',pages:[[{tool:'pen',width:4,points:[[10,10,.5]]}]],revision:0,recognition:{revision:0,text:'解题过程',uncertain:[],confirmed:true},grades:[grade],updatedAt:at};
  const path='/api/student/state/'+key;
  assert.equal((await call(path,'PUT',{revision:0,value:JSON.stringify(original)},student.token)).status,200);
  for(const bad of [{...original,unitId:'math-8a-01'},{...original,grades:[{...grade,knowledge:[{...grade.knowledge[0],nodeId:'other-unit'}]}]},{...original,grades:[{...grade,knowledge:[grade.knowledge[0],grade.knowledge[0]]}]}])assert.equal((await call(path,'PUT',{revision:1,value:JSON.stringify(bad)},student.token)).status,400);
  await call('/api/parent/children','POST',{code:await invite(student.token)},parent.token);
  const endpoint='/api/parent/children/'+student.user.id+'/handwriting';
  const detail=await (await call(endpoint+'?key='+key,'GET',undefined,parent.token)).json() as any;
  assert.deepEqual(detail.original.grades[0].knowledge,grade.knowledge);
  assert.equal((await call(endpoint+'?key='+key,'GET',undefined,other.token)).status,404);
  assert.deepEqual((await (await call('/api/student/rankings','GET',undefined,student.token)).json() as any).boards,[]);
});

test("password hashes are salted; correct password verifies and incorrect does not", async () => {
  const a = await passwordHash(password), b = await passwordHash(password);
  assert.notEqual(a, b); assert.ok(!a.includes(password));
  assert.equal(await verifyPassword(password, a), true);
  assert.equal(await verifyPassword("wrong-password", a), false);
});
test("registration, case-insensitive login, secure cookie, token hashing and logout", async () => {
  const student = await register();
  const cookie = student.response.headers.get("set-cookie")!;
  for (const flag of ["HttpOnly", "Secure", "SameSite=Lax"]) assert.ok(cookie.includes(flag));
  assert.equal((await handler(new Request("https://learn.test/api/auth/me", { headers: { Cookie: cookie.split(";")[0] } }), env, context)).status, 200);
  const rows = await pg.query<{ TokenHash: string }>('SELECT "TokenHash" FROM "GrowingSessions" WHERE "UserId"=?1', [student.user.id]);
  assert.notEqual(rows.rows[0].TokenHash, student.token); assert.equal(rows.rows[0].TokenHash, await hash(student.token));
  assert.equal((await call("/api/auth/login", "POST", { username: student.name.toUpperCase(), password })).status, 200);
  assert.equal((await call("/api/auth/login", "POST", { username: student.name, password: "incorrect-password" })).status, 401);
  assert.equal((await call("/api/auth/register", "POST", { username: student.name.toUpperCase(), displayName: "Duplicate", role: "Student", password })).status, 409);
  assert.equal((await call("/api/auth/logout", "POST", undefined, student.token)).status, 204);
  assert.equal((await call("/api/auth/me", "GET", undefined, student.token)).status, 401);
});
test('study profile follows the student across sessions and linked family views, preserving history', async () => {
  const defaultProfile = {grade: 8, editions: {math: 'suke', english: 'yilin', physics: 'suke'}};
  const legacy = await register(), parent = await register('Parent'), other = await register('Parent');
  assert.deepEqual(legacy.user.studyProfile, defaultProfile);
  assert.equal('studyProfile' in parent.user, false);
  const username = 'profile_' + ++counter;
  const registration = {username, displayName: username, password, role: 'Student'};
  const seventh = {grade: 7, editions: {math: 'pep', english: 'yilin'}};
  const chosen = {...seventh, editions: {...seventh.editions, physics: 'suke'}};
  const path = '/api/me/study-profile';
  const invalid = [null, {}, {grade: 10, editions: defaultProfile.editions}, {grade: 8, editions: seventh.editions},
    {grade: 7, editions: {math: 'yilin', english: 'suke'}}, {grade: '8', editions: defaultProfile.editions}];
  for (const studyProfile of invalid) {
    assert.equal((await call('/api/auth/register', 'POST', {...registration, studyProfile})).status, 400);
  }
  const student = await (await call('/api/auth/register', 'POST', {...registration, studyProfile: seventh})).json() as any;
  assert.deepEqual(student.user.studyProfile, chosen);
  assert.equal('studyProfileJson' in student.user, false);
  const me = async (token: string) => (await (await call('/api/auth/me', 'GET', undefined, token)).json() as any).studyProfile;
  const children = async (token: string) => await (await call('/api/parent/children', 'GET', undefined, token)).json() as any[];
  await bindStudent(student, parent);
  await bindStudent(legacy, parent);
  assert.deepEqual((await children(parent.token)).find(c => c.id === student.user.id).studyProfile, chosen);
  assert.deepEqual(await children(other.token), []);
  assert.equal((await call(path, 'PUT', defaultProfile)).status, 401);
  assert.equal((await call(path, 'PUT', defaultProfile, parent.token)).status, 403);
  assert.equal((await call(path,'PUT',defaultProfile,student.token,{'X-Growing-Learning-Account':legacy.user.id})).status,409);
  const catalog = async () => (await (await call('/api/question-bank/catalog','GET',undefined,student.token)).json()) as {id:string}[];
  const sevenUnits = await catalog();
  assert.equal(sevenUnits.length,16);
  assert.ok(sevenUnits.every(u=>/^english-7[ab]-/.test(u.id)));
  for (const value of invalid.slice(1)) assert.equal((await call(path, 'PUT', value, student.token)).status, 400);
  assert.deepEqual(await me(student.token), chosen);
  const key = 'growing-math-lessons-v1';
  await db.query(`INSERT INTO "GrowingDocuments" ("StudentId","Key","Value","Revision","UpdatedAt") VALUES (?1,?2,'{"preserved":true}',2,${nowSql})`,[student.user.id,key]);
  const ninth = {grade: 9, editions: {math: 'suke', english: 'pep', physics: 'pep'}};
  const saved = await call(path, 'PUT', {...ninth, studentId: legacy.user.id}, student.token);
  assert.deepEqual(await saved.json(), {studyProfile: ninth});
  assert.deepEqual(await me(legacy.token), defaultProfile);
  assert.deepEqual(await me(student.token), ninth);
  const nineUnits = await catalog();
  assert.equal(nineUnits.length,8);
  assert.ok(nineUnits.every(u=>/^math-9[ab]-/.test(u.id)));
  const login = await (await call('/api/auth/login', 'POST', {username, password})).json() as any;
  assert.deepEqual(login.user.studyProfile, ninth);
  const linked = await children(parent.token);
  assert.deepEqual(linked.find(c => c.id === student.user.id).studyProfile, ninth);
  assert.deepEqual(linked.find(c => c.id === legacy.user.id).studyProfile, defaultProfile);
  assert.deepEqual(await db.query('SELECT "Revision","Value" FROM "GrowingDocuments" WHERE "StudentId"=?1 AND "Key"=?2',[student.user.id,key]),
    [{Revision: 2, Value: '{"preserved":true}'}]);
});
test('legacy users must confirm a role before business access; selection persists across sessions without changing documents',async()=>{
  assert.equal((await call('/api/auth/role','POST',{role:'Student'})).status,401);
  for(const role of ['Student','Parent']){
    const s=await register();assert.equal(s.user.roleSelectionRequired,false);
    await call('/api/student/state/growing-math-lessons-v1','PUT',{revision:0,value:'{"preserved":true}'},s.token);
    await db.query('UPDATE "GrowingUsers" SET "RoleConfirmed"=0 WHERE "Id"=?1',[s.user.id]);
    const login=await (await call('/api/auth/login','POST',{username:s.name,password})).json() as any;
    assert.equal(login.user.roleSelectionRequired,true);
    assert.equal((await (await call('/api/auth/me','GET',undefined,s.token)).json() as any).roleSelectionRequired,true);
    for(const path of ['/api/student/state','/api/parent/children','/learn/app-design/index.html'])
      assert.equal((await call(path,'GET',undefined,login.token)).status,403);
    assert.equal((await call('/api/student/state/growing-math-lessons-v1','PUT',{revision:1,value:'{}'},s.token)).status,403);
    for(const invalid of ['',null,'Admin','student'])assert.equal((await call('/api/auth/role','POST',{role:invalid},s.token)).status,400);
    const csrf=await handler(new Request('https://learn.test/api/auth/role',{method:'POST',headers:{Authorization:'Bearer '+s.token},body:JSON.stringify({role})}),env,context);
    assert.equal(csrf.status,400);
    const saved=await call('/api/auth/role','POST',{role,id:'ignored',roleConfirmed:0},login.token);
    assert.equal(saved.status,200,await saved.clone().text());
    const profile=await saved.json() as any;assert.equal(profile.id,s.user.id);assert.equal(profile.role,role);assert.equal(profile.roleSelectionRequired,false);
    const [stored]=await db.query<any>('SELECT "Role","RoleConfirmed" FROM "GrowingUsers" WHERE "Id"=?1',[s.user.id]);
    assert.equal(stored.Role,role);assert.equal(stored.RoleConfirmed,1);
    assert.equal((await call('/api/auth/role','POST',{role},s.token)).status,200);
    assert.equal((await call('/api/auth/role','POST',{role:role==='Student'?'Parent':'Student'},s.token)).status,409);
    const again=await (await call('/api/auth/login','POST',{username:s.name,password})).json() as any;
    assert.equal(again.user.roleSelectionRequired,false);assert.equal(again.user.role,role);
    assert.equal((await call(role==='Student'?'/api/student/state':'/api/parent/children','GET',undefined,again.token)).status,200);
    assert.equal((await call(role==='Student'?'/api/parent/children':'/api/student/state','GET',undefined,again.token)).status,403);
    assert.equal((await new Store(db).state(s.user.id))[0].value,'{"preserved":true}');
  }
});

test('role confirmation is atomic across devices, cannot target another account, and leaves admins exempt',async()=>{
  const s=await register(),other=await register();
  await db.query('UPDATE "GrowingUsers" SET "RoleConfirmed"=0 WHERE "Id" IN (?1,?2)',[s.user.id,other.user.id]);
  const responses=await Promise.all(['Student','Parent'].map(role=>call('/api/auth/role','POST',{role,userId:other.user.id},s.token)));
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
  assert.equal((await (await call('/api/auth/me','GET',undefined,other.token)).json() as any).roleSelectionRequired,true);
  await db.query('INSERT INTO "GrowingAdministrators" ("UserId") VALUES (?1)',[other.user.id]);
  const admin=await (await call('/api/auth/me','GET',undefined,other.token)).json() as any;
  assert.equal(admin.role,'Admin');assert.equal(admin.roleSelectionRequired,false);
  assert.equal((await call('/api/admin/overview','GET',undefined,other.token)).status,200);
  assert.equal((await call('/api/auth/role','POST',{role:'Student'},other.token)).status,403);
  assert.equal((await (await call('/api/auth/me','GET',undefined,other.token)).json() as any).role,'Admin');
  assert.equal((await call('/api/auth/logout','POST',undefined,other.token)).status,204);
});

test('registration rejects an omitted role instead of silently defaulting to student',async()=>{
  for(const role of [undefined,'','Admin']){
    const response=await call('/api/auth/register','POST',{username:'no_role_'+(++counter),displayName:'未选身份',password,role});
    assert.equal(response.status,400);
  }
});

test("students are isolated; concurrent stale writes cannot overwrite and tombstones keep revisions", async () => {
  const a = await register(), b = await register(), path = "/api/student/state/growing-math-lessons-v1";
  const responses = await Promise.all([call(path, "PUT", { revision: 0, value: '{"topics":{"one":{"seen":true}}}' }, a.token), call(path, "PUT", { revision: 0, value: "{}" }, a.token)]);
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 409]);
  assert.deepEqual(await (await call("/api/student/state", "GET", undefined, b.token)).json(), []);
  const first = await (await call("/api/student/state", "GET", undefined, a.token)).json() as any[];
  assert.equal(first[0].revision, 1); assert.ok(first[0].updatedAt.endsWith("Z"));
  assert.equal((await call(path, "PUT", { revision: 1, value: null }, a.token)).status, 200);
  const deleted = await (await call("/api/student/state", "GET", undefined, a.token)).json() as any[];
  assert.equal(deleted[0].revision, 2); assert.equal(deleted[0].value, null);
  assert.equal((await call(path, "PUT", { revision: 1, value: "{}" }, a.token)).status, 409);
});
test("parents need binding; concurrent invitation consumption has one winner; revocation works", async () => {
  const s = await register(), p = await register("Parent"), stranger = await register("Parent");
  const report = `/api/parent/children/${s.user.id}/report`;
  assert.equal((await call(report, "GET", undefined, p.token)).status, 404);
  const code = await invite(s.token);
  const results = await Promise.all([call("/api/parent/children", "POST", { code }, p.token), call("/api/parent/children", "POST", { code }, stranger.token)]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 400]);
  const parent = results[0].ok ? p : stranger, unbound = results[0].ok ? stranger : p;
  assert.equal((await call(report, "GET", undefined, parent.token)).status, 200);
  assert.equal((await call(report, "GET", undefined, unbound.token)).status, 404);
  assert.equal((await call("/api/student/state", "GET", undefined, parent.token)).status, 403);
  assert.equal((await call(`/api/student/parents/${parent.user.id}`, "DELETE", undefined, s.token)).status, 204);
  assert.equal((await call(report, "GET", undefined, parent.token)).status, 404);
  assert.equal((await call('/api/parent/children','POST',{code},parent.token)).status,400);
  assert.equal((await call(report, "GET", undefined, parent.token)).status, 404);
});
test("expired sessions and invitations cannot authenticate or bind", async () => {
  const s = await register(), p = await register("Parent"), code = await invite(s.token);
  await pg.query('UPDATE "GrowingInvitations" SET "ExpiresAt"=strftime(\'%Y-%m-%dT%H:%M:%fZ\',\'now\',\'-1 second\') WHERE "CodeHash"=?1', [await hash(code)]);
  assert.equal((await call("/api/parent/children", "POST", { code }, p.token)).status, 400);
  await pg.query('UPDATE "GrowingSessions" SET "ExpiresAt"=strftime(\'%Y-%m-%dT%H:%M:%fZ\',\'now\',\'-1 second\') WHERE "UserId"=?1', [s.user.id]);
  assert.equal((await call("/api/auth/me", "GET", undefined, s.token)).status, 401);
});
test("secret keys, connection settings, malformed/deep JSON and missing CSRF header are rejected", async () => {
  const s = await register();
  for (const [key, value, revision] of [
    ["growing-course-ai-v1", "{}", 0], ["growing-cloud-session-v1", "{}", 0],
    ["fraction-minute-v1", '{"connection":{"apiKey":"fake-test-only"}}', 0],
    ["fraction-minute-v1", "not json", 0], ["fraction-minute-v1", "[]", 0],
    ["fraction-minute-v1", "{}", -1], ["fraction-minute-v1", "{}", 0.5],
    ["fraction-minute-v1", '{"a":'.repeat(65) + '{}' + '}'.repeat(65), 0],
  ]) assert.equal((await call("/api/student/state/" + key, "PUT", { value, revision }, s.token)).status, 400);
  assert.equal((await call("/api/auth/logout", "POST", undefined, s.token, { "X-Growing-Client": "" })).status, 400);
  const oversized = new Request("https://learn.test/api/auth/login", { method: "POST", headers: { "X-Growing-Client": "1", "Content-Length": "2200001" }, body: "{}" });
  assert.equal((await handler(oversized, env, context)).status, 413);
});
test("document count is enforced with D1 atomic batches", async () => {
  const s = await register();
  await db.batch(Array.from({length:256},(_,n)=>({sql:`INSERT INTO "GrowingDocuments" ("StudentId","Key","Value","Revision","UpdatedAt") VALUES (?1,?2,'{}',1,${nowSql})`,params:[s.user.id,'existing-'+n]})));
  assert.equal((await call("/api/student/state/growing-math-lessons-v1", "PUT", { revision: 0, value: "{}" }, s.token)).status, 413);
  const concurrent=await register();
  await db.batch(Array.from({length:255},(_,n)=>({sql:`INSERT INTO "GrowingDocuments" ("StudentId","Key","Value","Revision","UpdatedAt") VALUES (?1,?2,'{}',1,${nowSql})`,params:[concurrent.user.id,'existing-'+n]})));
  const results=await Promise.all(['growing-math-lessons-v1','growing-physics-lessons-v1'].map(key=>call('/api/student/state/'+key,'PUT',{revision:0,value:'{}'},concurrent.token)));
  assert.deepEqual(results.map(r=>r.status).sort(),[200,413]);
  assert.equal((await new Store(db).state(concurrent.user.id)).length,256);
});

test('UTF-8 document byte limits prevent D1 oversized rows before writing',async()=>{
  const s=await register();
  const value=JSON.stringify({text:'汉'.repeat(700000)});
  assert.equal((await call('/api/student/state/growing-math-lessons-v1','PUT',{revision:0,value},s.token)).status,413);
  assert.deepEqual(await new Store(db).state(s.user.id),[]);
});
test("courses including encoded paths require a student and receive isolated-storage bootstrap", async () => {
  const p = await register("Parent"), s = await register();
  for (const path of ["/learn/app-design/index.html", "/%6cearn/app-design/index.html", "/learn%2fapp-design/index.html"]) {
    assert.equal((await call(path)).status, 401);
    assert.equal((await call(path, "GET", undefined, p.token)).status, 403);
    const response = await call(path, "GET", undefined, s.token);
    assert.equal(response.status, 200); assert.ok((await response.text()).includes('/cloud-storage.js'));
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  }
  assert.equal((await call("/learn/missing.html", "GET", undefined, s.token)).status, 404);
  const rev='?assetRev=0123456789abcdefabcd';
  const cache=async (path:string,token?:string)=>(await call(path,'GET',undefined,token)).headers.get('Cache-Control');
  assert.equal(await cache('/app.js'+rev),'public, max-age=31536000, immutable');
  assert.equal(await cache('/app.js'),'public, no-cache');
  assert.equal(await cache('/index.html'+rev),'no-store');
  assert.equal(await cache('/learn/app-design/student-pages.js'+rev,s.token),'private, no-cache');
  assert.equal(await cache('/learn/app-design/student-pages.js'+rev,p.token),'no-store');
  assert.equal(await cache('/api/student/state'+rev,s.token),'no-store');
  assert.equal((await call("/")).status, 200);
});
test("native CORS is explicit and rate limiting rejects login attempts", async () => {
  for (const origin of ["https://appassets.androidplatform.net", "https://untrusted.example.org"]) {
    const response = await call("/api/auth/login", "OPTIONS", undefined, undefined, { Origin: origin });
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin.includes("appassets") ? origin : null);
  }
  limited = true;
  try { assert.equal((await call("/api/auth/login", "POST", { username: "unknown", password })).status, 429); } finally { limited = false; }
});
test("health checks runtime; readiness queries actual D1 tables", async () => {
  assert.equal((await (await call("/api/health")).json() as any).framework, "Cloudflare Workers");
  assert.equal((await call("/api/ready")).status, 200);
  const missing = await createHandler()(new Request("https://learn.test/api/ready"), env, context);
  assert.equal(missing.status, 503); assert.ok(!(await missing.text()).includes("postgres://"));
});
test("D1 rolls back all statements on a failed CAS and retries writes to different documents", async () => {
  const s=await register();
  const responses=await Promise.all([
    call('/api/student/state/growing-math-lessons-v1','PUT',{revision:0,value:'{"topics":{"a":{"seen":true}}}'},s.token),
    call('/api/student/state/growing-physics-lessons-v1','PUT',{revision:0,value:'{"topics":{"b":{"seen":true}}}'},s.token),
  ]);
  assert.deepEqual(responses.map(r=>r.status),[200,200]);
  assert.equal((await new Store(db).state(s.user.id)).length,2);
  await assert.rejects(db.batch([
    {sql:'UPDATE "GrowingDocuments" SET "Value"=\'{}\' WHERE "StudentId"=?1',params:[s.user.id]},
    {sql:'UPDATE "GrowingUsers" SET "SyncRevision"=-1 WHERE "Id"=?1',params:[s.user.id]},
  ]),/growing_sync_cas/);
  assert.ok((await new Store(db).state(s.user.id)).every(d=>d.value?.includes('seen')));
});

async function administrator() {
  const a = await register("Parent");
  await pg.query('INSERT INTO "GrowingAdministrators" ("UserId") VALUES (?1)', [a.user.id]);
  return a;
}
async function bindStudent(s: any, p: any) {
  assert.equal((await call('/api/parent/children', 'POST', { code: await invite(s.token) }, p.token)).status, 200);
}
test("admin grants are private, effective on existing sessions and revoked immediately", async () => {
  assert.equal((await call('/api/auth/register', 'POST', { username: 'public_admin', displayName: 'Admin', role: 'Admin', password })).status, 400);
  const s = await register(), p = await register('Parent'), a = await administrator();
  for (const token of [s.token,p.token]) for (const route of ['/overview','/members','/redemptions'])
    assert.equal((await call('/api/admin'+route,'GET',undefined,token)).status,403);
  assert.equal((await (await call('/api/auth/me','GET',undefined,a.token)).json() as any).role,'Admin');
  assert.equal((await (await call('/api/auth/login','POST',{username:a.name,password})).json() as any).user.role,'Admin');
  assert.equal((await call('/api/admin/overview','GET',undefined,a.token)).status,200);
  assert.equal((await call('/api/parent/children','GET',undefined,a.token)).status,200);
  assert.equal((await call('/learn/app-design/index.html','GET',undefined,a.token)).status,200);
  await pg.query('DELETE FROM "GrowingAdministrators" WHERE "UserId"=?1',[a.user.id]);
  assert.equal((await call('/api/admin/overview','GET',undefined,a.token)).status,403);
  assert.equal((await call('/learn/app-design/index.html','GET',undefined,a.token)).status,403);
});

test('admin trend fills Beijing calendar days and requires admin', async () => {
  const a = await administrator(), s = await register(), p = await register('Parent');
  assert.equal((await call('/api/admin/trend?days=7', 'GET', undefined, s.token)).status, 403);
  assert.equal((await call('/api/admin/trend?days=8', 'GET', undefined, a.token)).status, 400);
  const live = await (await call('/api/admin/trend?days=30', 'GET', undefined, a.token)).json() as any;
  assert.equal(live.points.length, 30); assert.equal(live.timezone, 'Asia/Shanghai'); assert.ok(live.points.at(-1).newMembers >= 3);
  // Fixed future days keep the exact counts independent of rows written by other tests.
  const user = crypto.randomUUID(), key = 'growing-unit-rewards-v1:trend-' + user.slice(0, 8);
  await db.query(`INSERT INTO "GrowingUsers" ("Id","Username","NormalizedName","DisplayName","Role","PasswordHash","CreatedAt") VALUES (?1,?2,?2,'trend','Student','test-only','2030-01-09T16:30:00.000Z')`, [user, 'trend_' + user.slice(0, 8)]);
  for (const [day, subject] of [['2030-01-03', '数学'], ['2030-01-04', '数学'], ['2030-01-04', '英语'], ['2030-01-09', '数学']])
    await db.query('INSERT INTO "GrowingDailySnapshots" ("StudentId","Day","Subject","Read","Mastered","Practice") VALUES (?1,?2,?3,0,0,0)', [s.user.id, day, subject]);
  for (const [entry, at] of [['early', '2030-01-03T15:30:00.000Z'], ['first', '2030-01-03T16:30:00.000Z']])
    await db.query(`INSERT INTO "GrowingRewardConfirmations" ("Id","StudentId","ParentId","DocumentKey","EntryHash","Kind","Amount","ClaimedParent","ClaimedAt","ConfirmedAt") VALUES (?1,?2,?3,?4,?5,'cash',1,'trend',?6,?6)`, [crypto.randomUUID(), s.user.id, p.user.id, key, entry, at]);
  try {
    const trend = await new Administration(db).trend(7, new Date('2030-01-10T04:00:00Z'));
    assert.deepEqual(trend.points.map(point => point.day), ['2030-01-04', '2030-01-05', '2030-01-06', '2030-01-07', '2030-01-08', '2030-01-09', '2030-01-10']);
    assert.deepEqual(trend.points.map(point => [point.syncedStudents, point.newMembers, point.confirmations]), [[1, 0, 1], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [1, 0, 0], [0, 1, 0]]);
  } finally {
    await db.query('DELETE FROM "GrowingRewardConfirmations" WHERE "StudentId"=?1 AND "DocumentKey"=?2', [s.user.id, key]);
    await db.query('DELETE FROM "GrowingDailySnapshots" WHERE "StudentId"=?1', [s.user.id]);
    await db.query('DELETE FROM "GrowingUsers" WHERE "Id"=?1', [user]);
  }
});

test('admin overview counts synced students from Beijing-day snapshots like trend', async () => {
  const s = await register(), t = await register();
  const rows = [[s.user.id, '2031-01-03', '数学'], [s.user.id, '2031-01-04', '数学'], [s.user.id, '2031-01-04', '英语'], [t.user.id, '2031-01-10', '数学'], [t.user.id, '2031-01-11', '数学']];
  for (const [student, day, subject] of rows)
    await db.query('INSERT INTO "GrowingDailySnapshots" ("StudentId","Day","Subject","Read","Mastered","Practice") VALUES (?1,?2,?3,0,0,0)', [student, day, subject]);
  try {
    const admin = new Administration(db);
    // 2031-01-10 12:00 Beijing: window 01-04..01-10 holds both students; several subjects on one day count once.
    assert.equal(Number((await admin.overview(new Date('2031-01-10T04:00:00Z'))).syncedThisWeek), 2);
    // 2031-01-10T16:30Z is already 01-11 in Beijing: window 01-05..01-11 drops s.
    assert.equal(Number((await admin.overview(new Date('2031-01-10T16:30:00Z'))).syncedThisWeek), 1);
    const trend = await admin.trend(7, new Date('2031-01-10T16:30:00Z'));
    assert.equal(trend.points.at(-1)!.syncedStudents, 1);
  } finally {
    await db.query('DELETE FROM "GrowingDailySnapshots" WHERE "StudentId" IN (?1,?2)', [s.user.id, t.user.id]);
  }
});

test('admins view all courses and unbound student reports without impersonating students or parents',async()=>{
  const a=await administrator(),s=await register(),p=await register('Parent');
  for(const path of ['/learn/app-design/index.html','/%6cearn/app-design/index.html','/learn%2fapp-design/index.html']){
    const response=await call(path,'GET',undefined,a.token);
    assert.equal(response.status,200);
    assert.ok((await response.text()).includes('/cloud-storage.js'));
    assert.equal((await call(path,'HEAD',undefined,a.token)).status,200);
  }
  for(const suffix of ['report','growth?days=7','rewards']){
    const path='/api/parent/children/'+s.user.id+'/'+suffix;
    assert.equal((await call(path,'GET',undefined,a.token)).status,200);
    assert.equal((await call(path,'GET',undefined,p.token)).status,404);
    assert.equal((await call(path,'GET',undefined,s.token)).status,403);
  }
  assert.equal((await call('/api/parent/children/'+p.user.id+'/report','GET',undefined,a.token)).status,404);
  assert.equal((await call('/api/student/state','GET',undefined,a.token)).status,403);
  assert.equal((await call('/api/student/state/growing-math-lessons-v1','PUT',{revision:0,value:'{}'},a.token)).status,403);
  assert.equal((await call('/api/parent/children/'+s.user.id+'/confirm-redemption','POST',{},a.token)).status,403);
  await bindStudent(s,a);
  assert.equal((await (await call('/api/parent/children','GET',undefined,a.token)).json() as any[])[0].id,s.user.id);
  assert.deepEqual(await new Store(db).state(s.user.id),[]);
  await pg.query('DELETE FROM "GrowingAdministrators" WHERE "UserId"=?1',[a.user.id]);
  assert.equal((await call('/learn/app-design/index.html','GET',undefined,a.token)).status,403);
});
test("admin member filters, pagination and details expose safe profiles and family relationships", async () => {
  const a=await administrator(),s=await register(),p=await register('Parent');await bindStudent(s,p);
  let data=await (await call('/api/admin/members?q='+s.name+'&role=Student','GET',undefined,a.token)).json() as any;
  assert.equal(data.total,1);assert.equal(data.rows[0].id,s.user.id);assert.equal(data.rows[0].connections,1);assert.equal(data.rows[0].mastered,null);
  assert.ok(!JSON.stringify(data).match(/password|TokenHash|token/i));
  data=await (await call('/api/admin/members?role=Student','GET',undefined,a.token)).json() as any;
  assert.ok(data.rows.every((r:any)=>r.role==='Student'));assert.ok(data.rows.length<=20);
  for(let i=0;i<21;i++) {
    const name='page_'+(++counter);
    await pg.query('INSERT INTO "GrowingUsers" ("Id","Username","NormalizedName","DisplayName","Role","PasswordHash","CreatedAt") SELECT ?1,?2,upper(?2),?2,\'Student\',"PasswordHash",?4 FROM "GrowingUsers" WHERE "Id"=?3',[crypto.randomUUID(),name,s.user.id,new Date().toISOString()]);
  }
  const first=await (await call('/api/admin/members?role=Student&page=1','GET',undefined,a.token)).json() as any;
  const second=await (await call('/api/admin/members?role=Student&page=2','GET',undefined,a.token)).json() as any;
  assert.equal(first.rows.length,20);assert.ok(second.rows.length>0);assert.equal(first.total,second.total);
  assert.ok(second.rows.every((row:any)=>!first.rows.some((f:any)=>f.id===row.id)));
  assert.equal((await (await call('/api/admin/members?q='+s.name+'&page=2','GET',undefined,a.token)).json() as any).rows.length,0);
  assert.equal((await (await call('/api/admin/members/'+s.user.id,'GET',undefined,a.token)).json() as any).parents[0].id,p.user.id);
  assert.equal((await (await call('/api/admin/members/'+p.user.id,'GET',undefined,a.token)).json() as any).children[0].id,s.user.id);
  for(const route of ['/members?page=0','/members?role=Root','/members?q='+('x'.repeat(41)),'/redemptions?student=bad'])
    assert.equal((await call('/api/admin'+route,'GET',undefined,a.token)).status,400);
  assert.equal((await call('/api/admin/members/not-a-uuid','GET',undefined,a.token)).status,404);
  assert.equal((await call('/api/admin/students/'+p.user.id+'/report','GET',undefined,a.token)).status,404);
});
test('admin adds existing students to a chosen parent without credentials, preserving other families, sessions and data',async()=>{
  const a=await administrator(),p=await register('Parent'),other=await register('Parent'),s=await register(),second=await register();
  await bindStudent(s,other);
  await call('/api/student/state/growing-math-lessons-v1','PUT',{revision:0,value:'{"topics":{"admin-child-sentinel":{"seen":true}}}'},s.token);
  const store=new Store(db),before=await store.state(s.user.id),oldUser=await store.findUser(s.name.toUpperCase());
  const path='/api/admin/members/'+p.user.id+'/children';
  for(const child of [s,second]){
    const response=await call(path,'POST',{studentId:child.user.id},a.token);
    assert.equal(response.status,200);assert.deepEqual(await response.json(),{studentId:child.user.id});
  }
  const links=await db.query('SELECT * FROM "GrowingFamilyLinks" WHERE "ParentId"=?1 ORDER BY "StudentId"',[p.user.id]);
  const duplicate=await Promise.all([call(path,'POST',{studentId:s.user.id},a.token),call(path,'POST',{studentId:s.user.id},a.token)]);
  assert.ok(duplicate.every(r=>r.status===200));
  assert.deepEqual(await db.query('SELECT * FROM "GrowingFamilyLinks" WHERE "ParentId"=?1 ORDER BY "StudentId"',[p.user.id]),links);
  assert.deepEqual((await store.parents(s.user.id)).map((u:any)=>u.id).sort(),[p.user.id,other.user.id].sort());
  const children=await (await call('/api/parent/children','GET',undefined,p.token)).json() as any[];
  assert.deepEqual(children.map(u=>u.id).sort(),[s.user.id,second.user.id].sort());
  assert.equal((await call('/api/parent/children/'+s.user.id+'/report','GET',undefined,p.token)).status,200);
  assert.deepEqual(await store.state(s.user.id),before);assert.deepEqual(await store.findUser(s.name.toUpperCase()),oldUser);
  for(const token of [p.token,s.token,other.token])assert.equal((await call('/api/auth/me','GET',undefined,token)).status,200);
  const detail=await (await call('/api/admin/members/'+p.user.id,'GET',undefined,a.token)).json() as any;
  assert.equal(detail.children.length,2);
});

test('only admins may add children and both targets must be confirmed parent/student accounts',async()=>{
  const a=await administrator(),p=await register('Parent'),s=await register(),path='/api/admin/members/'+p.user.id+'/children',input={studentId:s.user.id};
  assert.equal((await call(path,'POST',input)).status,401);
  for(const token of [p.token,s.token])assert.equal((await call(path,'POST',input,token)).status,403);
  assert.equal((await call(path,'POST',input,a.token,{'X-Growing-Client':''})).status,400);
  for(const data of [{},{studentId:123},{studentId:'bad'},{studentId:p.user.id},{studentId:a.user.id},{studentId:crypto.randomUUID()}])
    assert.equal((await call(path,'POST',data,a.token)).status,400);
  for(const parent of [s.user.id,a.user.id,crypto.randomUUID()])
    assert.equal((await call('/api/admin/members/'+parent+'/children','POST',input,a.token)).status,400);
  assert.equal((await call('/api/admin/members/not-a-uuid/children','POST',input,a.token)).status,404);
  assert.equal((await call(path,'GET',undefined,a.token)).status,404);
  assert.equal((await call('/api/parent/children/account','POST',input,p.token)).status,400);
  assert.equal((await call('/api/parent/children','POST',input,p.token)).status,400);
  for(const target of [p,s]){
    await db.query('UPDATE "GrowingUsers" SET "RoleConfirmed"=0 WHERE "Id"=?1',[target.user.id]);
    assert.equal((await call(path,'POST',input,a.token)).status,400);
    await db.query('UPDATE "GrowingUsers" SET "RoleConfirmed"=1 WHERE "Id"=?1',[target.user.id]);
  }
  assert.deepEqual(await new Store(db).children(p.user.id),[]);
});

test('admin removes only the chosen parent-child link, revoking access while preserving accounts, data and ledger',async()=>{
  const a=await administrator(),p=await register('Parent'),other=await register('Parent'),s=await register(),second=await register();
  const admin=new Administration(db),store=new Store(db);
  await admin.addChild(p.user.id,s.user.id);await admin.addChild(p.user.id,second.user.id);await admin.addChild(other.user.id,s.user.id);
  await call('/api/student/state/growing-math-lessons-v1','PUT',{revision:0,value:'{"topics":{"remove-child-sentinel":{"seen":true}}}'},s.token);
  const before=await store.state(s.user.id),oldUser=await store.findUser(s.name.toUpperCase()),ledgerId=crypto.randomUUID();
  await db.query(`INSERT INTO "GrowingRewardConfirmations" ("Id","StudentId","ParentId","DocumentKey","EntryHash","Kind","Amount","ClaimedParent","ClaimedAt") VALUES (?1,?2,?3,'growing-unit-rewards-v1:math-8a-01',?4,'game',10,'家长','2026-11-03T00:00:00Z')`,[ledgerId,s.user.id,p.user.id,'b'.repeat(64)]);
  const path='/api/admin/members/'+p.user.id+'/children/'+s.user.id;
  const response=await call(path,'DELETE',undefined,a.token);assert.equal(response.status,200);assert.deepEqual(await response.json(),{removed:true});
  assert.deepEqual((await store.children(p.user.id)).map((c:any)=>c.id),[second.user.id]);
  assert.deepEqual((await store.parents(s.user.id)).map((c:any)=>c.id),[other.user.id]);
  for(const suffix of ['report','growth','rewards'])assert.equal((await call('/api/parent/children/'+s.user.id+'/'+suffix,'GET',undefined,p.token)).status,404);
  assert.equal((await call('/api/parent/children/'+s.user.id+'/report','GET',undefined,other.token)).status,200);
  assert.equal((await call('/api/parent/children/'+second.user.id+'/report','GET',undefined,p.token)).status,200);
  assert.deepEqual(await store.state(s.user.id),before);assert.deepEqual(await store.findUser(s.name.toUpperCase()),oldUser);
  assert.equal((await admin.confirmations(1,s.user.id,p.user.id)).rows.length,1);
  for(const token of [p.token,s.token,other.token])assert.equal((await call('/api/auth/me','GET',undefined,token)).status,200);
  assert.equal((await call(path,'DELETE',undefined,a.token)).status,404);
  assert.equal((await call('/api/admin/members/'+p.user.id+'/children','POST',{studentId:s.user.id},a.token)).status,200);
  assert.equal((await call('/api/parent/children/'+s.user.id+'/report','GET',undefined,p.token)).status,200);
});

test('child removal enforces admin authority, valid IDs and existing parent/student relationships',async()=>{
  const a=await administrator(),p=await register('Parent'),s=await register(),admin=new Administration(db),store=new Store(db);
  await admin.addChild(p.user.id,s.user.id);await bindStudent(s,a);
  const path='/api/admin/members/'+p.user.id+'/children/'+s.user.id;
  assert.equal((await call(path,'DELETE')).status,401);
  for(const token of [p.token,s.token])assert.equal((await call(path,'DELETE',undefined,token)).status,403);
  assert.equal((await call(path,'DELETE',undefined,a.token,{'X-Growing-Client':''})).status,400);
  for(const [parent,child] of [['bad',s.user.id],[p.user.id,'bad'],[crypto.randomUUID(),s.user.id],[p.user.id,crypto.randomUUID()],[s.user.id,p.user.id],[a.user.id,s.user.id],[p.user.id,a.user.id]])
    assert.equal((await call('/api/admin/members/'+parent+'/children/'+child,'DELETE',undefined,a.token)).status,404);
  assert.equal((await call(path,'GET',undefined,a.token)).status,404);
  assert.equal((await call(path,'POST',{},a.token)).status,404);
  assert.equal((await store.children(p.user.id)).length,1);assert.equal((await store.children(a.user.id)).length,1);
  await admin.changeRole(p.user.id,'Parent','Student');
  assert.equal((await call(path,'DELETE',undefined,a.token)).status,404);
  assert.equal((await store.children(a.user.id)).length,1);
});

test('admin child binding rejects stale roles without recreating removed family relationships',async()=>{
  const a=await administrator(),p=await register('Parent'),s=await register(),admin=new Administration(db);
  await admin.addChild(p.user.id,s.user.id);
  await admin.changeRole(s.user.id,'Student','Parent');
  await assert.rejects(admin.addChild(p.user.id,s.user.id),/账号类型可能已变化/);
  await admin.changeRole(s.user.id,'Parent','Student');
  await admin.addChild(p.user.id,s.user.id);
  await admin.changeRole(p.user.id,'Parent','Student');
  await assert.rejects(admin.addChild(p.user.id,s.user.id),/账号类型可能已变化/);
  assert.deepEqual(await new Store(db).children(p.user.id),[]);
  assert.deepEqual(await new Store(db).parents(s.user.id),[]);
});

test('admin changes Student to Parent and back, revoking sessions and bindings while preserving learning and ledger history',async()=>{
  const a=await administrator(),s=await register(),p=await register('Parent'),child=await register();await bindStudent(s,p);
  const store=new Store(db),path='/api/admin/members/'+s.user.id+'/role';
  const second=await (await call('/api/auth/login','POST',{username:s.name,password})).json() as any;
  await call('/api/student/state/growing-math-lessons-v1','PUT',{revision:0,value:'{"topics":{"role-change-sentinel":{"seen":true}}}'},s.token);
  const before=await store.state(s.user.id),oldUser=(await store.findUser(s.name.toUpperCase()))!,code=await invite(s.token);
  const ledgerId=crypto.randomUUID();
  await db.query(`INSERT INTO "GrowingRewardConfirmations" ("Id","StudentId","ParentId","DocumentKey","EntryHash","Kind","Amount","ClaimedParent","ClaimedAt") VALUES (?1,?2,?3,'growing-unit-rewards-v1:math-8a-01',?4,'game',10,'家长','2026-11-03T00:00:00Z')`,[ledgerId,s.user.id,p.user.id,'a'.repeat(64)]);
  let response=await call(path,'POST',{expectedRole:'Student',role:'Parent'},a.token);
  assert.equal(response.status,200);assert.deepEqual(await response.json(),{changed:true,role:'Parent'});
  for(const token of [s.token,second.token])assert.equal((await call('/api/auth/me','GET',undefined,token)).status,401);
  assert.deepEqual(await store.parents(s.user.id),[]);assert.deepEqual(await store.children(p.user.id),[]);
  assert.equal((await call('/api/parent/children/'+s.user.id+'/report','GET',undefined,p.token)).status,404);
  assert.equal((await call('/api/parent/children','POST',{code},p.token)).status,400);
  const parentLogin=await (await call('/api/auth/login','POST',{username:s.name,password})).json() as any;
  assert.equal(parentLogin.user.role,'Parent');assert.equal(parentLogin.user.roleSelectionRequired,false);
  assert.equal((await call('/api/student/state','GET',undefined,parentLogin.token)).status,403);
  const parents=await (await call('/api/admin/members?q='+s.name+'&role=Parent','GET',undefined,a.token)).json() as any;
  assert.equal(parents.total,1);assert.equal(parents.rows[0].role,'Parent');assert.equal(parents.rows[0].connections,0);
  assert.deepEqual((await (await call('/api/admin/members/'+s.user.id,'GET',undefined,a.token)).json() as any).children,[]);
  await assert.rejects(store.createSession(await hash('stale-role-proof'),s.user.id,new Date(Date.now()+60000).toISOString(),oldUser.passwordHash,'Student'),/登录信息已变更/);
  await assert.rejects(store.invite(s.user.id,await hash('stale-student-invite'),new Date(Date.now()+60000).toISOString()),/身份已变更/);
  await assert.rejects(store.bindStudent(p.user.id,s.user.id),/身份已变更/);
  await bindStudent(child,{token:parentLogin.token});
  // An outdated administrator form cannot revoke the fresh session or new binding.
  assert.equal((await call(path,'POST',{expectedRole:'Student',role:'Parent'},a.token)).status,409);
  assert.equal((await call('/api/auth/me','GET',undefined,parentLogin.token)).status,200);
  assert.equal((await store.children(s.user.id))[0].id,child.user.id);
  response=await call(path,'POST',{expectedRole:'Parent',role:'Student'},a.token);assert.equal(response.status,200);
  assert.equal((await call('/api/auth/me','GET',undefined,parentLogin.token)).status,401);
  assert.deepEqual(await store.children(s.user.id),[]);assert.deepEqual(await store.parents(child.user.id),[]);
  const studentLogin=await (await call('/api/auth/login','POST',{username:s.name,password})).json() as any;
  assert.equal(studentLogin.user.role,'Student');assert.equal(studentLogin.user.roleSelectionRequired,false);
  assert.deepEqual(await (await call('/api/student/state','GET',undefined,studentLogin.token)).json(),before);
  assert.equal((await db.query('SELECT "Id" FROM "GrowingRewardConfirmations" WHERE "Id"=?1',[ledgerId])).length,1);
  assert.equal((await call('/api/auth/me','GET',undefined,p.token)).status,200);
  assert.equal((await call('/api/auth/me','GET',undefined,a.token)).status,200);
});

test('parent conversion removes only its bindings and prevents stale in-flight binding requests',async()=>{
  const a=await administrator(),p=await register('Parent'),other=await register('Parent'),s=await register();
  await bindStudent(s,p);await bindStudent(s,other);const code=await invite(s.token),store=new Store(db);
  assert.equal((await call('/api/admin/members/'+p.user.id+'/role','POST',{expectedRole:'Parent',role:'Student'},a.token)).status,200);
  assert.deepEqual((await store.parents(s.user.id)).map(p=>p.id),[other.user.id]);
  await assert.rejects(store.bindStudent(p.user.id,s.user.id),/身份已变更/);
  await assert.rejects(store.bind(p.user.id,await hash(code)),/绑定码已失效/);
  assert.equal((await call('/api/parent/children','POST',{code},other.token)).status,200);
  // Older administrator accounts can bind without choosing a Student/Parent identity.
  await db.query('UPDATE "GrowingUsers" SET "RoleConfirmed"=0 WHERE "Id"=?1',[a.user.id]);
  assert.equal((await call('/api/parent/children','POST',{code:await invite(s.token)},a.token)).status,200);
  assert.equal((await store.bindStudent(a.user.id,s.user.id)).studentId,s.user.id);
  const logged=await (await call('/api/auth/login','POST',{username:p.name,password})).json() as any;
  assert.equal(logged.user.role,'Student');assert.equal((await call('/api/parent/children','GET',undefined,logged.token)).status,403);
  assert.deepEqual(await (await call('/api/student/state','GET',undefined,logged.token)).json(),[]);
});

test('role changes require administrator, valid roles and a current form; admin identities are protected',async()=>{
  const a=await administrator(),s=await register(),p=await register('Parent'),path='/api/admin/members/'+s.user.id+'/role';
  const input={expectedRole:'Student',role:'Parent'};
  assert.equal((await call(path,'POST',input)).status,401);
  for(const token of [s.token,p.token])assert.equal((await call(path,'POST',input,token)).status,403);
  assert.equal((await call(path,'POST',input,a.token,{'X-Growing-Client':''})).status,400);
  for(const data of [{},{role:'Parent'},{...input,role:'Admin'},{...input,role:'student'},{...input,role:3},{...input,expectedRole:'Admin'},{...input,expectedRole:null},{expectedRole:'Student',role:'Student'}])
    assert.equal((await call(path,'POST',data,a.token)).status,400);
  assert.equal((await call('/api/admin/members/'+a.user.id+'/role','POST',{expectedRole:'Parent',role:'Student'},a.token)).status,403);
  assert.equal((await call('/api/admin/members/'+crypto.randomUUID()+'/role','POST',input,a.token)).status,404);
  assert.equal((await call('/api/admin/members/bad-id/role','POST',input,a.token)).status,404);
  assert.equal((await call(path,'GET',undefined,a.token)).status,404);
  assert.equal((await call(path,'POST',{expectedRole:'Parent',role:'Student'},a.token)).status,409);
  assert.equal((await call('/api/auth/me','GET',undefined,s.token)).status,200);
  assert.equal((await call('/api/auth/me','GET',undefined,a.token)).status,200);
});

test('role transaction failure preserves sessions, original role and family links',async()=>{
  const a=await administrator(),s=await register(),p=await register('Parent');await bindStudent(s,p);const code=await invite(s.token);
  const failing:Database={...db,batch:statements=>db.batch([...statements,{sql:'SELECT * FROM MissingRoleChangeTable'}])};
  await assert.rejects(new Administration(failing).changeRole(s.user.id,'Student','Parent'));
  assert.equal((await new Store(db).findUser(s.name.toUpperCase()))!.role,'Student');
  assert.equal((await new Store(db).parents(s.user.id))[0].id,p.user.id);
  assert.equal((await call('/api/auth/me','GET',undefined,s.token)).status,200);
  assert.equal((await call('/api/parent/children','POST',{code},p.token)).status,200);
  assert.equal((await call('/api/auth/me','GET',undefined,a.token)).status,200);
});

test('admin password changes revoke all target sessions, preserve student records and reject stale login proofs',async()=>{
  const a=await administrator(),s=await register(),p=await register('Parent');await bindStudent(s,p);
  const second=await (await call('/api/auth/login','POST',{username:s.name,password})).json() as any;
  await call('/api/student/state/growing-math-lessons-v1','PUT',{revision:0,value:'{"topics":{"sentinel":{"seen":true}}}'},s.token);
  const before=await new Store(db).state(s.user.id),oldHash=(await new Store(db).findUser(s.name.toUpperCase()))!.passwordHash;
  const newPassword='Changed-Test-Only-1987!';
  const changed=await call('/api/admin/members/'+s.user.id+'/password','POST',{newPassword,confirmPassword:newPassword},a.token);
  assert.equal(changed.status,200);assert.deepEqual(await changed.json(),{changed:true,reauthenticate:false});
  for(const token of [s.token,second.token])assert.equal((await call('/api/auth/me','GET',undefined,token)).status,401);
  assert.equal((await call('/api/auth/login','POST',{username:s.name,password})).status,401);
  const logged=await (await call('/api/auth/login','POST',{username:s.name,password:newPassword})).json() as any;
  assert.equal(logged.user.id,s.user.id);assert.equal(logged.user.role,'Student');
  assert.deepEqual(await new Store(db).state(s.user.id),before);assert.equal((await new Store(db).parents(s.user.id))[0].id,p.user.id);
  const updated=(await new Store(db).findUser(s.name.toUpperCase()))!;
  assert.notEqual(updated.passwordHash,oldHash);assert.ok(!updated.passwordHash.includes(newPassword));assert(await verifyPassword(newPassword,updated.passwordHash));
  await assert.rejects(new Store(db).createSession(await hash('stale-login-proof'),s.user.id,new Date(Date.now()+60000).toISOString(),oldHash,'Student'),/登录信息已变更/);
  assert.equal((await call('/api/auth/me','GET',undefined,a.token)).status,200);
});

test('password reset requires administrator and matching valid passwords; rejected input leaves credentials intact',async()=>{
  const a=await administrator(),s=await register(),p=await register('Parent'),path='/api/admin/members/'+s.user.id+'/password';
  const input={newPassword:'Valid-Test-Only-1987!',confirmPassword:'Valid-Test-Only-1987!'};
  assert.equal((await call(path,'POST',input)).status,401);
  for(const token of [s.token,p.token])assert.equal((await call(path,'POST',input,token)).status,403);
  assert.equal((await call(path,'POST',input,a.token,{'X-Growing-Client':''})).status,400);
  for(const data of [{},{newPassword:123,confirmPassword:123},{newPassword:'short',confirmPassword:'short'},{newPassword:' '.repeat(8),confirmPassword:' '.repeat(8)},{newPassword:'x'.repeat(129),confirmPassword:'x'.repeat(129)},{...input,confirmPassword:'different'}])
    assert.equal((await call(path,'POST',data,a.token)).status,400);
  assert.equal((await call('/api/admin/members/'+crypto.randomUUID()+'/password','POST',input,a.token)).status,404);
  assert.equal((await call('/api/admin/members/not-a-uuid/password','POST',input,a.token)).status,404);
  assert.equal((await call(path,'GET',undefined,a.token)).status,404);
  assert.equal((await call('/api/auth/me','GET',undefined,s.token)).status,200);
  assert.equal((await call('/api/auth/login','POST',{username:s.name,password})).status,200);
});

test('admins can reset parent, other admin and own passwords without changing roles or family links',async()=>{
  const a=await administrator(),p=await register('Parent'),other=await administrator(),s=await register();await bindStudent(s,p);
  const newPassword='New-Role-Test-Only-1987!';
  for(const member of [p,other,a]){
    const response=await call('/api/admin/members/'+member.user.id+'/password','POST',{newPassword,confirmPassword:newPassword},a.token);
    assert.equal(response.status,200);assert.equal((await response.json() as any).reauthenticate,member===a);
    if(member===a)assert.ok(response.headers.get('Set-Cookie')?.includes('Max-Age=0'));
    assert.equal((await call('/api/auth/me','GET',undefined,member.token)).status,401);
    const login=await call('/api/auth/login','POST',{username:member.name,password:newPassword});assert.equal(login.status,200);
    const result=await login.json() as any;assert.equal(result.user.role,member===p?'Parent':'Admin');
    if(member===p)assert.equal((await (await call('/api/parent/children','GET',undefined,result.token)).json() as any[])[0].id,s.user.id);
  }
});

test('password and session revocation roll back together when the database transaction fails',async()=>{
  const s=await register(),original=(await new Store(db).findUser(s.name.toUpperCase()))!.passwordHash;
  const failing=new Store({...db,batch:statements=>db.batch([...statements,{sql:'SELECT * FROM "__password_reset_test_missing_table__"'}])});
  await assert.rejects(failing.changePassword(s.user.id,await passwordHash('Rollback-Test-Only-1987!')));
  assert.equal((await new Store(db).findUser(s.name.toUpperCase()))!.passwordHash,original);
  assert.equal((await call('/api/auth/me','GET',undefined,s.token)).status,200);
});

test("daily growth snapshots use Shanghai dates, preserve gaps and allow reset decreases", async () => {
  const a=await administrator(),s=await register(),p=await register('Parent');await bindStudent(s,p);
  const path='/api/student/state/growing-math-lessons-v1';
  const value=JSON.stringify({topics:{one:{seen:true,bestQuiz:3,attempts:[{score:9,feedback:'正确',criticalErrors:[]}]}}});
  assert.equal((await call(path,'PUT',{revision:0,value},s.token)).status,200);
  const snapshots=await pg.query<any>('SELECT "Day" AS day,"Mastered" AS mastered FROM "GrowingDailySnapshots" WHERE "StudentId"=?1',[s.user.id]);
  assert.equal(snapshots.rows.length,3);
  const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10);assert.ok(snapshots.rows.every(r=>r.day===today));
  let data=await (await call('/api/admin/students/'+s.user.id+'/report?days=7','GET',undefined,a.token)).json() as any;
  assert.equal(data.growth.points.length,7);assert.equal(data.growth.points[0].subjects[0].mastered,null);
  assert.equal(data.growth.points[6].subjects[0].mastered,1);
  assert.equal((await call(path,'PUT',{revision:0,value:'{}'},s.token)).status,409);
  data=await (await call('/api/parent/children/'+s.user.id+'/growth?days=7','GET',undefined,p.token)).json() as any;
  assert.equal(data.points[6].subjects[0].mastered,1);
  assert.equal((await call(path,'PUT',{revision:1,value:'{}'},s.token)).status,200);
  const yesterday=new Date(Date.parse(today+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  await call('/api/student/state/growing-activity-v1:'+crypto.randomUUID(),'PUT',{revision:0,value:JSON.stringify({days:{[yesterday]:{'数学':120}}})},s.token);
  data=await (await call('/api/admin/students/'+s.user.id+'/report?days=7','GET',undefined,a.token)).json() as any;
  assert.equal(data.growth.points[6].subjects[0].mastered,0);assert.equal(data.growth.points[5].subjects[0].mastered,null);assert.equal(data.growth.points[5].subjects[0].minutes,2);
  assert.equal((await call('/api/parent/children/'+s.user.id+'/growth?days=365','GET',undefined,p.token)).status,400);
});
test("parent confirmations verify stored rewards and binding, are idempotent and survive source deletion", async () => {
  const a=await administrator(),s=await register(),p=await register('Parent'),other=await register('Parent');await bindStudent(s,p);
  const key='growing-unit-rewards-v1:math-8a-03',prefix='/api/parent/children/'+s.user.id;
  const entry={kind:'cash',amount:250,parent:'自填妈妈',at:Date.now()};
  await call('/api/student/state/'+key,'PUT',{revision:0,value:JSON.stringify({version:1,paidCash:250,paidGame:5,history:[entry,entry,{legacy:true,cash:100},{kind:'cash',amount:-10,parent:'fake',at:1}]})},s.token);
  let data=await (await call(prefix+'/rewards','GET',undefined,p.token)).json() as any;
  assert.equal(data.entries.length,1);assert.equal(data.entries[0].confirmation,null);assert.equal(data.invalid,1);assert.equal(data.summaries[0].legacy,true);
  const payload={documentKey:key,hash:data.entries[0].hash,confirm:true,amount:999999,parentId:other.user.id};
  assert.equal((await call(prefix+'/rewards','GET',undefined,other.token)).status,404);
  assert.equal((await call(prefix+'/confirm-redemption','POST',payload,other.token)).status,404);
  for(const token of [s.token,a.token])assert.equal((await call(prefix+'/confirm-redemption','POST',payload,token)).status,403);
  assert.equal((await call(prefix+'/confirm-redemption','POST',{...payload,confirm:false},p.token)).status,400);
  assert.equal((await call(prefix+'/confirm-redemption','POST',{...payload,hash:'0'.repeat(64)},p.token)).status,409);
  const responses=await Promise.all([call(prefix+'/confirm-redemption','POST',payload,p.token),call(prefix+'/confirm-redemption','POST',payload,p.token)]);
  assert.ok(responses.every(r=>r.status===200));
  assert.deepEqual((await Promise.all(responses.map(r=>r.json() as any))).map(r=>r.alreadyConfirmed).sort(),[false,true]);
  data=await (await call(prefix+'/rewards','GET',undefined,p.token)).json() as any;
  assert.equal(data.confirmations.length,1);assert.equal(data.confirmations[0].amount,250);assert.equal(data.confirmations[0].parentId,p.user.id);assert.equal(data.entries[0].confirmation.parentName,p.user.displayName);
  await call('/api/student/state/'+key,'PUT',{revision:1,value:null},s.token);
  data=await (await call(prefix+'/rewards','GET',undefined,p.token)).json() as any;
  assert.equal(data.entries.length,0);assert.equal(data.confirmations.length,1);
  const ledger=await (await call('/api/admin/redemptions?student='+s.user.id+'&parent='+p.user.id,'GET',undefined,a.token)).json() as any;
  assert.equal(ledger.total,1);assert.equal(ledger.rows[0].parentUsername,p.name);
  const overview=await (await call('/api/admin/overview','GET',undefined,a.token)).json() as any;
  assert.ok(overview.confirmations>=1);assert.ok(overview.cashCents>=250);
  await call('/api/student/parents/'+p.user.id,'DELETE',undefined,s.token);
  assert.equal((await call(prefix+'/confirm-redemption','POST',payload,p.token)).status,404);
  assert.equal((await call(prefix+'/growth','GET',undefined,p.token)).status,404);
  assert.equal((await (await call('/api/admin/redemptions?student='+s.user.id,'GET',undefined,a.token)).json() as any).total,1);
});

test('rankings use real D1 scoring, ties, privacy, pagination and bound-parent authorization',async()=>{
  const a=await register(),b=await register(),c=await register(),parent=await register('Parent'),stranger=await register('Parent');
  const rule=rankingRules.find(r=>r.id==='physics-8a-05')!;
  const saveDiagnosis=async(s:any)=>{
    const graph=diagnosis.graph(diagnosisRules.physics);
    let session=diagnosis.createAssessment(graph,rule.diagnosisTopics!),view;
    while((view=diagnosis.inspect(graph,session)).next){const q=view.next.question;session=diagnosis.answer(graph,session,q.id,q.answer);}
    const value=JSON.stringify({version:1,records:Object.fromEntries(rule.diagnosisTopics!.map(id=>[id,session]))});
    const response=await call('/api/student/state/growing-diagnosis-v1:'+rule.id,'PUT',{revision:0,value},s.token);
    assert.equal(response.status,200,await response.clone().text());
  };
  const save=async(s:any,quiz:number,revision=0)=>{
    const topics=Object.fromEntries(rule.topics!.map(id=>[id,{seen:true,bestQuiz:quiz,attempts:[{score:10,feedback:'解释准确',criticalErrors:[]}]}]));
    const response=await call('/api/student/state/growing-physics-lessons-v1','PUT',{revision,value:JSON.stringify({topics})},s.token);
    assert.equal(response.status,200,await response.clone().text());
  };
  await save(a,3);await save(b,3);await save(c,0);
  await saveDiagnosis(a);await saveDiagnosis(b);
  // Old cached totals must not control the score, order or ties after a weight change.
  await db.query('UPDATE "GrowingRankings" SET "Score"=CASE "StudentId" WHEN ?1 THEN 3000 WHEN ?2 THEN 0 ELSE 10000 END WHERE "StudentId" IN (?1,?2,?3)',[a.user.id,b.user.id,c.user.id]);
  const path='/api/student/rankings?board='+rule.id;
  const first=await (await call(path,'GET',undefined,a.token)).json() as any;
  assert.equal(first.self.rank,1);assert.equal(first.self.score,100);assert.equal(first.total,3);
  assert.equal(first.self.diagnosisPercent,100);assert.equal(first.self.testPercent,100);
  assert.deepEqual(first.rows.map((r:any)=>r.rank),[1,1,3]);
  assert.equal(first.rows.filter((r:any)=>r.isSelf).length,1);
  const text=JSON.stringify(first);for(const secret of [a.user.id,b.user.id,c.user.id,b.name,c.name,'解释准确','passwordHash'])assert.ok(!text.includes(secret));
  assert.ok(first.rows.filter((r:any)=>!r.isSelf).every((r:any)=>/^同学 [A-F0-9]{8}$/.test(r.label)));
  const overview=await (await call('/api/student/rankings','GET',undefined,a.token)).json() as any;
  assert.deepEqual(overview.boards.map((r:any)=>r.id).sort(),[rule.id,'physics:upper'].sort());
  assert.equal(overview.boards.find((r:any)=>r.id===rule.id).score,100);
  assert.equal(overview.formula,'英语：必会词35分＋句子闯关25分＋课时30分＋错词库10分；数学/物理：费曼学习 × 30% + 应用练习 × 70%');
  assert.equal((await call('/api/student/rankings?board=math:upper','GET',undefined,a.token)).status,404);
  assert.equal((await call(path+'&page=0','GET',undefined,a.token)).status,400);
  assert.equal((await call(path)).status,401);
  assert.equal((await call(path,'GET',undefined,parent.token)).status,403);
  assert.equal((await call('/api/admin/leaderboards/rebuild','POST',undefined,a.token)).status,403);
  const pp='/api/parent/children/'+a.user.id+'/rankings';
  assert.equal((await call(pp,'GET',undefined,parent.token)).status,404);
  await call('/api/parent/children','POST',{code:await invite(a.token)},parent.token);
  assert.equal((await call(pp,'GET',undefined,parent.token)).status,200);
  const family=await (await call(pp+'?board='+rule.id,'GET',undefined,parent.token)).json() as any;
  assert.equal(family.self.label,a.name);assert.equal(family.self.rank,1);
  assert.equal((await call(pp,'GET',undefined,stranger.token)).status,404);
  await call('/api/student/parents/'+parent.user.id,'DELETE',undefined,a.token);
  assert.equal((await call(pp,'GET',undefined,parent.token)).status,404);
  // More than a page of participants: own rank must remain visible off-page.
  for(let i=0;i<20;i++){
    const id=crypto.randomUUID(),name='ranking_'+id.slice(0,8);
    await db.query(`INSERT INTO "GrowingUsers" ("Id","Username","NormalizedName","DisplayName","Role","PasswordHash","CreatedAt") SELECT ?1,?2,?2,?2,'Student',"PasswordHash",${nowSql} FROM "GrowingUsers" WHERE "Id"=?3`,[id,name,a.user.id]);
    await db.batch(rankingStatements(id,[{key:'growing-physics-lessons-v1',value:JSON.stringify({topics:Object.fromEntries(rule.topics!.map(id=>[id,{seen:true,bestQuiz:3,attempts:[]}]))}),revision:1,updatedAt:new Date().toISOString()}]));
  }
  const last=await (await call(path,'GET',undefined,c.token)).json() as any;
  assert.equal(last.rows.length,20);assert.equal(last.self.rank,23);assert.equal(last.total,23);assert.equal(last.self.score,30);
  const second=await (await call(path+'&page=2','GET',undefined,c.token)).json() as any;
  assert.equal(second.rows.length,3);assert.ok(second.rows.some((r:any)=>r.isSelf));
  await save(c,3,1);await saveDiagnosis(c);assert.equal((await (await call(path,'GET',undefined,c.token)).json() as any).self.rank,1);
  await call('/api/student/state/growing-physics-lessons-v1','PUT',{revision:2,value:null},c.token);
  assert.equal((await (await call(path,'GET',undefined,c.token)).json() as any).self.score,0);
  await call('/api/student/state/growing-diagnosis-v1:'+rule.id,'PUT',{revision:1,value:null},c.token);
  assert.equal((await call(path,'GET',undefined,c.token)).status,404);
});

test('English rankings rebuild old cache counts and enroll historical sentence-only learners with versioned four-part scoring',async()=>{
  const a=await register(),b=await register(),unit='english-8a-01',key='growing-english-course-v1:'+unit;
  const words=Object.fromEntries(englishRules[unit].words.map(w=>[w.id,{protocol:'seven-recalls',answers:Array(7).fill(w.word)}]));
  const sentenceKey='growing-english-sentences-v1:'+unit,value=JSON.stringify({version:1,sentences:Object.fromEntries(sentenceRules[unit].map(s=>[s.id,{protocol:'sentence-typing-v1',answer:s.en,wrong:0,hints:0,revealed:false,at:1}]))});
  assert.equal((await call('/api/student/state/'+key,'PUT',{revision:0,value:JSON.stringify({words,lessons:{},feynman:{}})},a.token)).status,200);
  // Version 2 awarded baseline credit to every unstarted unit; rebuild its cached totals.
  await db.query('UPDATE "GrowingRankings" SET "ConceptDone"=4,"ConceptTotal"=4,"TestDone"=1,"TestTotal"=99,"Score"=9999,"ScoreVersion"=2 WHERE "StudentId"=?1',[a.user.id]);
  // The old engine never enrolled learners who had only sentence completions.
  await db.query(`INSERT INTO "GrowingDocuments" ("StudentId","Key","Value","Revision","UpdatedAt") VALUES (?1,?2,?3,1,${nowSql})`,[b.user.id,sentenceKey,value]);
  const path='/api/student/rankings?board='+unit;
  const response=await call(path,'GET',undefined,a.token);assert.equal(response.status,200,await response.clone().text());
  let data=await response.json() as any;
  assert.equal(data.self.score,45);assert.equal(data.self.conceptPercent,100);assert.equal(data.self.testPercent,0);
  assert.deepEqual(data.rows.map((r:any)=>r.score),[45,35]);assert.deepEqual(data.rows.map((r:any)=>r.rank),[1,2]);
  data=await (await call(path,'GET',undefined,b.token)).json() as any;
  assert.equal(data.self.score,35);assert.equal(data.self.conceptPercent,0);assert.equal(data.self.testPercent,100);
  assert.equal((await call('/api/student/state/'+sentenceKey,'PUT',{revision:0,value},a.token)).status,200);
  data=await (await call(path,'GET',undefined,a.token)).json() as any;assert.equal(data.self.score,70);assert.equal(data.self.rank,1);
  const versions=await db.query<any>('SELECT "ScoreVersion" AS version FROM "GrowingRankings" WHERE "StudentId"=?1',[a.user.id]);assert.ok(versions.every(r=>r.version===3));
  const overview=await (await call('/api/student/rankings','GET',undefined,a.token)).json() as any;
  assert.equal(overview.boards.find((r:any)=>r.id==='english:upper').score,8.75,'70 points in one unit; seven untouched units contribute zero');
  const oldDocs=await new Store(db).state(a.user.id);
  await db.batch(rankingStatements(a.user.id,oldDocs,0));
  assert.equal((await (await call(path,'GET',undefined,a.token)).json() as any).self.score,70);
  // Source archives remain unchanged by reads and derived-index rebuilding.
  assert.equal((await db.query<any>('SELECT "Value" AS value FROM "GrowingDocuments" WHERE "StudentId"=?1 AND "Key"=?2',[b.user.id,sentenceKey]))[0].value,value);
});

test('historical rank rebuild is idempotent, admin-only and guarded against concurrent newer sync',async()=>{
  const admin=await register('Parent'),student=await register();
  await db.query('INSERT INTO "GrowingAdministrators" ("UserId") VALUES (?1)',[admin.user.id]);
  const rule=rankingRules.find(r=>r.id==='math-8a-03')!,key='growing-math-lessons-v1';
  const value=JSON.stringify({topics:{[rule.topics![0]]:{seen:true,bestQuiz:3,attempts:[]}}});
  await db.query(`INSERT INTO "GrowingDocuments" ("StudentId","Key","Value","Revision","UpdatedAt") VALUES (?1,?2,?3,1,${nowSql})`,[student.user.id,key,value]);
  for(let run=0;run<2;run++){
    let page:number|null=1;
    while(page!==null){const response=await call('/api/admin/leaderboards/rebuild?page='+page,'POST',undefined,admin.token);assert.equal(response.status,200);page=(await response.json() as any).nextPage;}
  }
  const path='/api/student/rankings?board='+rule.id;
  assert.ok((await call(path,'GET',undefined,student.token)).ok);
  const oldDocs=await new Store(db).state(student.user.id);
  await call('/api/student/state/'+key,'PUT',{revision:1,value:null},student.token);
  await db.batch(rankingStatements(student.user.id,oldDocs,0));
  assert.equal((await call(path,'GET',undefined,student.token)).status,404);
  assert.equal((await db.query('SELECT "Value" FROM "GrowingDocuments" WHERE "StudentId"=?1 AND "Key"=?2',[student.user.id,key]))[0].Value,null);
});

test('parents add multiple children by verified student credentials without student invitations',async()=>{
  const parent=await register('Parent'),other=await register('Parent'),a=await register(),b=await register(),pending=await register();
  const path='/api/parent/children/account';
  const credentials=(child:any)=>({studentUsername:child.name.toLowerCase(),studentPassword:password});
  const linked=async()=>await (await call('/api/parent/children','GET',undefined,parent.token)).json() as any[];
  const sessionsBefore=await db.query('SELECT * FROM "GrowingSessions" WHERE "UserId" IN (?1,?2)',[a.user.id,b.user.id]);
  assert.equal((await call(path,'POST',credentials(a))).status,401);
  assert.equal((await call(path,'POST',credentials(b),a.token)).status,403);
  assert.equal((await call(path,'POST',{...credentials(a),studentPassword:'incorrect-password'},parent.token)).status,400);
  assert.equal((await call(path,'POST',{...credentials(a),studentUsername:'no_such_student'},parent.token)).status,400);
  assert.equal((await call(path,'POST',credentials(other),parent.token)).status,400);
  await db.query('UPDATE "GrowingUsers" SET "RoleConfirmed"=0 WHERE "Id"=?1',[pending.user.id]);
  assert.equal((await call(path,'POST',credentials(pending),parent.token)).status,400);
  assert.deepEqual(await linked(),[]);
  limited=true;
  try{assert.equal((await call(path,'POST',credentials(a),parent.token)).status,429);}finally{limited=false;}
  assert.deepEqual(await linked(),[]);
  for(const student of [a,b,a]){
    const response=await call(path,'POST',credentials(student),parent.token);
    assert.equal(response.status,200,await response.clone().text());
    assert.deepEqual(await response.json(),{studentId:student.user.id});
  }
  assert.deepEqual((await linked()).map(c=>c.id).sort(),[a.user.id,b.user.id].sort());
  assert.equal((await (await call('/api/auth/me','GET',undefined,parent.token)).json() as any).id,parent.user.id);
  assert.deepEqual(await db.query('SELECT * FROM "GrowingSessions" WHERE "UserId" IN (?1,?2)',[a.user.id,b.user.id]),sessionsBefore);
  assert.deepEqual(await db.query('SELECT * FROM "GrowingInvitations" WHERE "StudentId" IN (?1,?2)',[a.user.id,b.user.id]),[]);
  for(const student of [a,b]){
    assert.equal((await call('/api/parent/children/'+student.user.id+'/report','GET',undefined,parent.token)).status,200);
    assert.equal((await call('/api/parent/children/'+student.user.id+'/report','GET',undefined,other.token)).status,404);
  }
});

// Unit reports use exactly the same family and administrator boundaries as child state.
test('cloud learning archives follow the student across device sessions including unfinished work',async()=>{
  const student=await register(),other=await register(),parent=await register('Parent');
  const keys=['growing-diagnosis-year8-v1:math-8a-01','growing-diagnosis-physics-v1:physics-8a-01','growing-english-doubts-v1:english-8a-01'];
  for(const key of keys){
    const response=await call('/api/student/state/'+key,'PUT',{revision:0,value:JSON.stringify({version:1,draft:'未完成的记录',records:[]})},student.token);
    assert.equal(response.status,200,await response.clone().text());
  }
  await call('/api/auth/logout','POST',{},student.token);
  const login=await call('/api/auth/login','POST',{username:student.name,password});
  assert.equal(login.status,200);const next=await login.json() as any;
  assert.equal(next.user.id,student.user.id);assert.notEqual(next.token,student.token);
  const rows=await (await call('/api/student/state','GET',undefined,next.token)).json() as any[];
  assert.deepEqual(rows.map(r=>r.key).sort(),keys.sort());
  for(const row of rows)assert.equal(JSON.parse(row.value).draft,'未完成的记录');
  assert.deepEqual(await (await call('/api/student/state','GET',undefined,other.token)).json(),[]);
  assert.equal((await call('/api/student/state','GET',undefined,parent.token)).status,403);
  const row=rows[0],route='/api/student/state/'+row.key;
  assert.equal((await call(route,'PUT',{value:row.value,revision:0},next.token)).status,409);
  assert.equal((await call(route,'PUT',{value:'{}',revision:row.revision},other.token)).status,409);
  assert.equal((await call('/api/student/state/growing-course-ai-v1','PUT',{value:'{}',revision:0},next.token)).status,400);
  for(const key of ['growing-assessment-v1','growing-original-quadrant-v1'])assert.equal((await call('/api/student/state/'+key,'PUT',{value:'{}',revision:0},next.token)).status,400);
});

test('synced English completions are stored in D1 and visible to bound parents and administrators only',async()=>{
  const s=await register(),p=await register('Parent'),other=await register('Parent'),a=await administrator();await bindStudent(s,p);
  const unit='english-8a-01',sentence=sentenceRules[unit][0];
  const value=JSON.stringify({version:1,sentences:{[sentence.id]:{protocol:'sentence-typing-v1',answer:sentence.en,wrong:0,hints:0,revealed:false,at:Date.now()}}});
  const key='growing-english-sentences-v1:'+unit;
  assert.equal((await call('/api/student/state/'+key,'PUT',{revision:0,value},s.token)).status,200);
  const course=JSON.stringify({version:1,words:{friendship:{protocol:'seven-recalls',answers:Array(7).fill('friendship')},honest:{protocol:'seven-recalls',answers:Array(7).fill('honest')}},lessons:{}});
  assert.equal((await call('/api/student/state/growing-english-course-v1:'+unit,'PUT',{revision:0,value:course},s.token)).status,200);
  const [stored]=await db.query<any>('SELECT "Value" FROM "GrowingDocuments" WHERE "StudentId"=?1 AND "Key"=?2',[s.user.id,key]);
  assert.equal(stored.Value,value);
  for(const [target,token] of [['/api/parent/children/'+s.user.id+'/unit-report',p.token],['/api/admin/students/'+s.user.id+'/unit-report',a.token]]){
    const response=await call(target,'GET',undefined,token);assert.equal(response.status,200);
    const data=await response.json() as any,r=data.units.find((u:any)=>u.id===unit);
    assert.deepEqual(r.sentences,{completed:1,total:sentenceRules[unit].length});assert.equal(r.words.mastered,2);
    assert.equal(r.words.total,(rankingRules.find(u=>u.id===unit) as any).rules.wordCount);
    assert.ok(!JSON.stringify(data).includes(sentence.en));
  }
  assert.equal((await call('/api/parent/children/'+s.user.id+'/unit-report','GET',undefined,other.token)).status,404);
  assert.equal((await call('/api/student/state/'+key,'PUT',{revision:1,value},p.token)).status,403);
  assert.equal((await call('/api/student/state/growing-english-sentences-v1:english-8b-01','PUT',{revision:0,value:'{}'},s.token)).status,200);
  assert.equal((await call('/api/student/state/growing-english-sentences-v1:english-8b-09','PUT',{revision:0,value},s.token)).status,400);
});

test('unit reports are read-only and enforce role, family binding and admin revocation',async()=>{
  const s=await register(), p=await register('Parent'), other=await register('Parent'), a=await administrator();
  const route='/api/parent/children/'+s.user.id+'/unit-report', adminRoute='/api/admin/students/'+s.user.id+'/unit-report';
  assert.equal((await call(route)).status,401);
  assert.equal((await call(route,'GET',undefined,s.token)).status,403);
  assert.equal((await call(route,'GET',undefined,p.token)).status,404);
  assert.equal((await call(adminRoute,'GET',undefined,p.token)).status,403);
  await bindStudent(s,p);
  const path='/api/student/state/growing-math-lessons-v1';
  assert.equal((await call(path,'PUT',{revision:0,value:JSON.stringify({version:1,topics:{'tri-lines':{seen:true}},tools:{days:{'2026-10-24':{'tri-lines':{ms:60000}}}}})},s.token)).status,200);
  for(const [target,token] of [[route,p.token],[adminRoute,a.token],[route,a.token]]){
    const response=await call(target,'GET',undefined,token);assert.equal(response.status,200);
    const data=await response.json() as any;assert.equal(data.units[0].activeMinutes,1);assert.equal(data.units[0].mastered,0);assert.equal(data.units[0].id,'math-8a-01');
    assert.equal(data.units[0].topics,undefined);
  }
  assert.equal((await call(route,'GET',undefined,other.token)).status,404);
  assert.equal((await call('/api/admin/students/'+p.user.id+'/unit-report','GET',undefined,a.token)).status,404);
  await pg.query('DELETE FROM "GrowingAdministrators" WHERE "UserId"=?1',[a.user.id]);
  assert.equal((await call(adminRoute,'GET',undefined,a.token)).status,403);
  await call('/api/student/parents/'+p.user.id,'DELETE',undefined,s.token);
  assert.equal((await call(route,'GET',undefined,p.token)).status,404);
});
