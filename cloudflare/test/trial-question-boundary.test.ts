import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {TrialQuestionBoundary,validateTrialDocument,activeTrial,cleanTrialSummary,cleanTrialDocumentSummaries,type TrialManifest} from '../src/trial-question-boundary';
import {Store,connect,type Database} from '../src/database';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import realManifest from '../src/trial-question-manifest.json';
import {createHandler,type Env} from '../src/index';
import {hash} from '../src/auth';

const version='jiangnanhui-trial-20261130-v1';
const manifest:TrialManifest={version,ready:true,questions:[{id:'m1',unit:'math-8a-05',topic:'linear-function'},{id:'p1',unit:'physics-8a-01',topic:'phy-source'},{id:'e1',unit:'english-8a-01',topic:'evidence',lesson:'reading'}]};
function fixture(){
 const sql=new DatabaseSync(':memory:');
 for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const query=async<T>(q:string,p:unknown[]=[])=>{const args:any[]=[];const text=q.replace(/\?(\d+)/g,(_,n)=>{args.push(p[Number(n)-1]);return '?';});return sql.prepare(text).all(...args) as T[];};
 const db:Database={query,batch:async ss=>{sql.exec('BEGIN');try{const rows=[];for(const s of ss)rows.push(await query<Record<string,any>>(s.sql,s.params));sql.exec('COMMIT');return rows;}catch(e){sql.exec('ROLLBACK');throw e;}},close:async()=>sql.close()};
 sql.prepare(`INSERT INTO GrowingUsers(Id,Username,NormalizedName,DisplayName,Role,PasswordHash,CreatedAt,RoleConfirmed) VALUES ('s','student','STUDENT','学生','Student','unused','2026-11-01',1)`).run();
 return {sql,db,store:new Store(db),boundary:new TrialQuestionBoundary(db,manifest)};
}
test('disabled manifest and stale plan never write',async()=>{
 const f=fixture();try{
  await assert.rejects(new TrialQuestionBoundary(f.db,{...manifest,ready:false}).plan(),/尚未/);
  const p=await f.boundary.plan();await f.store.save('s','growing-math-lessons-v1',JSON.stringify({version:1,topics:{}}),0);
  await assert.rejects(f.boundary.apply(p.fingerprint,'admin'),/已变化/);
  assert.equal(await activeTrial(f.db),null);assert.equal(f.sql.prepare('SELECT count(*) n FROM GrowingTrialQuestionBackups').get()!.n,0);
 }finally{await f.db.close();}
});
test('activation backs up and atomically retires only target questions; old clients cannot restore',async()=>{
 const f=fixture();try{
  const old={version:1,topics:{'linear-function':{draft:'概念保留',attempts:[{score:90}],bestQuiz:3,practice10:{score:8}},other:{bestQuiz:3}},tools:{days:{}},pomodoro:{'math-8a-05':{rounds:[{id:'r',elapsedMs:1000,items:[{kind:'question',id:'question:old'},{kind:'concept',id:'c'}]}]}}};
  await f.store.save('s','growing-math-lessons-v1',JSON.stringify(old),0);
  await f.store.save('s','growing-english-course-v1:english-8a-01',JSON.stringify({version:1,words:{friend:{best:7}},lessons:{reading:{bestQuiz:3}},pointPractice:{old:{best:10}}}),0);
  const p=await f.boundary.plan();assert.deepEqual(p.students[0].blockers,[]);
  await f.boundary.apply(p.fingerprint,'admin');
  const docs=await f.store.state('s'),d=docs.find(d=>d.key==='growing-math-lessons-v1')!,next=JSON.parse(d.value!);
  assert.equal(next.topics['linear-function'].draft,'概念保留');assert.equal(next.topics['linear-function'].practice10,undefined);assert.equal(next.topics.other.bestQuiz,3);
  assert.equal(next.pomodoro['math-8a-05'].rounds[0].elapsedMs,1000);assert.equal(next.pomodoro['math-8a-05'].rounds[0].items.length,1);
  assert.equal(JSON.parse(docs.find(d=>d.key.includes('english-course'))!.value!).words.friend.best,7);
  assert.equal(f.sql.prepare('SELECT count(*) n FROM GrowingTrialQuestionBackups').get()!.n,1);
  assert.deepEqual(JSON.parse(f.sql.prepare('SELECT Payload FROM GrowingTrialQuestionBackups').get()!.Payload as string).documents[1].revision,1);
  await assert.rejects(f.store.save('s',d.key,JSON.stringify({...old,questionBankVersion:version}),d.revision),/旧题或旧成绩/);
  await assert.rejects(f.store.save('s','growing-diagnosis-v1:math-8a-05','{}',0),/旧题或旧成绩/);
  next.topics['linear-function'].sourceRevision=version;
  next.topics['linear-function'].practiceRound={version:2,bankRevision:version,topic:'linear-function',total:1,items:[{id:'m1',passed:true}]};
  await f.store.save('s',d.key,JSON.stringify(next),d.revision);
  await assert.rejects(f.boundary.apply(p.fingerprint,'admin'),/已经激活/);
 }finally{await f.db.close();}
});
test('mixed original blocks all writes; forged IDs rejected despite version marker',async()=>{
 const f=fixture();try{
  await f.store.save('s','growing-handwriting-v1:example',JSON.stringify({unitId:'math-8a-05',unitIds:['math-8a-05','math-8a-01']}),0);
  const p=await f.boundary.plan();assert.ok(p.students[0].blockers.length);
  await assert.rejects(f.boundary.apply(p.fingerprint,'admin'),/阻断/);assert.equal(await activeTrial(f.db),null);
  assert.throws(()=>validateTrialDocument('growing-handwriting-v1:x',JSON.stringify({unitId:'math-8a-05',bankRevision:version,sourceQuestionId:'old'}),manifest),/旧题或旧成绩/);
  assert.doesNotThrow(()=>validateTrialDocument('growing-handwriting-v1:x',JSON.stringify({unitId:'math-8a-05',bankRevision:version,sourceQuestionId:'m1'}),manifest));
  assert.throws(()=>validateTrialDocument('growing-english-course-v1:english-8a-01',JSON.stringify({pointPractice:{reading:{evidence:{bankRevision:version,questionIds:['old'],answers:{}}}}}),manifest));
 }finally{await f.db.close();}
});
test('student CAS race rolls back backups, cleanups, and activation together',async()=>{
 const f=fixture();try{
  const p=await f.boundary.plan(),original=f.db.batch;
  f.db.batch=async ss=>{if(ss.some(s=>s.sql.includes('INSERT INTO GrowingTrialQuestionGuards')))f.sql.exec("UPDATE GrowingUsers SET SyncRevision=SyncRevision+1 WHERE Id='s'");return original(ss);};
  await assert.rejects(f.boundary.apply(p.fingerprint,'admin'),/事务已回滚/);
  assert.equal(await activeTrial(f.db),null);assert.equal(f.sql.prepare('SELECT count(*) n FROM GrowingTrialQuestionBackups').get()!.n,0);
 }finally{await f.db.close();}
});

