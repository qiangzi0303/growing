import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),folder='../../app/src/main/assets/web/app-design/';
const learningClient=require('../../scripts/learning-test-client.cjs');

test('questions stay in the current math or physics lesson and preserve the recall draft',async()=>{
 for(const subject of ['math','physics']){
  const {controller:c,w}=await fixture({subject});
  try{
   const selected=c.snapshot().selected;
   c.actions.tab('recall');
   c.actions.draft('复述草稿');
   const length=w.history.length;
   c.actions.tab('doubts');
   assert.equal(c.snapshot().view,'home');
   assert.equal(c.snapshot().tab,'doubts');
   assert.equal(c.snapshot().selected,selected);
   assert.equal(w.history.length,length);
   assert.equal(new URL(w.location.href).searchParams.get('doubts'),'1');
   c.actions.tab('recall');
   assert.equal(c.snapshot().record.draft,'复述草稿');
   assert.equal(new URL(w.location.href).searchParams.has('doubts'),false);
  }finally{c.destroy();w.close();}
 }
});

test('oral assessment replaces the linear function pilot and works in other math and physics chapters',async()=>{
 for(const [subject,chapterId,legacy] of [['math','math-8a-05',true],['math','math-8a-04',false],['physics','physics-8a-01',false]]){
  const {controller:c,w}=await fixture({subject,chapterId,legacy});
  try{
   assert.equal(c.snapshot().tab,legacy?'oral':'learn');
   c.actions.tab('oral');
   c.actions.tab('duck');
   assert.equal(c.snapshot().tab,'oral');
   assert.equal(new URL(w.location.href).searchParams.get('oral'),'1');
   assert.equal(new URL(w.location.href).searchParams.has('teach'),false);
   c.actions.tab('recall');
   assert.equal(c.snapshot().tab,'recall');
   assert.equal(new URL(w.location.href).searchParams.has('oral'),false);
  }finally{c.destroy();w.close();}
 }
});

test('math daily routes cover every curriculum node with isolated account-guarded contexts',async()=>{
 const chapters=require(folder+'math-data.js').chapters;
 let count=0;
 for(const chapter of chapters){
  const f=await fixture({chapterId:chapter.id,nodeId:chapter.nodes.at(-1).id,daily:true});
  try{
   const c=f.controller;assert.equal(c.snapshot().tab,'daily');assert.equal(c.dailyPractice.nodeId,chapter.nodes.at(-1).id);
   for(const n of chapter.nodes){
    c.actions.choose(n.id);c.actions.tab('daily');assert.equal(c.snapshot().tab,'daily');
    const url=new URL(f.w.location.href);assert.equal(url.searchParams.get('daily'),'1');assert.equal(url.searchParams.get('node'),n.id);
    const context=c.dailyPractice;assert.equal(context,c.dailyPractices[n.id]);assert.equal(context.nodeId,n.id);assert.equal(context.unitId,chapter.id);assert.equal(context.title,n.title);assert.equal(context.subject,'math');
    const pilot=chapter.id==='math-8a-04'&&n.id==='coordinates';
    assert.equal(context.key,`${pilot?'growing-math-daily-pilot-v1':'growing-math-daily-v1'}:${chapter.id}:${n.id}`);
    count++;
   }
  }finally{f.controller.destroy();f.w.close();}
 }
 assert.equal(count,68);
});

test('coordinate legacy key is retained and all daily contexts stop writes after account exit',async()=>{
 const f=await fixture({chapterId:'math-8a-04'});try{
  const c=f.controller;c.actions.choose('coordinates');c.actions.tab('daily');assert.equal(c.snapshot().tab,'daily');assert.match(f.w.location.search,/daily=1/);
  const coordinate=c.dailyPractice;assert.equal(coordinate.key,'growing-math-daily-pilot-v1:math-8a-04:coordinates');
  assert.ok(c.dailyPractice.bank);c.dailyPractice.storage.setItem('daily-fixture','draft');assert.equal(f.w.localStorage.getItem('daily-fixture'),'draft');
  c.actions.next();c.actions.tab('daily');assert.equal(c.snapshot().tab,'daily');assert.notEqual(c.dailyPractice.key,coordinate.key);
  c.destroy();assert.throws(()=>coordinate.storage.setItem('daily-fixture','overwrite'),/会话/);assert.throws(()=>c.dailyPractice.storage.setItem('daily-fixture','overwrite'),/会话/);
 }finally{f.controller.destroy();f.w.close();}
});

test('physics daily covers all forty nodes with independent contexts and the legacy length key',async()=>{
 const chapters=require(folder+'physics-data.js').chapters,keys=new Set();
 for(const chapter of chapters){
  const f=await fixture({subject:'physics',chapterId:chapter.id,nodeId:chapter.nodes.at(-1).id,daily:true,liveSources:true});
  try{
   const c=f.controller;assert.equal(c.snapshot().tab,'daily');
   for(const n of chapter.nodes){
    c.actions.choose(n.id);c.actions.tab('daily');const context=c.dailyPractice;
    assert.equal(c.snapshot().tab,'daily');assert.equal(context.subject,'physics');assert.equal(context.unitId,chapter.id);assert.equal(context.nodeId,n.id);assert.equal(context.title,n.title);
    const url=new URL(f.w.location.href);assert.equal(url.searchParams.get('daily'),'1');assert.equal(url.searchParams.get('node'),n.id);
    assert.ok(!keys.has(context.key));keys.add(context.key);
    if(n.id==='phy-length')assert.equal(context.key,'growing-physics-daily-pilot-v1:physics-8a-05:phy-length');
   }
   const context=c.dailyPractice;c.destroy();assert.throws(()=>context.storage.setItem('test','changed'),/会话/);
  }finally{f.controller.destroy();f.w.close();}
 }
 assert.equal(keys.size,40);
});

for(const subject of ['math','physics'])test(subject+' actual application submission creates immutable learning events and duplicate clicks do not',async()=>{
 const f=await fixture({subject,chapterId:subject==='math'?'math-8a-01':'physics-8a-02'}),client=learningClient();f.w.GrowingLearning=client.learning;
 try{const c=f.controller,q=c.snapshot().questions.find(q=>q.type==='choice');assert.equal(client.events().length,0);
  c.actions.practiceChoice(q.id,(q.answer+1)%q.options.length);await c.actions.submitPractice();await c.actions.submitPractice();
  assert.equal(client.events().length,1);assert.equal(client.events()[0].subject,subject);assert.equal(client.events()[0].verdict,'incorrect');assert.equal(client.events()[0].answer,q.options[(q.answer+1)%q.options.length]);
  const before=JSON.stringify(client.events()[0]);c.actions.practiceChoice(q.id,q.answer);await c.actions.submitPractice();assert.equal(client.events().length,2);assert.equal(client.events()[1].verdict,'correct');assert.equal(JSON.stringify(client.events()[0]),before);
 }finally{f.controller.destroy();f.w.close();}
});

