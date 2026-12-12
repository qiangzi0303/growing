import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {connect,Store,type Database} from '../src/database';
import {uploadDailyPractice,readDailyPractice,normalizeDailyPractice} from '../src/daily-practices';
import {dailyLearning,dailyLearningRange} from '../src/daily-learning';
import {createHandler,type Env} from '../src/index';
import {hash} from '../src/auth';

const student='23000000-0000-4000-8000-000000000001',parent='23000000-0000-4000-8000-000000000002',admin='23000000-0000-4000-8000-000000000003',other='23000000-0000-4000-8000-000000000004';
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:'export default {fetch(){return new Response("ok")}}',compatibilityDate:'2026-10-22',d1Databases:['DB']}));
let db:Database,store:Store;
const day='2026-12-06',time=Date.parse(day+'T01:00:00Z');
function record(subject='math',status='graded',revision=1):any {
 const unitId=subject+'-8a-01',nodeId=subject==='english'?'unit-daily':'sample';
 const questions=[2,2,2,4].map((points,i)=>({id:'q'+i,prompt:'第'+i+'题',type:['choice','fill','solution','solution'][i],points,answer:i===0?0:'2',options:i===0?['2','3']:undefined,rubric:'按小问给分'}));
 const doc={subject,unitId,pages:[[{tool:'pen',width:2,points:[[100,100,.5],[120,120,.5]]}]],prompt:'原稿'};
 const answers={q0:{value:0},q1:{value:'2'},q2:{doc},q3:{doc}};
 return {deviceId:'23000000-0000-4000-8000-000000000005',key:`growing-${subject}-daily-v1:${unitId}${subject==='english'?'':':'+nodeId}`,revision,
 attempt:{id:day+':'+nodeId,subject,unitId,nodeId,day,round:1,status,startedAt:time,submittedAt:status==='running'?null:time+30000,uploadRevision:revision,questions,answers,results:status==='running'?{}:Object.fromEntries(questions.map(q=>[q.id,{score:q.points,correct:true,feedback:'正确'}])),score:status==='graded'?10:null,marker:status==='graded'?'good':null}};
}
before(async()=>{
 db=connect(await mf.getD1Database('DB') as unknown as D1Database);store=new Store(db);
 for(const name of (await readdir(new URL('../migrations/',import.meta.url))).filter(n=>n.endsWith('.sql')).sort())await db.batch((await readFile(new URL('../migrations/'+name,import.meta.url),'utf8')).replace(/--[^\n]*/g,'').split(';').map(sql=>sql.trim()).filter(Boolean).map(sql=>({sql})));
 for(const [id,role,token] of [[student,'Student','c'],[parent,'Parent','b'],[admin,'Student','a'],[other,'Student','d']] as const){
 await store.register({id,username:'dailyupload_'+token,displayName:'本地样板',role,roleConfirmed:1,passwordHash:'local'});
 await store.createSession(await hash(token.repeat(64)),id,new Date(Date.now()+86400000).toISOString(),'local',role);}
 await db.query('INSERT INTO GrowingAdministrators(UserId) VALUES (?1)',[admin]);
 await db.query('INSERT INTO GrowingFamilyLinks(ParentId,StudentId,CreatedAt) VALUES (?1,?2,?3)',[parent,student,new Date().toISOString()]);
});
after(async()=>{await mf.dispose();});
test('persists complete originals and grades atomically; retries and old revisions never regress latest work',async()=>{
  const r=JSON.parse(JSON.stringify(record()));const receipt=await uploadDailyPractice(db,student,r);
 assert.deepEqual((await readDailyPractice(db,student,receipt.id)).attempt,r.attempt);
 await uploadDailyPractice(db,student,r);
 assert.equal((await db.query('SELECT Id FROM GrowingLearningEvents WHERE StudentId=?1',[student])).length,4);
 const next=structuredClone(r);next.revision=next.attempt.uploadRevision=2;next.attempt.results.q1={score:0,correct:false,feedback:'订正'};next.attempt.score=8;
 await uploadDailyPractice(db,student,next);await uploadDailyPractice(db,student,r);
 assert.equal((await readDailyPractice(db,student,receipt.id)).attempt.score,8);
 const conflict=structuredClone(next);conflict.attempt.results.q1.feedback='冲突';
 await assert.rejects(uploadDailyPractice(db,student,conflict),{status:409});
 assert.equal((await readDailyPractice(db,student,receipt.id)).attempt.results.q1.feedback,'订正');
 assert.equal((await db.query('SELECT Id FROM GrowingLearningEvents WHERE StudentId=?1',[student])).length,4);
});
test('English uploads 20 individual items, pending grades can complete without duplicate evidence',async()=>{
 const data=JSON.parse(await readFile(new URL('../../learning-ui/src/english-daily-unit6.json',import.meta.url),'utf8'));
 const r=record('english','submitted');r.key='growing-english-daily-v1:english-8a-06';r.attempt.unitId='english-8a-06';r.attempt.questions=data.sets[0];r.attempt.answers={};r.attempt.results={};
 for(const q of r.attempt.questions){r.attempt.answers[q.id]={value:JSON.stringify(q.items.map((i:any)=>i.answer))};r.attempt.results[q.id]={pending:true,items:q.items.map((i:any)=>({id:i.id,pending:true,feedback:'待评'}))};}
 const receipt=await uploadDailyPractice(db,student,r);assert.equal((await readDailyPractice(db,student,receipt.id)).questions.length,20);
 const before=await dailyLearning(db,student,[],dailyLearningRange(day,day,'english'));assert.equal(before.rows[0].firstGraded,0);
 r.revision=r.attempt.uploadRevision=2;r.attempt.status='graded';r.attempt.score=10;
 for(const q of r.attempt.questions)r.attempt.results[q.id]={score:q.points,items:q.items.map((i:any)=>({id:i.id,score:i.points,feedback:'正确'}))};
 await uploadDailyPractice(db,student,r);
 const report=await dailyLearning(db,student,[],dailyLearningRange(day,day,'english'));
 assert.equal(report.rows[0].firstGraded,20);assert.equal(report.rows[0].firstCorrect,20);assert.equal(report.rows[0].questions.length,20);assert.equal(report.rows[0].dailyPractices.length,1);
});
test('unanswered English sections become 20 unanswered items, not valid wrong answers',async()=>{
 const data=JSON.parse(await readFile(new URL('../../learning-ui/src/english-daily-unit6.json',import.meta.url),'utf8'));
 const r=record('english');r.key='growing-english-daily-v1:english-8a-06';r.attempt.unitId='english-8a-06';r.attempt.id+=':blank';r.attempt.questions=data.sets[0];r.attempt.answers={};r.attempt.score=0;r.attempt.results=Object.fromEntries(r.attempt.questions.map((q:any)=>[q.id,{score:0,correct:false,feedback:'未作答'}]));
 const receipt=await uploadDailyPractice(db,student,r);assert.ok((await readDailyPractice(db,student,receipt.id)).questions.every(q=>q.verdict==='unanswered'));
});
test('physics drafts, large snapshots and independent devices are retained; malformed context is rejected',async()=>{
 const r=JSON.parse(JSON.stringify(record('physics','running')));r.attempt.questions[0].explanation='完整原题😀'.repeat(150000);
 const receipt=await uploadDailyPractice(db,student,r);assert.deepEqual((await readDailyPractice(db,student,receipt.id)).attempt,r.attempt);
 const second={...r,deviceId:'23000000-0000-4000-8000-000000000006'};assert.notEqual((await uploadDailyPractice(db,student,second)).id,receipt.id);
 assert.throws(()=>normalizeDailyPractice({...r,attempt:{...r.attempt,unitId:'math-8a-01'}}));
 assert.throws(()=>normalizeDailyPractice({...r,studentId:other}));
});
test('HTTP enforces owning account, roles and live parent binding for upload and original retrieval',async()=>{
 const handler=createHandler(()=>db),env={ASSETS:{fetch:async()=>new Response('asset')}} as unknown as Env;
 const call=(path:string,token:string,options:RequestInit={})=>handler(new Request('https://learn.test/api'+path,{...options,headers:{Cookie:`growing.session=${token.repeat(64)}`,'Content-Type':'application/json','X-Growing-Client':'1',...options.headers}}),env,{waitUntil(){}});
 const r=record('physics');r.attempt.id+=':http';const options={method:'POST',body:JSON.stringify(r),headers:{'X-Growing-Learning-Account':student}};
 assert.equal((await call('/student/daily-practices','d',options)).status,409);
 assert.equal((await call('/student/daily-practices','b',options)).status,403);
 const response=await call('/student/daily-practices','c',options);assert.equal(response.status,200);const receipt=await response.json() as {id:string};
 const path=`/${student}/daily-practices/${receipt.id}`;
 const a=await call('/admin/students'+path,'a'),p=await call('/parent/children'+path,'b');assert.equal(a.status,200);assert.deepEqual(await a.json(),await p.json());
 assert.equal((await call(`/admin/students/${other}/daily-practices/${receipt.id}`,'a')).status,404);
 assert.equal((await call('/admin/students'+path,'c')).status,403);
 await db.query('DELETE FROM GrowingFamilyLinks WHERE ParentId=?1',[parent]);assert.equal((await call('/parent/children'+path,'b')).status,404);
});
test('detail renders math using the shared escaping formatter; uploaded HTML cannot execute',async()=>{
 const r=record();r.attempt.id+=':format';r.attempt.questions[0].prompt='<script>alert(1)</script>\\(x^2\\)';
 const receipt=await uploadDailyPractice(db,student,r),detail=await readDailyPractice(db,student,receipt.id);
 assert.match(detail.questions[0].formatted.title,/class="katex/);
 assert.doesNotMatch(detail.questions[0].formatted.title,/<script>/);
 assert.match(detail.questions[0].formatted.title,/&lt;script&gt;/);
});