test('old paper replay is blocked at the database boundary while a fresh photo paper remains usable',async()=>{
 const f=fixture();try{
  f.sql.exec(`INSERT INTO GrowingQuestionPapers(Id,StudentId,RequestId,Fingerprint,Title,Warnings,CreatedAt,Mode) VALUES ('old','s','old','old','old','[]','2020-01-01','paper')`);
  const plan=await f.boundary.plan();await f.boundary.apply(plan.fingerprint,'admin');
  const insert=(paper:string)=>f.sql.prepare(`INSERT INTO GrowingPhotoQuestions(Id,PaperId,Number,Text,Answer,UnitId,Reason,Uncertain,Pages) VALUES (?,'${paper}','1','question','','physics-8a-01','','[]','[1]')`).run(crypto.randomUUID());
  assert.throws(()=>insert('old'),/growing_trial_old_question/);
  f.sql.exec(`INSERT INTO GrowingQuestionPapers(Id,StudentId,RequestId,Fingerprint,Title,Warnings,CreatedAt,Mode) VALUES ('new','s','new','new','new','[]','2099-01-01','paper')`);
  assert.doesNotThrow(()=>insert('new'));
 }finally{await f.db.close();}
});
test('unversioned timer question summaries cannot revive; new question IDs, concepts and vocabulary remain',()=>{
 const original={elapsedMs:1234,items:[{kind:'question',id:'question:old'},{kind:'word',id:'word:friend'},{kind:'read',id:'read:node'},{kind:'question',id:'question:new',bankRevision:version,questionId:'m1'}],targets:[{id:'point:old'},{id:'word:friend'}]};
 const next=cleanTrialSummary(original,'math-8a-05',manifest);
 assert.equal(next.elapsedMs,1234);assert.deepEqual(next.items,original.items.slice(1));assert.deepEqual(next.targets,[original.targets[1]]);
 assert.equal(original.items.length,4);
});