test('source bank real submissions record question revision and answers without importing history',async()=>{
 const f=await fixture({chapterId:'math-8a-04'}),client=learningClient();f.w.GrowingLearning=client.learning;
 try{const c=f.controller;c.actions.openBank();const q=c.sourcePractice.snapshot().questions.find(q=>q.type==='choice');assert.equal(client.events().length,0);c.sourcePractice.actions.answer(q.id,q.answer);await c.sourcePractice.actions.help(q.id);await c.sourcePractice.actions.help(q.id);assert.equal(client.events().length,1);assert.equal(client.events()[0].questionRevision,q.bankRevision);assert.equal(client.events()[0].contentId,q.id);assert.equal(client.events()[0].verdict,'correct');}finally{f.controller.destroy();f.w.close();}
});
test('practice feedback survives edits and reloads, only a new graded answer changes it',async()=>{
 for(const subject of ['math','physics']){
  const chapterId=subject==='physics'?'physics-8a-02':'math-8a-01';
  const f=await fixture({subject,chapterId}),c=f.controller,key='growing-'+subject+'-lessons-v1';
  let restored;
  try{
   const q=c.snapshot().questions.find(q=>q.type==='choice');
   c.actions.practiceChoice(q.id,(q.answer+1)%q.options.length);await c.actions.submitPractice();
   assert.equal(c.snapshot().practice.feedback[q.id].passed,false);
   assert.equal(Object.keys(c.snapshot().practice.feedback).length,1,'unanswered is not incorrect');
   c.actions.practiceChoice(q.id,q.answer);
   assert.equal(c.snapshot().practice.result,null,'editing invalidates current score');
   assert.equal(c.snapshot().practice.feedback[q.id].passed,false,'editing retains last verdict');
   restored=await fixture({subject,chapterId,data:{[key]:JSON.parse(f.w.localStorage.getItem(key))}});
   assert.equal(restored.controller.snapshot().practice.feedback[q.id].passed,false);
   await restored.controller.actions.submitPractice();
   assert.equal(restored.controller.snapshot().practice.feedback[q.id].passed,true);
   const saved=JSON.parse(restored.w.localStorage.getItem(key)),node=restored.controller.snapshot().selected;
   saved.topics[node].practiceRound.items.find(i=>i.id===q.id).needsReview=true;
   restored.controller.destroy();restored.w.close();
   restored=await fixture({subject,chapterId,data:{[key]:saved}});
   assert.equal(restored.controller.snapshot().practice.feedback[q.id].passed,true,'pending preserves last known verdict');
  }finally{c.destroy();f.w.close();restored?.controller.destroy();restored?.w.close();}
 }
});
test('application hints unlock after two math or physics mistakes and survive reload',async()=>{
 for(const subject of ['math','physics']){
  const chapterId=subject==='physics'?'physics-8a-02':'math-8a-01',key='growing-'+subject+'-lessons-v1';
  let f=await fixture({subject,chapterId});
  try{
   let c=f.controller;const q=c.snapshot().questions.find(q=>q.type==='choice'),P=f.w.GrowingPracticeProgress;
   for(let count=1;count<=3;count++){
    c.actions.practiceChoice(q.id,(q.answer+count)%q.options.length);await c.actions.submitPractice();
    assert.equal(P.wrongCount(c.snapshot().record,q),count);
    await c.actions.submitPractice();assert.equal(P.wrongCount(c.snapshot().record,q),count,'duplicate group submission is not a new error');
    assert.equal(c.actions.practiceHelp(q.id),true);
    assert.equal(!!c.snapshot().record.practiceAssisted?.[q.id]?.value,count>=2,'knowledge-only help is unassisted');
    const data={[key]:JSON.parse(f.w.localStorage.getItem(key))};c.destroy();f.w.close();
    f=await fixture({subject,chapterId,data});c=f.controller;
    assert.equal(P.wrongCount(c.snapshot().record,q),count,'reload keeps count');
   }
   c.actions.practiceChoice(q.id,q.answer);await c.actions.submitPractice();assert.equal(P.wrongCount(c.snapshot().record,q),3);
   c.actions.practiceChoice(q.id,(q.answer+1)%4);
   f.w.Storage.prototype.setItem=()=>{throw Error('quota');};await c.actions.submitPractice();
   assert.equal(P.wrongCount(c.snapshot().record,q),3,'storage failure does not count');
  }finally{f.controller.destroy();f.w.close();}
 }
});
async function fixture({subject='math',data={},active=()=>true,request=async()=>'',photoApi,chapterId,nodeId,daily=false,legacy=false,liveSources=false,sourceBankOverride}={}){
 const dom=new JSDOM('<main></main>',{url:'https://learn.test/math-course.html?chapter=math-8a-01',runScripts:'outside-only'}),w=dom.window;
 for(const [name,file] of Object.entries({GrowingMath:'math-data.js',GrowingPhysics:'physics-data.js',GrowingPracticeProgress:'practice-progress.js',GrowingPracticeMathUpper:'practice-math-upper.js',GrowingPracticeMathLower:'practice-math-lower.js',GrowingPracticePhysics:'practice-physics.js',GrowingWeek13:'math-week13.js',GrowingHandwriting:'handwriting-core.js',GrowingCourseTools:'course-tools.js',GrowingMathFeedback:'math-feedback.js'}))w[name]=require(folder+file);
 w.GrowingMathFigure=w.GrowingPhysicsFigure=()=>'<svg></svg>';w.GrowingCourseSpeech={create:()=>({stop(){},play(){}})};w.UnitRewards={register(){},update(){}};w.GrowingCourseAI={request};w.GrowingHandwritingAI={request};
 w.eval(await readFile(new URL('../../platform-web/question-drawing.js',import.meta.url),'utf8'));
 w.GrowingMathStudyFocus=require(folder+'math-study-focus.js');
 for(const [name,file] of Object.entries({GrowingMathSourceBank:'math-source-bank.js',GrowingThermalSourceBank:'thermal-source-bank.js',GrowingMathSourceSession:'math-source-session.js',GrowingMathSourceFigures:'math-source-figures.js',GrowingMathSourceAnswer:'math-source-answer.js',GrowingMathSourceMigration:'math-source-migration.js'}))w[name]=require(folder+file);
 // Keep legacy behavior fixtures stable; coverage tests opt into the current downloaded bank.
 if(liveSources)w.GrowingJiangnanhuiSource=require(folder+'jiangnanhui-source-bank.js');
 for(const file of ['trial-source-bank.js','application-practice.js'])w.eval(await readFile(new URL(folder+file,import.meta.url),'utf8'));
 if(sourceBankOverride)w.GrowingTrialSourceBank={bank:()=>sourceBankOverride};
 w.eval(await readFile(new URL(folder+'math-source-practice.js',import.meta.url),'utf8'));
 if(photoApi)w.GrowingQuestionAttempts={context:async()=>({studentId:'student',api:photoApi})};
 for(const [key,value] of Object.entries(data))w.localStorage.setItem(key,JSON.stringify(value));
 w.eval(await readFile(new URL(folder+'student-math-course.js',import.meta.url),'utf8'));
 const chapter=chapterId||(subject==='physics'?'physics-8a-01':'math-8a-01');const controller=w.GrowingStudentMathCourse.create({subject,params:new URLSearchParams({chapter,...(nodeId?{node:nodeId}:{}),...(daily?{daily:'1'}:{}),...(legacy?{teach:'1'}:{})}),storage:w.localStorage,active});
 return {dom,w,controller};
}
test('source entry counters track current verdicts, deduplicate mistakes and retain removed wrong questions in total',async()=>{
 const f=await fixture({chapterId:'math-8a-04'}),c=f.controller,key='growing-math-lessons-v1';
 try{
  c.actions.openBank();
  const [correct,wrong]=c.sourcePractice.snapshot().questions.filter(q=>q.type==='choice');
  const initial=c.snapshot().sourceCounts;assert.ok(initial.bank.total>2);assert.equal(initial.bank.correct,0);assert.equal(initial.wrong.total,0);
  const seen=[];const off=c.subscribe(m=>seen.push(m.sourceCounts));
  c.sourcePractice.actions.answer(correct.id,correct.answer);await c.sourcePractice.actions.help(correct.id);
  c.sourcePractice.actions.answer(wrong.id,(wrong.answer+1)%wrong.options.length);await c.sourcePractice.actions.help(wrong.id);
  let counts=c.snapshot().sourceCounts;
  assert.equal(counts.bank.correct,1);assert.equal(counts.bank.incorrect,1);assert.equal(counts.wrong.remaining,1);assert.equal(counts.wrong.total,1);
  assert.ok(seen.some(s=>s.bank.correct===1&&s.bank.incorrect===1),'completed grading notifies navigation counts');off();
  await c.sourcePractice.actions.help(wrong.id);assert.equal(c.snapshot().sourceCounts.wrong.total,1);
  c.sourcePractice.actions.answer(wrong.id,wrong.answer);await c.sourcePractice.actions.help(wrong.id);
  counts=c.snapshot().sourceCounts;assert.equal(counts.bank.correct,2);assert.equal(counts.bank.incorrect,0);assert.equal(counts.wrong.total,1);
  const data=JSON.parse(f.w.localStorage.getItem(key)),R=require(folder+'math-source-review.js'),s=data.sourcePractice['math-8a-04'];
  const at=(s.review.questions[wrong.id].lastAt||Date.now())+1;
  for(let i=0;i<2;i++)s.review=R.applyAttempt(s.review,wrong.id,{id:'review-'+i,at:at+i,verdict:'correct',mode:'review',roundId:'round-'+i,assisted:false});
  s.review=R.applyAttempt(s.review,correct.id,{id:'pending',at:at+2,verdict:'pending',mode:'bank'});
  f.w.localStorage.setItem(key,JSON.stringify(data));
  counts=c.snapshot().sourceCounts;assert.equal(counts.wrong.remaining,0);assert.equal(counts.wrong.total,1);assert.equal(counts.bank.correct,2);
  const restored=await fixture({chapterId:'math-8a-04',data:{[key]:data}});
  try{assert.deepEqual(JSON.parse(JSON.stringify(restored.controller.snapshot().sourceCounts)),JSON.parse(JSON.stringify(counts)));}finally{restored.controller.destroy();restored.w.close();}
 }finally{c.destroy();f.w.close();}
});