test('diagnosis validates direct drafts and multi-target result sessions by question IDs',()=>{
 const m={...manifest,questions:[...manifest.questions,{id:'m2',unit:'math-8a-05',topic:'line-graph'}]},session={version,protocol:'complete-assessment-v1',targets:['linear-function','line-graph'],limit:2,answers:[],closed:false};
 assert.doesNotThrow(()=>validateTrialDocument('growing-diagnosis-year8-v1:math-8a-05',JSON.stringify(session),m));
 const completed={...session,answers:[{qid:'m1',choice:0},{qid:'m2',choice:1}],closed:true};
 assert.doesNotThrow(()=>validateTrialDocument('growing-diagnosis-v1:math-8a-05',JSON.stringify({version:1,bankRevision:version,records:{'linear-function':completed,'line-graph':completed}}),m));
 assert.throws(()=>validateTrialDocument('growing-diagnosis-year8-v1:math-8a-05',JSON.stringify({...session,answers:[{qid:'old',choice:1}]}),m));
 assert.throws(()=>validateTrialDocument('growing-diagnosis-year8-v1:math-8a-05',JSON.stringify({...session,targets:['other']}),m));
});

test('D1 executes activation and its replay trigger in a real transaction',async()=>{
 const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:'export default {fetch(){return new Response("ok")}}',compatibilityDate:'2026-10-22',d1Databases:['DB']}));
 try{
  const db=connect(await mf.getD1Database('DB') as unknown as D1Database);
  for(const file of readdirSync(new URL('../migrations/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort()){
   const source=readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8');
   await db.batch(source.replace(/--[^\n]*/g,'').split(';').map(sql=>sql.trim()).filter(Boolean).map(sql=>({sql})));
  }
  await db.query(`INSERT INTO GrowingUsers(Id,Username,NormalizedName,DisplayName,Role,PasswordHash,CreatedAt,RoleConfirmed) VALUES ('s','student','STUDENT','学生','Student','unused','2026-11-01',1)`);
  const store=new Store(db),boundary=new TrialQuestionBoundary(db,manifest),key='growing-physics-lessons-v1';
  await store.save('s',key,JSON.stringify({version:1,topics:{'phy-source':{draft:'keep',bestQuiz:3}}}),0);
  const plan=await boundary.plan();await boundary.apply(plan.fingerprint,'admin');
  const [saved]=await store.state('s');assert.equal(JSON.parse(saved.value!).topics['phy-source'].draft,'keep');
  await assert.rejects(store.save('s',key,JSON.stringify({version:1,topics:{'phy-source':{bestQuiz:3}}}),saved.revision),/旧题或旧成绩/);
  assert.equal((await db.query('SELECT * FROM GrowingTrialQuestionBackups')).length,1);
 }finally{await mf.dispose();}
});