test('all five physics chapters share single-question counters across bank, wrong and training entries',async()=>{
 for(let i=1;i<=5;i++){
  const chapterId='physics-8a-0'+i,f=await fixture({subject:'physics',chapterId,liveSources:true}),c=f.controller,key='growing-physics-lessons-v1';let restored;
  try{
   assert.equal(c.snapshot().sourceEnabled,true);c.actions.openBank();
   const sp=c.sourcePractice,initial=JSON.parse(JSON.stringify(c.snapshot().sourceCounts));
   assert.equal(sp.snapshot().view,'bank');assert.equal(initial.bank.total,sp.snapshot().total);
   const q=sp.snapshot().questions.find(q=>q.type==='choice');
   sp.actions.answer(q.id,(q.answer+1)%q.options.length);await sp.actions.help(q.id);
   let counts=c.snapshot().sourceCounts;
   assert.equal(counts.bank.incorrect,1);assert.equal(counts.wrong.remaining,1);assert.equal(counts.wrong.total,1);
   await sp.actions.help(q.id);assert.equal(c.snapshot().sourceCounts.wrong.total,1);
   c.actions.openWrong();assert.equal(sp.snapshot().view,'wrong');assert.ok(sp.snapshot().questions.some(row=>row.id===q.id));
   c.actions.trainTopic(q.topic);assert.equal(sp.snapshot().view,'bank');assert.equal(c.snapshot().sourceCounts.bank.total,initial.bank.total,'filter must not shrink chapter totals');
   sp.actions.answer(q.id,q.answer);await sp.actions.help(q.id);
   counts=c.snapshot().sourceCounts;assert.equal(counts.bank.correct,1);assert.equal(counts.bank.incorrect,0);assert.equal(counts.wrong.total,1);
   const data=JSON.parse(f.w.localStorage.getItem(key));
   restored=await fixture({subject:'physics',chapterId,liveSources:true,data:{[key]:data}});
   assert.deepEqual(JSON.parse(JSON.stringify(restored.controller.snapshot().sourceCounts)),JSON.parse(JSON.stringify(counts)));
   assert.equal(f.w.localStorage.getItem('growing-math-lessons-v1'),null,'physics must not save math progress');
  }finally{c.destroy();f.w.close();restored?.controller.destroy();restored?.w.close();}
 }
});

test('entry totals match extra-only banks and include training resource questions once',async()=>{
 const base=require(folder+'math-source-bank.js').bank('math-8a-04'),application=base.questions.find(q=>q.application);
 const bank={...base,bankExtrasOnly:true,resources:[{documentId:'training-test',title:'专题测试',resourceType:'专题资料'}],questions:base.questions.map(q=>q.id===application.id?{...q,sourceAliases:[q.source,{documentId:'training-test'},{resourceId:'training-test'}]}:q)};
 const f=await fixture({chapterId:'math-8a-04',sourceBankOverride:bank});
 try{
  const counts=f.controller.snapshot().sourceCounts,bankTotal=bank.questions.filter(q=>!q.application).length;
  assert.equal(counts.bank.total,bankTotal);assert.equal(counts.training.total,bankTotal+1);
  f.controller.actions.openBank();assert.equal(f.controller.sourcePractice.snapshot().total,counts.bank.total);
  f.controller.actions.trainResource('training-test');assert.equal(f.controller.sourcePractice.snapshot().total,1);
 }finally{f.controller.destroy();f.w.close();}
});

test('ordinary training counters use graded application feedback and expose no fabricated source questions',async()=>{
 const f=await fixture({chapterId:'math-8a-01'}),c=f.controller;
 try{
  assert.equal(c.snapshot().sourceEnabled,false);let counts=c.snapshot().sourceCounts;
  assert.deepEqual(JSON.parse(JSON.stringify(counts.bank)),{correct:0,incorrect:0,total:0});assert.equal(counts.training.total,c.snapshot().chapter.nodes.length*10);
  const q=c.snapshot().questions.find(q=>q.type==='choice');
  c.actions.practiceChoice(q.id,(q.answer+1)%q.options.length);await c.actions.submitPractice();
  counts=c.snapshot().sourceCounts;assert.equal(counts.training.incorrect,1);assert.equal(counts.wrong.total,1);
  c.actions.practiceChoice(q.id,q.answer);await c.actions.submitPractice();
  counts=c.snapshot().sourceCounts;assert.equal(counts.training.correct,1);assert.equal(counts.training.incorrect,0);assert.equal(counts.wrong.remaining,0);assert.equal(counts.wrong.total,1);
 }finally{c.destroy();f.w.close();}
});

test('Feynman resets only a saved score below eight in math and physics',async()=>{
 for(const subject of ['math','physics'])for(const score of (subject==='math'?[0,6,6.5,7,7.5,8]:[0,6,7,8])){
  const answer='这是自己的概念解释，包括条件、方法和一个例子。';
  const result=subject==='physics'?{score,criticalErrors:[],feedback:'复述反馈'}:{criteria:['core','condition','example','boundary'].map((id,i)=>({id,score:score===0?0:[score-4,2,1,1][i],evidence:answer,feedback:'待改进'})),good:[],gaps:[],criticalErrors:[],followup:'为什么？',comment:'复述反馈'};
  const f=await fixture({subject,request:async()=>JSON.stringify(result)}),c=f.controller;
  try{c.actions.draft(answer);await c.actions.grade();const s=c.snapshot(),saved=JSON.parse(f.w.localStorage.getItem('growing-'+subject+'-lessons-v1')).topics[s.node.id];assert.equal(s.record.draft,score<8?'':answer);assert.equal(saved.draft,s.record.draft);assert.equal(saved.attempts.at(-1).score,score);assert.equal(saved.attempts.at(-1).answer,answer);assert.equal(saved.attempts.at(-1).feedback,'复述反馈');c.actions.draft('重新录入的解释');assert.equal(c.snapshot().record.draft,'重新录入的解释');}finally{c.destroy();f.w.close();}
 }
});

test('a low Feynman score cannot erase the draft when storage fails',async()=>{
 const f=await fixture({subject:'physics',request:async()=>JSON.stringify({score:1,feedback:'重写',criticalErrors:[]})}),c=f.controller,answer='这是自己的概念解释，包括条件、方法和一个例子。';
 try{c.actions.draft(answer);f.w.Storage.prototype.setItem=()=>{throw Error('quota');};await c.actions.grade();assert.equal(c.snapshot().record.draft,answer);assert.equal(c.snapshot().record.attempts.length,0);}finally{c.destroy();f.w.close();}
});

test('a low Feynman result preserves historical answers and a newer draft typed while waiting',async()=>{
 for(const subject of ['math','physics']){
  const answer='这是本次提交的解释，包括条件、方法和一个例子。',newDraft='这是等待评分时重新输入的完整解释。';
  const response=score=>subject==='physics'?{score,criticalErrors:[],feedback:'复述反馈'}:{criteria:['core','condition','example','boundary'].map((id,i)=>({id,score:[score-4,2,1,1][i],evidence:answer,feedback:'待改进'})),good:[],gaps:[],criticalErrors:[],followup:'为什么？',comment:'复述反馈'};
  let resolve,pending=false;
  const f=await fixture({subject,request:()=>pending?new Promise(r=>resolve=r):Promise.resolve(JSON.stringify(response(8)))}),c=f.controller;
  try{
   c.actions.draft(answer);await c.actions.grade();
   const previous=JSON.parse(JSON.stringify(c.snapshot().record.attempts));
   pending=true;const grading=c.actions.grade();c.actions.draft(newDraft);
   resolve(JSON.stringify(response(7)));await grading;
   assert.equal(c.snapshot().record.draft,newDraft);
   assert.deepEqual(JSON.parse(JSON.stringify(c.snapshot().record.attempts.slice(0,-1))),previous);
   assert.equal(c.snapshot().record.attempts.at(-1).answer,answer);
   pending=false;c.actions.draft(answer);await c.actions.grade();
   const saved=JSON.parse(f.w.localStorage.getItem('growing-'+subject+'-lessons-v1'));
   const restarted=await fixture({subject,data:{['growing-'+subject+'-lessons-v1']:saved}});
   assert.equal(restarted.controller.snapshot().record.attempts.length,3);
   restarted.controller.destroy();restarted.w.close();
  }finally{c.destroy();f.w.close();}
 }
});

test('duck lecture uses realtime, tracks pause and stops on topic changes without opening a panel',async()=>{
 for(const subject of ['math','physics']){
  const f=await fixture({subject}),c=f.controller,w=f.w;let toggles=0,stops=0;
  const emit=state=>w.dispatchEvent(new w.CustomEvent('duck:teaching-state',{detail:{courseId:w.GrowingDuckContext.id,state}}));
  w.Audio=class{constructor(){assert.fail('must not use packaged audio');}};
  w.GrowingDuckCourse={toggleTeaching(){toggles++;emit(c.snapshot().teachingState==='playing'?'paused':'playing');},stopTeaching(){stops++;emit('idle');},show(){assert.fail('must not open a panel');}};
  try{
   c.actions.teach();assert.equal(c.snapshot().teachingState,'playing');c.actions.teach();assert.equal(c.snapshot().teachingState,'paused');c.actions.teach();assert.equal(toggles,3);
   const oldId=w.GrowingDuckContext.id;c.actions.next();assert.equal(stops,1);assert.equal(c.snapshot().teachingState,'idle');
   w.dispatchEvent(new w.CustomEvent('duck:teaching-state',{detail:{courseId:oldId,state:'playing'}}));assert.equal(c.snapshot().teachingState,'idle');
   c.actions.teach();c.actions.markRead();assert.equal(c.snapshot().tab,'recall');assert.equal(stops,2);
   c.actions.tab('learn');c.actions.teach();c.destroy();assert.equal(stops,4);
  }finally{c.destroy();w.close();}
 }
});

test('math controller retains original records and ten exact practice IDs, drafts and self-checks',async()=>{
 const f=await fixture();const c=f.controller,s=c.snapshot();assert.equal(s.kind,'course');assert.equal(s.questions.length,10);assert.ok(s.questions.every(q=>q.id.startsWith(s.node.id+'-application-')));c.actions.draft('自己的解释需要写完整，举出一个具体例子。');c.actions.self([0,1]);c.actions.markRead();const saved=JSON.parse(f.w.localStorage.getItem('growing-math-lessons-v1'));assert.equal(saved.topics[s.node.id].seen,true);assert.equal(saved.topics[s.node.id].self.length,2);assert.match(saved.topics[s.node.id].draft,/自己的解释/);assert.equal(c.snapshot().tab,'recall');c.destroy();f.dom.window.close();
});
test('destroy cancels AI and rejects late results; a changed account cannot write',async()=>{
 let resolve,signal,valid=true;const f=await fixture({active:()=>valid,request:options=>{signal=options.signal;return new Promise(r=>resolve=r);}}),c=f.controller;
 c.actions.draft('解释需要足够详细，包含条件、理由和具体例子。');const grading=c.actions.grade();assert.ok(signal);const before=f.w.localStorage.getItem('growing-math-lessons-v1');valid=false;c.destroy();assert.equal(signal.aborted,true);resolve('{"score":10}');await grading;assert.equal(f.w.localStorage.getItem('growing-math-lessons-v1'),before);f.dom.window.close();
});
test('unreadable archives are never overwritten and physics grading preserves schema checks',async()=>{
 const broken=await fixture({data:{'growing-math-lessons-v1':{version:99,topics:{}}}});const before=broken.w.localStorage.getItem('growing-math-lessons-v1');broken.controller.actions.draft('本地草稿仍可保留');assert.equal(broken.w.localStorage.getItem('growing-math-lessons-v1'),before);assert.match(broken.controller.snapshot().storageError,/原|读取/);broken.controller.destroy();broken.dom.window.close();
 const f=await fixture({subject:'physics',request:async()=>JSON.stringify({score:9,criticalErrors:[],feedback:'有效解释',gaps:[]})}),c=f.controller;c.actions.draft('声音由振动产生，传播需要介质，真空中不能传声。');await c.actions.grade();const s=c.snapshot();assert.equal(s.record.attempts.at(-1).score,9);assert.ok(f.w.localStorage.getItem('growing-physics-lessons-v1'));assert.equal(f.w.localStorage.getItem('growing-math-lessons-v1'),null);c.destroy();f.dom.window.close();
});