test('real math/physics sessions, English controller and handwritten IDs pass HTTP schema and active whitelist',async()=>{
 const require=createRequire(import.meta.url),web=new URL('../../app/src/main/assets/web/app-design/',import.meta.url);
 // fileURLToPath is needed for the workspace's non-ASCII Windows path.
 const B=require(fileURLToPath(new URL('trial-source-bank.js',web))),S=require(fileURLToPath(new URL('math-source-session.js',web))),T=require(fileURLToPath(new URL('course-tools.js',web))),H=require(fileURLToPath(new URL('../../platform-web/handwriting-core.js',import.meta.url)));
 const f=fixture(),records:Record<string,string>={},storage={getItem:(k:string)=>records[k]??null,setItem:(k:string,v:string)=>{records[k]=v;}};
 const manifest={...realManifest,ready:true} as TrialManifest;
 try{
  for(const unit of ['math-8a-05','physics-8a-01']){
   const bank=B.bank(unit),session=S.create({storage,unit,bank,tools:T});
   const A=require(fileURLToPath(new URL('math-source-answer.js',web))),P=require(fileURLToPath(new URL('practice-progress.js',web)));let fillPassed=0;
   for(const node of bank.nodes){const qs=B.questions(node);if(!qs.length)continue;session.scope(node,qs);session.submit(node,qs,qs.map((q:any)=>{
    if(q.type==='fill'){const text=String(q.fillRule?.values?.[0]??q.answer),grade=A.check(q,text);fillPassed+=Number(grade.passed);return {id:q.id,type:q.type,text,passed:grade.passed,needsReview:grade.verdict==='pending'};}
    return {id:q.id,type:q.type,choice:q.type==='choice'?q.answer:undefined,unanswered:q.type==='solution',passed:q.type==='choice'};
   }));assert.equal(P.round(session.read().topics[node].practiceRound),true,node+' actual round is gradable');}
   assert.ok(fillPassed>0,unit+' includes a genuinely checked fill');
   const E=require(fileURLToPath(new URL('diagnosis-engine.js',web))),D=require(fileURLToPath(new URL(bank.subject+'-data.js',web))),graph=E.graph({...D,version:manifest.version});
   let assessment=E.createAssessment(graph,bank.nodes);while(E.inspect(graph,assessment).next){const q=E.inspect(graph,assessment).next.question;assessment=E.answer(graph,assessment,q.id,q.answer);}
   records['growing-diagnosis-'+(bank.subject==='math'?'year8':'physics')+'-v1:'+unit]=JSON.stringify(assessment);
   records['growing-diagnosis-v1:'+unit]=JSON.stringify({version:1,bankRevision:manifest.version,records:Object.fromEntries(Object.keys(E.assessmentCredit(graph,assessment)).map(node=>[node,assessment]))});
  }
  const w:any={Date,Math,URLSearchParams,AbortController,setTimeout,clearTimeout,setInterval:()=>1,clearInterval(){},document:{hidden:false,hasFocus:()=>true,querySelector:()=>null,addEventListener(){},removeEventListener(){}},addEventListener(){},removeEventListener(){},dispatchEvent(){},CustomEvent:class{},GrowingCourseSpeech:{create:()=>({stop(){},play(){}})}};w.window=w;vm.createContext(w);
  for(const name of ['curriculum.js','word-mastery-rules.js','english-sentence-progress.js','english-unit-score.js','english-score.js','english-engine.js','english-vocabulary.js','trial-english-bank.js','english-lessons.js','english-word-review.js','english-pomodoro.js','grammar-scenes/course-registry.js','grammar-scenes/unit1-content.js','student-english-course.js'])vm.runInContext(readFileSync(new URL(name,web),'utf8'),w,{filename:name});
  const c=w.GrowingStudentEnglishCourse.create({params:new URLSearchParams('unit=english-8a-01'),storage,active(){},request:async()=>''});
  try{
   assert.equal(c.model.kind,'english');c.actions.lesson('reading');
   const p=w.GrowingEnglishPointCourses.get('english-8a-01').practice.point('reading','evidence'),answers=Object.fromEntries(p.questions.map((q:any)=>[q.id,q.type==='fill'?{texts:q.answers.map((a:string[])=>a[0]),checked:true}:{choice:q.answer,checked:true}]));
   c.actions.pointSave('reading','evidence',{version:1,index:0,answers,best:0},null);
   c.actions.quiz();c.actions.submitQuiz(c.model.lesson.questions.map((q:any)=>q.answer));
   assert.equal(JSON.parse(records['growing-english-course-v1:english-8a-01']).lessons.reading.protocol,'three-correct');
  }finally{c.destroy();}
  const handwritingQuestions=[...['a','b','c'].map(prefix=>B.bank('math-8a-05').questions.find((q:any)=>new RegExp('-'+prefix+'\\d+$').test(q.id))),B.bank('physics-8a-01').questions.find((q:any)=>q.type==='solution')];
  assert.ok(handwritingQuestions.every(Boolean),'actual a/b/c math IDs and a physics solution are covered');
  for(const q of handwritingQuestions){const doc=H.create(q.unitId.startsWith('physics')?'physics':'math',q.unitId,q.prompt);Object.assign(doc,{bankRevision:manifest.version,sourceQuestionId:q.id,practiceAttempt:'trial:'+q.id});assert.equal(H.validate(doc),true,q.id);records[H.PREFIX+crypto.randomUUID()]=JSON.stringify(doc);}
  // Ready assets alone must not migrate production before the administrator activates.
  await assert.rejects(f.store.save('s','growing-math-lessons-v1',records['growing-math-lessons-v1'],0),/尚未启用/);
  await f.store.save('s','growing-math-lessons-v1',JSON.stringify({version:1,topics:{other:{draft:'other unit',self:[],attempts:[]}}}),0);
  assert.equal((await f.store.state('s')).length,1);
  const boundary=new TrialQuestionBoundary(f.db,manifest),plan=await boundary.plan();await boundary.apply(plan.fingerprint,'admin');
  const token='a'.repeat(64);await f.db.query('INSERT INTO GrowingSessions(TokenHash,UserId,ExpiresAt) VALUES (?1,?2,?3)',[await hash(token),'s','2099-01-01']);
  const handler=createHandler(()=>({...f.db,close:async()=>{}})),env={AUTH_LIMITER:{limit:async()=>({success:true})}} as unknown as Env;
  for(const [key,value] of Object.entries(records)){
   const current=(await f.store.state('s')).find(d=>d.key===key),revision=current?.revision||0;
   const response=await handler(new Request('https://learn.test/api/student/state/'+encodeURIComponent(key),{method:'PUT',headers:{'Content-Type':'application/json','X-Growing-Client':'1',Authorization:'Bearer '+token},body:JSON.stringify({value,revision})}),env,{waitUntil(){}});
   const result=await response.json() as any;assert.equal(response.status,200,key+': '+JSON.stringify(result));
  }
  for(const unit of ['math-8a-05','physics-8a-01']){
   const [board]=await f.db.query<any>('SELECT * FROM GrowingRankings WHERE StudentId=?1 AND BoardId=?2',['s',unit]),bank=B.bank(unit);
   const tested=bank.nodes.filter((n:string)=>(bank.diagnosticQuestions||bank.questions).some((q:any)=>q.topic===n&&q.type==='choice')).length;
   assert.equal(board.DiagnosisDone,tested);assert.equal(board.DiagnosisTotal,bank.nodes.length);assert.ok(Number.isFinite(board.Score));
  }
 }finally{await f.db.close();}
});