test('math rubric verifies quoted evidence and rejects fabricated high marks',async()=>{
 const answer='这是我的完整解释，包含概念条件例子和边界。';let good=true;
 const f=await fixture({active:()=>undefined,request:async()=>JSON.stringify({criteria:['core','condition','example','boundary'].map((id,i)=>({id,score:[4,2,2,2][i],evidence:good?'我的完整解释':'未出现的证据',feedback:'准确'})),good:[],gaps:[],criticalErrors:[],followup:'为什么？',comment:'概念正确'})}),c=f.controller;
 c.actions.draft(answer);await c.actions.grade();assert.equal(c.snapshot().record.attempts.at(-1).score,10);good=false;await c.actions.grade();assert.equal(c.snapshot().record.attempts.length,1);assert.match(c.snapshot().message,/证据/);c.destroy();f.w.close();
});

test('a cancelled evidence repair cannot save its late response',async()=>{
 const answer='这是我的完整解释，包含概念条件例子和边界。';let count=0,resolve;
 const result={criteria:['core','condition','example','boundary'].map((id,i)=>({id,score:[4,2,2,2][i],evidence:answer,feedback:'准确'})),good:[],gaps:[],criticalErrors:[],followup:'为什么？',comment:'概念正确'};
 const f=await fixture({request:async()=>{if(++count===1)return JSON.stringify({...result,criteria:result.criteria.map(c=>({...c,evidence:'改写的原话'}))});return new Promise(r=>resolve=r);}}),c=f.controller;
 try{c.actions.draft(answer);const job=c.actions.grade();await new Promise(r=>setTimeout(r,0));assert.equal(count,2);c.actions.cancelGrade();resolve(JSON.stringify(result));await job;assert.equal(c.snapshot().record.attempts.length,0);assert.equal(c.snapshot().record.draft,answer);}finally{c.destroy();f.w.close();}
});
test('changing knowledge cancels late grades and answer drafts survive cancellation',async()=>{
 let resolve;const f=await fixture({request:()=>new Promise(r=>resolve=r)}),c=f.controller;
 c.actions.draft('我的解释包括概念、条件、方法和一个完整例子。');const grading=c.actions.grade();const original=c.snapshot().node.id;c.actions.choose(c.snapshot().chapter.nodes[1].id);resolve('{}');await grading;assert.equal(JSON.parse(f.w.localStorage.getItem('growing-math-lessons-v1')).topics[original].attempts.length,0);
 c.actions.doubtDraft('这个知识点的使用条件是什么？');const asking=c.actions.ask();c.actions.cancelDoubt();resolve('迟到的解释');await asking;assert.match(c.snapshot().doubt.draft,/使用条件/);assert.equal(c.snapshot().doubt.messages.length,0);c.destroy();f.w.close();
});

function answers(f){
 const c=f.controller,w=f.w,C=w.GrowingHandwriting,A=w.GrowingApplicationPractice;
 for(const [i,q] of c.snapshot().questions.entries())if(q.type==='choice')c.actions.practiceChoice(q.id,q.answer);else {const doc=C.create(c.snapshot().subject,c.snapshot().chapter.id,A.prompt(q)),key=C.PREFIX+'12345678-1234-1234-1234-123456789ab'+i;doc.photos=['data:image/jpeg;base64,/9j/AAAA'];w.localStorage.setItem(key,JSON.stringify(doc));}
 w.Image=class{decode(){return Promise.resolve();}};
 w.GrowingHandwritingAI.pageImage=async(strokes,draw,width,height,image)=>image.src;
}
const photoGrade=(id,extra={})=>({score:100,parts:[20,30,30,20],feedback:'正确',needsReview:false,source:'handwriting',corrections:[],knowledge:[{nodeId:id,score:100,feedback:'正确'}],...extra});

test('guidance is optional and snapshot enrichment never changes question text or scores',async()=>{
 const f=await fixture(),c=f.controller,w=f.w;
 assert.equal(c.snapshot().questions[8].guidance,null);
 const before=w.localStorage.length;let calls=0;
 w.GrowingGeometryGuidance={get:q=>{calls++;return q.type==='solution'?{id:q.id}:null;}};
 for(const id of ['cong-hl','perp-bisector','angle-bisector']){
  c.actions.choose(id);const original=w.GrowingApplicationPractice.questions(c.snapshot().node,'math');
  const s=c.snapshot();assert.deepEqual(s.questions.map(q=>q.prompt),original.map(q=>q.prompt));
  for(const q of s.questions.slice(8))assert.equal(q.guidance.id,q.id);
  const previousCalls=calls;c.snapshot();assert.equal(calls,previousCalls);
 }
 w.location.hash='#question-angle-bisector-application-9';c.actions.tab('practice');assert.equal(w.location.hash,'#question-angle-bisector-application-9');
 assert.ok(calls);assert.equal(w.localStorage.length,before);c.destroy();w.close();
});

test('group submission accepts pen originals, preserves mixed pages and invalidates edited revisions',async()=>{
 const f=await fixture(),c=f.controller,w=f.w,C=w.GrowingHandwriting,A=w.GrowingApplicationPractice;
 const q=c.snapshot().questions[8],doc=C.create('math',c.snapshot().chapter.id,A.prompt(q)),key=C.PREFIX+'12345678-1234-1234-1234-123456789abc';
 const pen={tool:'pen',width:4,points:[[10,20,.5]]};doc.pages=[[pen],[]];doc.photos=[null,'data:image/jpeg;base64,/9j/AAAA'];
 w.localStorage.setItem(key,JSON.stringify(doc));w.Image=class{decode(){return Promise.resolve();}};
 const rendered=[];w.GrowingHandwritingAI.pageImage=async(strokes,draw,width,height,image)=>{rendered.push({strokes,image});return image?'photo-page':'pen-page';};
 w.GrowingHandwritingAI.request=async input=>{assert.deepEqual([...input.pages],['pen-page','photo-page']);return photoGrade(q.topic);};
 assert.equal(c.snapshot().practice.completed,1);await c.actions.submitPractice();assert.equal(c.snapshot().practice.result.score,1);
 assert.deepEqual(JSON.parse(JSON.stringify(rendered[0].strokes)),[pen]);assert.equal(rendered[0].image,null);assert.ok(rendered[1].image);
 const updated=JSON.parse(w.localStorage.getItem(key));C.change(updated);updated.pages=[[pen]];updated.photos=[null];w.localStorage.setItem(key,JSON.stringify(updated));assert.equal(c.snapshot().practice.result,null);
 w.GrowingHandwritingAI.request=async input=>{assert.deepEqual([...input.pages],['pen-page']);return photoGrade(q.topic);};
 assert.equal(c.snapshot().practice.completed,1);await c.actions.submitPractice();assert.equal(c.snapshot().practice.result.score,1);
 updated.pages=[[{...pen,tool:'eraser'}]];updated.photos=[null];w.localStorage.setItem(key,JSON.stringify(updated));assert.equal(c.snapshot().practice.completed,0);
 updated.pages=[[]];w.localStorage.setItem(key,JSON.stringify(updated));assert.equal(c.snapshot().practice.completed,0);c.destroy();w.close();
});

test('partial choices submit without AI, keep unanswered items at zero and allow later completion',async()=>{
 for(const subject of ['math','physics']){
  const chapterId=subject==='physics'?'physics-8a-02':'math-8a-01';
  const f=await fixture({subject,chapterId}),c=f.controller,w=f.w,qs=c.snapshot().questions;let calls=0;
  w.GrowingHandwritingAI.request=async()=>{calls++;return photoGrade(c.snapshot().selected);};
  c.actions.practiceChoice(qs[0].id,qs[0].answer);await c.actions.submitPractice();
  let s=c.snapshot();assert.equal(s.practice.result.score,1,s.practice.message);assert.equal(s.practice.result.pending,0);assert.equal(s.practice.result.saved,true);assert.equal(s.practice.result.items.filter(q=>q.unanswered).length,9);assert.equal(calls,0);assert.equal(w.GrowingPracticeProgress.result(s.record).passed,false);
  const invalid=JSON.parse(JSON.stringify(s.record.practiceRound));invalid.items[1].passed=true;assert.equal(w.GrowingPracticeProgress.round(invalid),false);
  await c.actions.submitPractice();assert.equal(c.snapshot().calendar.totals.practice,1);
  const data=Object.fromEntries(Object.keys(w.localStorage).map(k=>[k,JSON.parse(w.localStorage.getItem(k))]));
  c.destroy();w.close();const restored=await fixture({subject,chapterId,data});assert.equal(restored.controller.snapshot().practice.result.score,1);restored.controller.destroy();restored.w.close();
 }
});

test('partial photo submission grades only uploaded solutions and can be completed later',async()=>{
 const f=await fixture(),c=f.controller,w=f.w;answers(f);const qs=c.snapshot().questions;
 const removed=c.snapshot().questions[9].key;w.localStorage.removeItem(removed);let calls=0;
 w.GrowingHandwritingAI.request=async()=>{calls++;return photoGrade(c.snapshot().selected);};
 await c.actions.submitPractice();assert.equal(calls,1);assert.equal(c.snapshot().practice.result.score,9);assert.equal(c.snapshot().practice.result.pending,0);assert.equal(c.snapshot().practice.result.items[9].unanswered,true);
 answers(f);await c.actions.submitPractice();assert.equal(calls,3);assert.equal(c.snapshot().practice.result.score,10);assert.equal(w.GrowingPracticeProgress.result(c.snapshot().record).passed,true);
 c.destroy();w.close();
});

test('choice drafts do not default to A and restore independently of old results',async()=>{
 const f=await fixture(),c=f.controller;assert.equal(c.snapshot().practice.completed,0);await c.actions.submitPractice();assert.match(c.snapshot().practice.message,/至少作答1题/);const q=c.snapshot().questions[0];c.actions.practiceChoice(q.id,0);assert.equal(c.snapshot().practice.choices[q.id],0);assert.equal(c.snapshot().practice.completed,1);
 const data=Object.fromEntries(Object.keys(f.w.localStorage).map(k=>[k,JSON.parse(f.w.localStorage.getItem(k))]));c.destroy();f.w.close();const restored=await fixture({data});assert.equal(restored.controller.snapshot().practice.choices[q.id],0);assert.equal(restored.controller.snapshot().practice.result,null);restored.controller.destroy();restored.w.close();
});

test('math choices can be cleared without erasing graded history and stay empty after reload',async()=>{
 const f=await fixture(),c=f.controller;let restored;
 try{
  const q=c.snapshot().questions.find(q=>q.type==='choice');
  c.actions.practiceChoice(q.id,(q.answer+1)%4);await c.actions.submitPractice();
  const before=c.snapshot(),history=JSON.stringify(before.record.practiceRound),mistakes=JSON.stringify(before.record.practiceMistakes);
  c.actions.practiceChoice(q.id,null);
  assert.equal(c.snapshot().practice.choices[q.id],undefined);assert.equal(c.snapshot().practice.completed,0);assert.equal(c.snapshot().practice.result,null);
  assert.equal(c.snapshot().practice.feedback[q.id].passed,false);assert.equal(JSON.stringify(c.snapshot().record.practiceRound),history);assert.equal(JSON.stringify(c.snapshot().record.practiceMistakes),mistakes);
  assert.equal(Object.hasOwn(c.snapshot().record.practiceChoices,q.id),false);
  const data=Object.fromEntries(Object.keys(f.w.localStorage).map(k=>[k,JSON.parse(f.w.localStorage.getItem(k))]));
  restored=await fixture({data});assert.equal(restored.controller.snapshot().practice.choices[q.id],undefined);assert.equal(restored.controller.snapshot().practice.completed,0);assert.equal(restored.controller.snapshot().practice.result,null);
  restored.controller.actions.practiceChoice(q.id,q.answer);assert.equal(restored.controller.snapshot().practice.choices[q.id],q.answer);
 }finally{c.destroy();f.w.close();restored?.controller.destroy();restored?.w.close();}
 const physics=await fixture({subject:'physics',chapterId:'physics-8a-02'});
 try{const q=physics.controller.snapshot().questions.find(q=>q.type==='choice');physics.controller.actions.practiceChoice(q.id,0);physics.controller.actions.practiceChoice(q.id,null);assert.equal(physics.controller.snapshot().practice.choices[q.id],undefined);assert.equal(physics.controller.snapshot().practice.completed,0);}finally{physics.controller.destroy();physics.w.close();}
});

test('uploads save only solution photos, retain originals and never grade before group submission',async()=>{
 let calls=0;const f=await fixture({request:async()=>{calls++;}}),w=f.w,c=f.controller,qs=c.snapshot().questions;
 w.Image=class{naturalWidth=100;naturalHeight=100;decode(){return Promise.resolve();}};w.URL.createObjectURL=()=> 'blob:photo';w.URL.revokeObjectURL=()=>{};
 const create=w.document.createElement.bind(w.document);w.document.createElement=tag=>tag==='canvas'?{getContext:()=>({fillRect(){},drawImage(){}}),toDataURL:()=> 'data:image/jpeg;base64,/9j/AAAA'}:create(tag);
 const file=new w.File(['photo'],'answer.jpg',{type:'image/jpeg'});await c.actions.uploadPhoto(qs[0].id,file);assert.equal(w.localStorage.length,0);
 await c.actions.uploadPhoto(qs[8].id,file);assert.equal(calls,0);assert.equal(c.snapshot().questions[8].photos.length,1);assert.equal(c.snapshot().practice.completed,1);assert.equal(c.snapshot().record.practicePhoto,undefined);assert.equal(c.snapshot().record.practiceRound,undefined);
 const previous=c.snapshot().questions[8].key;await c.actions.uploadPhoto(qs[8].id,file);assert.notEqual(c.snapshot().questions[8].key,previous);assert.ok(w.localStorage.getItem(previous));
 const uploaded=c.snapshot().questions;assert.equal(uploaded[8].uploads.length,2);assert.ok(uploaded[8].uploads.some(row=>row.key===previous&&row.grades.length===0));assert.equal(uploaded[9].uploads.length,0);assert.equal(uploaded[8].writingHref,undefined);c.destroy();w.close();
});