test('tool counters are rebuilt from new question evidence and mastery needs a complete new round plus concept',()=>{
 const require=createRequire(import.meta.url),web=new URL('../../app/src/main/assets/web/app-design/',import.meta.url);
 const B=require(fileURLToPath(new URL('trial-source-bank.js',web))),S=require(fileURLToPath(new URL('math-source-session.js',web))),T=require(fileURLToPath(new URL('course-tools.js',web))),manifest={...realManifest,ready:true} as TrialManifest;
 const key='growing-physics-lessons-v1',map=new Map<string,string>(),storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>map.set(k,v)},at=Date.parse('2026-11-30T04:00:00Z');
 const s=S.create({storage,unit:'physics-8a-01',bank:B.bank('physics-8a-01'),tools:T,now:()=>at}),qs=B.questions('phy-loudness');
 const A=require(fileURLToPath(new URL('math-source-answer.js',web)));
 const graded=qs.map((q:any)=>{
  const item={id:q.id,type:q.type,passed:true};
  if(q.type==='choice'||q.type==='multiple')return {...item,choice:q.answer};
  if(q.type==='fill'){
   const text=[q.answer,...(q.aliases||[]),...(q.fillRule?.values||[])].find((value:any)=>typeof value==='string'&&A.check(q,value).passed);
   assert.ok(text,'a verified accepted fill answer exists for '+q.id);return {...item,text};
  }
  return {...item,score:100,key:'growing-handwriting-v1:12345678-1234-1234-1234-123456789abc',revision:0,at:new Date(at).toISOString()};
 });
 s.scope('round',qs);s.submit('round',qs,graded);
 const data=s.read();data.topics['phy-loudness'].attempts=[{score:9,criticalErrors:[],feedback:'概念准确'}];
 data.tools.mastery={'phy-loudness':'2020-01-01','phy-source':'2020-01-01'};
 data.tools.days['2026-11-30']['phy-loudness'].practice=999;
 data.tools.days['2020-01-01']={'phy-source':{practice:99,special:99,correct:99,total:99,ms:123,reads:2,grades:3,best:9}};
 const next=JSON.parse(cleanTrialDocumentSummaries(key,JSON.stringify(data),manifest)!);
 assert.equal(next.tools.days['2020-01-01']['phy-source'].practice,0);assert.equal(next.tools.days['2020-01-01']['phy-source'].correct,0);assert.equal(next.tools.days['2020-01-01']['phy-source'].ms,123);assert.equal(next.tools.days['2020-01-01']['phy-source'].grades,3);
 assert.equal(next.tools.mastery['phy-source'],undefined);assert.equal(next.tools.mastery['phy-loudness'],'2026-11-30');assert.equal(next.tools.days['2026-11-30']['phy-loudness'].practice,1);
 data.topics['phy-loudness'].attempts=[];assert.equal(JSON.parse(cleanTrialDocumentSummaries(key,JSON.stringify(data),manifest)!).tools.mastery['phy-loudness'],undefined);
});