test('one group submission grades two actual photos, saves a ten-point score and avoids duplicate rounds',async()=>{
 for(const subject of ['math','physics']){
 const chapterId=subject==='physics'?'physics-8a-02':'math-8a-01';
 const f=await fixture({subject,chapterId}),c=f.controller,w=f.w;answers(f);const qs=c.snapshot().questions;let calls=0;
 w.GrowingHandwritingAI.request=async input=>{calls++;assert.deepEqual([...input.nodeIds],[qs[0].topic]);assert.ok(qs.filter(q=>q.type==='solution').some(q=>q.prompt===input.prompt));assert.equal(input.pages[0],'data:image/jpeg;base64,/9j/AAAA');return photoGrade(qs[0].topic);};
 c.actions.practiceChoice(qs[0].id,(qs[0].answer+1)%4);const task=c.actions.submitPractice();assert.equal(c.snapshot().practice.busy,true);assert.equal(c.snapshot().practice.result,null);await c.actions.submitPractice();await task;
 const s=c.snapshot();assert.equal(calls,2);assert.equal(s.practice.result.score,9);assert.equal(s.practice.result.pending,0);assert.equal(s.practice.result.saved,true);assert.equal(s.calendar.totals.practice,1);assert.equal(w.GrowingPracticeProgress.result(s.record).total,10);await c.actions.submitPractice();assert.equal(calls,2);assert.equal(c.snapshot().calendar.totals.practice,1);
 const data=Object.fromEntries(Object.keys(w.localStorage).map(k=>[k,JSON.parse(w.localStorage.getItem(k))]));c.destroy();w.close();const restored=await fixture({subject,chapterId,data});assert.equal(restored.controller.snapshot().practice.result.score,9);restored.controller.actions.practiceChoice(qs[0].id,qs[0].answer);assert.equal(restored.controller.snapshot().practice.result,null);restored.controller.destroy();restored.w.close();
 }
});

test('low knowledge marks and review results cannot earn solution credit',async()=>{
 const f=await fixture(),c=f.controller,w=f.w;answers(f);let calls=0;const id=c.snapshot().selected;
 w.GrowingHandwritingAI.request=async()=>{if(++calls===1)return photoGrade(id,{knowledge:[{nodeId:id,score:70,feedback:'条件遗漏'}]});const grade=photoGrade(id,{needsReview:true,score:null,parts:null});delete grade.knowledge;return grade;};
 try{await c.actions.submitPractice();assert.ok(c.snapshot().practice.result,c.snapshot().practice.message);assert.equal(c.snapshot().practice.result.score,8);assert.equal(c.snapshot().practice.result.pending,1);assert.equal(w.GrowingPracticeProgress.result(c.snapshot().record).passed,false);}finally{c.destroy();w.close();}
});

test('group grading blocks stale revisions, topic changes and destroyed-session writes',async()=>{
 for(const change of ['revision','topic','destroy','account']){
 let resolve,active=true;const f=await fixture({active:()=>active}),c=f.controller,w=f.w;answers(f);const q=c.snapshot().questions[8],key=c.snapshot().questions[8].key,id=q.topic;
 w.GrowingHandwritingAI.request=()=>new Promise(r=>resolve=r);const task=c.actions.submitPractice();await new Promise(r=>setTimeout(r,0));assert.equal(typeof resolve,'function');
 if(change==='revision'){const doc=JSON.parse(w.localStorage.getItem(key));w.GrowingHandwriting.change(doc);w.localStorage.setItem(key,JSON.stringify(doc));}else if(change==='topic')c.actions.choose(c.snapshot().chapter.nodes[1].id);else if(change==='destroy')c.destroy();else active=false;
 const before=w.localStorage.getItem(key);resolve(photoGrade(id));await task;assert.equal(w.localStorage.getItem(key),before);assert.equal(JSON.parse(w.localStorage.getItem('growing-math-lessons-v1')).topics[id].practiceRound,undefined);if(change==='revision')assert.match(c.snapshot().practice.message,/更新/);if(change==='topic'){assert.equal(c.snapshot().practice.result,null);assert.equal(c.snapshot().practice.completed,0);}c.destroy();w.close();
 }
});

test('a failed grading request preserves answers without committing a partial group',async()=>{
 const f=await fixture(),c=f.controller,w=f.w;answers(f);let calls=0;w.GrowingHandwritingAI.request=async()=>{if(++calls===2)throw Error('服务暂不可用');return photoGrade(c.snapshot().selected);};await c.actions.submitPractice();assert.equal(c.snapshot().practice.result,null);assert.equal(c.snapshot().record.practiceRound,undefined);assert.equal(c.snapshot().practice.completed,10);assert.match(c.snapshot().practice.message,/服务暂不可用/);c.destroy();w.close();
});

test('saving a completed group can retry without grading again or double-counting activity',async()=>{
 const f=await fixture(),c=f.controller,w=f.w;answers(f);let calls=0;w.GrowingHandwritingAI.request=async()=>{calls++;return photoGrade(c.snapshot().selected);};
 const proto=Object.getPrototypeOf(w.localStorage),set=proto.setItem;let fail=true;proto.setItem=function(k,v){if(fail&&k==='growing-math-lessons-v1'&&JSON.parse(v).topics[c.snapshot().selected]?.practiceRound)throw Error('存储已满');return set.call(this,k,v);};
 await c.actions.submitPractice();assert.equal(c.snapshot().practice.result.saved,false);assert.equal(c.snapshot().calendar.totals.practice,0);fail=false;await c.actions.submitPractice();assert.equal(calls,2);assert.equal(c.snapshot().practice.result.saved,true);assert.equal(c.snapshot().calendar.totals.practice,1);proto.setItem=set;c.destroy();w.close();
});

test('a corrupt topic in another chapter blocks whole-archive writes while lessons remain readable',async()=>{
 for(const subject of ['math','physics']){
  const dataset=require(folder+(subject==='physics'?'physics-data.js':'math-data.js')),badId=dataset.chapters[1].nodes[0].id,key='growing-'+subject+'-lessons-v1';
  for(const damaged of [{draft:'保留的旧草稿',self:[],attempts:'damaged'},'damaged',false]){
   const f=await fixture({subject,data:{[key]:{version:1,topics:{[badId]:damaged}}}}),c=f.controller,before=f.w.localStorage.getItem(key);
   try{assert.equal(c.snapshot().kind,'course');assert.ok(c.snapshot().node.review);assert.match(c.snapshot().storageError,/读取|原存档/);c.actions.markRead();c.actions.draft('新草稿不能覆盖损坏存档');c.beforeLeave();assert.equal(f.w.localStorage.getItem(key),before);assert.match(c.snapshot().storageError,/读取|原存档/);}
   finally{c.destroy();f.w.close();}
  }
 }
});

test('managed connection services reject local configuration and enforce the active account guard',async()=>{
 let active=true;const f=await fixture({active:()=>{if(!active)throw Error('account changed');}}),c=f.controller,w=f.w;
 w.eval(await readFile(new URL(folder+'course-ai.js',import.meta.url),'utf8'));
 try{assert.throws(()=>c.actions.saveSettings('deepseek',{model:'deepseek-flash'}),/管理员/);assert.equal(w.localStorage.getItem('growing-course-ai-v1'),null);c.actions.clearSettings('deepseek');active=false;assert.throws(()=>c.actions.clearSettings('deepseek'),/学习会话已退出或变更/);assert.equal(w.localStorage.getItem('growing-course-ai-v1'),null);}finally{c.destroy();w.close();}
});

test('reviewed photo candidates replace written slots without increasing ten or borrowing old answers',async t=>{
 let posts=0;
 const source={id:'12345678-1234-1234-1234-123456789abc',revision:2,figureVersion:3,practice:{nodeId:'tri-angles',level:'hard'},questionType:'written',text:'Photo triangle question',paperTitle:'Photo paper',number:'12',drawing:null,latestGrade:{id:'old-original'}};
 const f=await fixture({photoApi:async(path,options)=>{
  if(path.includes('practice-candidates'))return {studentId:'student',unitId:'math-8a-01',totalPerNode:10,counts:{'tri-angles':3},questions:[source]};
  posts++;const body=JSON.parse(options.body);assert.equal(body.revision,2);assert.ok(body.answerPages.length);assert.equal(body.studentId,'student');
  return {grade:{id:'grade-1',revision:2,at:'2026-11-21T01:00:00Z',result:{verdict:'incorrect',score:0,feedback:'Check the angle sum.'}}};
 }});
 t.after(()=>{f.controller.destroy();f.w.close();});
 await new Promise(r=>setTimeout(r,0));const c=f.controller,w=f.w;c.actions.choose('tri-angles');let state=c.snapshot();
 assert.equal(state.photoLoading,false);assert.equal(state.questions.length,10);assert.equal(state.questions.filter(q=>q.type==='choice').length,8);
 assert.equal(state.questions[8].prompt,source.text);assert.equal(state.questions[8].sourceKey,source.id+':2:3');assert.equal(state.questions[9].sourcePhoto,undefined);
 const C=w.GrowingHandwriting,A=w.GrowingApplicationPractice,q=state.questions[8],key=C.PREFIX+'12345678-1234-1234-1234-123456789aaa';
 const old=C.create('math','math-8a-01',A.prompt(q));old.photos=['data:image/jpeg;base64,/9j/AAAA'];w.localStorage.setItem(key,JSON.stringify(old));
 assert.equal(c.snapshot().practice.completed,0,'same prompt from another revision or original cannot supply an answer');
 old.practiceSource=q.sourceKey;w.localStorage.setItem(key,JSON.stringify(old));w.Image=class{decode(){return Promise.resolve();}};w.GrowingHandwritingAI.pageImage=async()=> 'data:image/png;base64,iVBORw0KGgoAAAA';
 await c.actions.submitPractice();state=c.snapshot();assert.equal(posts,1);assert.equal(state.practice.result.score,0);assert.equal(state.practice.result.total,10);assert.equal(state.practice.result.items[8].sourceKey,q.sourceKey);
 const saved=JSON.parse(w.localStorage.getItem(key));assert.equal(saved.photoPracticeGrade.id,'grade-1');assert.equal(saved.grades.length,0,'source photo assessment stays separate from local handwriting grades');
 assert.equal(state.questions[8].history[0].feedback,'Check the angle sum.');c.destroy();w.close();
});

test('all 68 topics retain exam and mistake coverage when photo candidates fill every slot',async()=>{
 const D=require(folder+'math-data.js'),A=require(folder+'application-practice.js'),F=require(folder+'math-study-focus.js');
 for(const chapter of D.chapters){
  const sources=chapter.nodes.flatMap(n=>A.questions(n,'math').map((q,i)=>({id:n.id+'-photo-'+i,revision:1,figureVersion:1,questionType:q.type==='choice'?'choice':'written',practice:{nodeId:n.id,level:q.level},text:'Reviewed photo '+q.id})));
  const f=await fixture({liveSources:true,chapterId:chapter.id,photoApi:async()=>({studentId:'student',unitId:chapter.id,totalPerNode:10,counts:{},questions:sources})});
  try{await new Promise(r=>setTimeout(r,0));
   for(const n of chapter.nodes){f.controller.actions.choose(n.id);const qs=f.controller.snapshot().questions,original=A.questions(n,'math');
    assert.equal(qs.length,original.length);assert.deepEqual(Array.from(qs,q=>q.id),original.map(q=>q.id));
    for(const segment of F[n.id].segments)assert.ok(f.w.GrowingDuckContext.segments.includes(segment),n.id+' lecture focus');
    f.controller.actions.tab('practice');assert.equal(f.w.GrowingDuckContext.segments.length,0);f.controller.actions.tab('learn');
    if(f.controller.sourcePractice){assert.ok(qs.every(q=>!q.sourcePhoto&&!q.sourceKey));assert.deepEqual(Array.from(qs,q=>q.prompt),original.map(q=>q.prompt));continue;}
    assert.equal(qs.length,10);
    for(const kind of ['exam','mistake'])assert.ok(qs.some(q=>!q.sourcePhoto&&F[n.id][kind].some(i=>q.id===n.id+'-application-'+i)),n.id+' '+kind);
    for(const q of qs){if(F[n.id].required.includes(q.id)){assert.equal(q.sourceKey,undefined);assert.equal(q.prompt,original.find(o=>o.id===q.id).prompt);}else assert.ok(q.sourceKey,q.id);}
   }
  }finally{f.controller.destroy();f.w.close();}
 }
});

test('source fill submission updates parent and child snapshots and survives reload with the first choice unanswered',async()=>{
 const f=await fixture({chapterId:'math-8a-04'}),c=f.controller;let restored;
 try{
  c.actions.choose('coordinates');const sp=c.sourcePractice,qs=sp.snapshot().questions;
  assert.equal(qs[0].type,'choice');assert.equal(qs[1].type,'fill');
  let displayed=sp.snapshot();const unsubscribe=sp.subscribe(s=>{displayed=s;});
  sp.actions.answer(qs[1].id,'2');await assert.doesNotReject(sp.actions.submit());
  assert.doesNotThrow(()=>c.snapshot());assert.equal(displayed.busy,false);
  assert.equal(displayed.questions[0].result.unanswered,true);
  assert.equal(displayed.questions[1].result.passed,true);assert.equal(displayed.questions[1].text,'2');
  assert.match(displayed.message,/评分已保存/);unsubscribe();
  const data=Object.fromEntries(Object.keys(f.w.localStorage).map(key=>[key,JSON.parse(f.w.localStorage.getItem(key))]));
  restored=await fixture({chapterId:'math-8a-04',data});restored.controller.actions.choose('coordinates');
  assert.doesNotThrow(()=>restored.controller.snapshot());
  const saved=restored.controller.sourcePractice.snapshot();assert.equal(saved.busy,false);
  assert.equal(saved.questions[0].result.unanswered,true);assert.equal(saved.questions[1].result.passed,true);assert.equal(saved.questions[1].text,'2');
 }finally{c.destroy();f.w.close();restored?.controller.destroy();restored?.w.close();}
});

test('photo choices use independent grading, retain exactly ten and never reuse a static answer',async t=>{
 const source={id:'12345678-1234-1234-1234-123456789abc',revision:1,figureVersion:1,questionType:'choice',practice:{nodeId:'tri-angles',level:'basic'},text:'Choose: A. 30 B. 40 C. 50 D. 60',latestGrade:null};
 let posts=0;
 const f=await fixture({photoApi:async(path,options)=>{
  if(path.includes('practice-candidates'))return {studentId:'student',unitId:'math-8a-01',totalPerNode:10,counts:{'tri-angles':1},questions:[source]};
  posts++;const body=JSON.parse(options.body);assert.equal(body.choice,2);assert.equal(body.answerPages,undefined);
  return {grade:{id:'choice-grade',revision:1,at:'2026-11-21T01:00:00Z',result:{verdict:'correct',score:100,feedback:'Correct option.'}}};
 }});t.after(()=>{f.controller.destroy();f.w.close();});
 await new Promise(r=>setTimeout(r,0));const c=f.controller;c.actions.choose('tri-angles');const q=c.snapshot().questions[0];
 assert.equal(q.sourceKey,source.id+':1:1');assert.equal(c.snapshot().questions.length,10);assert.equal(c.snapshot().questions.filter(q=>q.type==='solution').length,2);
 c.actions.practiceChoice(q.id,2);await c.actions.submitPractice();assert.equal(posts,1);assert.equal(c.snapshot().practice.result.score,1);assert.equal(c.snapshot().practice.result.items[0].gradeId,'choice-grade');
 await c.actions.submitPractice();assert.equal(posts,1,'a saved round must not grade twice');
});
