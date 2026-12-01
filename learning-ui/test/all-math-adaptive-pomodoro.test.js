import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),folder='../../app/src/main/assets/web/app-design/',KEY='growing-math-lessons-v1',plain=v=>JSON.parse(JSON.stringify(v));
async function fixture(unit='math-8a-01',data=new Map(),clock={at:1800000000000},setup=()=>{}){
 const dom=new JSDOM('<main></main>',{url:'https://learn.test/',runScripts:'outside-only'}),w=dom.window;let alive=true,fail=false;
 for(const [name,file] of Object.entries({GrowingMath:'math-data.js',GrowingPhysics:'physics-data.js',GrowingPracticeProgress:'practice-progress.js',GrowingApplicationPractice:'application-practice.js',GrowingHandwriting:'handwriting-core.js',GrowingCourseTools:'course-tools.js',GrowingMathFeedback:'math-feedback.js',GrowingMathSourceBank:'math-source-bank.js',GrowingTrialSourceBank:'trial-source-bank.js',GrowingMathSourceSession:'math-source-session.js',GrowingMathSourceFigures:'math-source-figures.js',GrowingMathSourceAnswer:'math-source-answer.js'}))w[name]=require(folder+file);
 w.GrowingMathFigure=w.GrowingPhysicsFigure=()=>'<svg></svg>';w.UnitRewards={register(){},update(){}};
 const storage={get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,setItem(k,v){if(fail)throw Error('quota');data.set(k,v)},removeItem:k=>data.delete(k)};
 for(const file of ['math-pomodoro.js','math-pomodoro-session.js','course-pomodoro-plan.js','math-source-practice.js','student-math-course.js'])w.eval(await readFile(new URL(folder+file,import.meta.url),'utf8'));
 setup(w);
 const c=w.GrowingStudentMathCourse.create({subject:unit.startsWith('physics')?'physics':'math',params:new URLSearchParams({chapter:unit}),storage,active:()=>alive,now:()=>clock.at});
 return {w,c,data,clock,fail:v=>fail=v,expire(){alive=false},advance(ms){clock.at+=ms},close(){c.destroy();w.close()}};
}
async function passRecall(f){
 const answer='这是完整解释，说明概念、条件、计算方法，并用具体例子验证边界。';
 f.w.GrowingCourseAI={request:async()=>JSON.stringify({criteria:[['core',4],['condition',2],['example',2],['boundary',2]].map(([id,score])=>({id,score,evidence:answer,feedback:'正确'})),good:[],gaps:[],criticalErrors:[],followup:'为什么？',comment:'解释完整'})};
 const t=f.c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='recall');f.c.actions.pomodoroGoTask(t.id);f.c.actions.draft(answer);await f.c.actions.grade();
 assert.equal(f.c.snapshot().pomodoro.selectedPlan.tasks.find(x=>x.id===t.id).passed,true);
}

test('all math chapters use grouped adaptive goals without converting ordinary storage',async()=>{
 const chapters=require(folder+'math-data.js').chapters;assert.ok(chapters.length>10);
 for(const chapter of chapters){
  const f=await fixture(chapter.id);try{
   const c=f.c,m=c.snapshot(),plan=m.pomodoro.selectedPlan;assert.equal(m.pomodoro.adaptive,true,chapter.id);assert.ok(plan,chapter.id);
   assert.ok(plan.tasks.every(t=>['recall','practice'].includes(t.kind)&&!('minutes' in t)),chapter.id);
   c.actions.pomodoroConfigure({count:2});c.actions.pomodoroStart();const started=c.snapshot();
   const targetNode=plan.tasks[0].nodeId,available=f.w.GrowingApplicationPractice.questions(chapter.nodes.find(n=>n.id===targetNode),'math').length;
   assert.equal(started.pomodoro.rounds[0].goalPlan.tasks.flatMap(t=>t.questionIds).length,Math.min(10,available),'new rounds use ten available questions even if an old caller requests two');
   assert.equal(started.pomodoro.rounds[0].goalPlan.adaptive,true,chapter.id);assert.equal(started.pomodoro.error,'');
   if(!m.sourceEnabled)assert.equal(JSON.parse(f.data.get(KEY)).sourcePractice,undefined,'ordinary course must not migrate to a source bank');
  }finally{f.close();}
 }
});

test('ordinary math keeps answers, freezes round tasks across reload, and resumes only unfinished questions',async()=>{
 const f=await fixture();try{
  const c=f.c;c.actions.pomodoroConfigure({count:2});c.actions.pomodoroStart();await passRecall(f);
  const t=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='practice');c.actions.pomodoroGoTask(t.id);
  const q=c.snapshot().questions.find(q=>q.id===t.questionIds[0]);c.actions.practiceChoice(q.id,q.answer);await c.actions.submitPractice();
  assert.equal(c.snapshot().pomodoro.selectedPlan.tasks.find(x=>x.id===t.id).done,false);
  const before=plain(c.snapshot().pomodoro.rounds[0].goalPlan),re=await fixture('math-8a-01',f.data,f.clock);
  try{assert.deepEqual(plain(re.c.snapshot().pomodoro.rounds[0].goalPlan),before);assert.equal(re.c.snapshot().practice.choices[q.id],q.answer);}finally{re.close();}
  f.advance(1500000);c.actions.pomodoroSkipBreak();let next=c.snapshot().pomodoro.selectedPlan;
  assert.ok(next.tasks.every(t=>t.kind!=='recall'));assert.ok(!next.tasks.flatMap(t=>t.questionIds).includes(q.id));assert.ok(next.tasks.flatMap(t=>t.questionIds).includes(t.questionIds[1]));
  c.actions.pomodoroStart();const task=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='practice');c.actions.pomodoroGoTask(task.id);
  const q2=c.snapshot().questions.find(q=>q.id===task.questionIds[0]);c.actions.practiceChoice(q2.id,q2.answer);await c.actions.submitPractice();
  assert.equal(c.snapshot().pomodoro.rounds[1].items.some(i=>i.questionId===q.id),false);assert.ok(c.snapshot().pomodoro.rounds[1].items.some(i=>i.questionId===q2.id));
  assert.equal(c.snapshot().record.practiceRound.items.length,10);
 }finally{f.close();}
});

test('ordinary wrong and assisted answers schedule independent redoing without counting reading as mastery',async()=>{
 for(const assisted of [false,true]){const f=await fixture();try{
  const c=f.c;c.actions.pomodoroConfigure({count:2});c.actions.pomodoroStart();await passRecall(f);const task=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='practice');c.actions.pomodoroGoTask(task.id);
  const q=c.snapshot().questions.find(q=>q.id===task.questionIds[0]);if(assisted)assert.equal(c.actions.practiceHelp(q.id),true);c.actions.practiceChoice(q.id,assisted?q.answer:(q.answer+1)%4);await c.actions.submitPractice();
  assert.equal(c.snapshot().pomodoro.rounds[0].items.find(i=>i.questionId===q.id).assisted,assisted);c.actions.pomodoroFinish();
  const review=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='review');assert.ok(review.questionIds.includes(q.id));c.actions.pomodoroStart();c.actions.pomodoroGoTask(review.id);
  assert.equal(c.snapshot().practice.choices[q.id],undefined);c.actions.practiceChoice(q.id,q.answer);await c.actions.submitPractice();
  const done=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.id===review.id);assert.equal(done.done,true);assert.equal(done.passed,true);assert.equal(c.snapshot().pomodoro.rounds[1].items.find(i=>i.questionId===q.id).assisted,false);
 }finally{f.close();}}
});

test('other source and variable-count math units retain their actual question vectors',async()=>{
 for(const unit of ['math-8b-11','math-8a-05']){const f=await fixture(unit);try{
  const c=f.c,s=c.sourcePractice;assert.ok(s,unit);const bank=f.w.GrowingTrialSourceBank.bank(unit)||f.w.GrowingMathSourceBank.bank(unit),topic=bank.questions.find(q=>q.application&&q.type==='choice').topic;c.actions.pomodoroConfigure({nodeId:topic,count:2});c.actions.pomodoroStart();
  const task=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='practice');assert.ok(task);c.actions.pomodoroGoTask(task.id);
  const qs=s.snapshot().questions,q=qs.find(q=>task.questionIds.includes(q.id)&&q.type==='choice');assert.ok(q,unit);s.actions.answer(q.id,q.answer);await s.actions.submit();
  assert.equal(c.snapshot().record.practiceRound.items.length,qs.length);assert.ok(c.snapshot().pomodoro.rounds[0].items.some(i=>i.questionId===q.id));
  const before=plain(c.snapshot().record.practiceRound);c.actions.pomodoroFinish();assert.ok(!c.snapshot().pomodoro.selectedPlan.tasks.flatMap(t=>t.questionIds).includes(q.id));assert.deepEqual(plain(c.snapshot().record.practiceRound),before);
 }finally{f.close();}}
});

test('ordinary old p2 timers remain intact and timed-out rounds expose the adaptive transition',async()=>{
 const seed=await fixture(),chapter=seed.c.snapshot().chapter,plan=seed.w.GrowingCoursePomodoroPlan.build(chapter,'math',n=>seed.w.GrowingApplicationPractice.questions(n,'math'))[0],at=seed.clock.at,data=seed.data;
 const old=seed.w.GrowingMathPomodoro.start(undefined,chapter.id,at,{nodeId:chapter.nodes[0].id,nodeTitle:plan.title,planId:plan.id});seed.close();
 data.set(KEY,JSON.stringify({version:1,topics:{[chapter.nodes[0].id]:{draft:'原草稿',seen:true,self:[],attempts:[],bestQuiz:3,practice10:{version:1,total:10,best:10}}},pomodoro:{[chapter.id]:old}}));
 const f=await fixture(chapter.id,data);try{
  assert.equal(f.c.snapshot().pomodoro.selectedPlan.id,plan.id);assert.equal(f.c.snapshot().record.draft,'原草稿');f.advance(1500000);
  assert.equal(f.c.snapshot().pomodoro.legacyReady,true);assert.equal(f.c.snapshot().pomodoro.selectedPlan.adaptive,true);f.c.actions.pomodoroSkipBreak();f.c.actions.pomodoroStart();
  const saved=JSON.parse(data.get(KEY));assert.equal(saved.topics[chapter.nodes[0].id].practice10.best,10);assert.equal(saved.pomodoro[chapter.id].rounds.length,2);assert.equal(saved.pomodoro[chapter.id].rounds[0].planId,plan.id);
 }finally{f.close();}
});

test('physics shares outcome-based plans while retaining its own course storage',async()=>{const f=await fixture('physics-8a-01');try{const m=f.c.snapshot();assert.equal(m.pomodoro.adaptive,true);assert.ok(m.pomodoro.selectedPlan.tasks.every(t=>['recall','practice'].includes(t.kind)&&!('minutes' in t)));f.c.actions.pomodoroStart();assert.ok(f.data.has('growing-physics-lessons-v1'));assert.equal(f.data.has(KEY),false);}finally{f.close();}});


test('ordinary math waits for photo candidates and keeps their source frozen across refresh',async()=>{
 let release;const pending=new Promise(resolve=>release=resolve);
 const candidate={id:'photo-locked',revision:1,figureVersion:1,text:'original photo question',questionType:'choice',practice:{nodeId:'',level:'basic'}};
 const setup=w=>{const chapter=w.GrowingMath.chapters.find(x=>x.id==='math-8a-01'),q=w.GrowingApplicationPractice.questions(chapter.nodes[0],'math')[0];candidate.practice={nodeId:q.topic,level:q.level};w.GrowingQuestionAttempts={context:async()=>({studentId:'test',api:()=>pending})};};
 const f=await fixture('math-8a-01',new Map(),{at:1800000000000},setup);try{
  f.c.actions.pomodoroStart();assert.equal(f.c.snapshot().pomodoro.rounds.length,0);assert.match(f.c.snapshot().message,/读取/);
  release({studentId:'test',unitId:'math-8a-01',totalPerNode:10,questions:[candidate],counts:{}});await new Promise(resolve=>setTimeout(resolve,0));
  const photo=f.c.snapshot().questions.find(q=>q.sourceKey);assert.ok(photo);f.c.actions.pomodoroStart();assert.equal(f.c.snapshot().pomodoro.rounds.length,1);
  let reloadRelease;const reloadPending=new Promise(resolve=>reloadRelease=resolve);
  const re=await fixture('math-8a-01',f.data,f.clock,w=>{w.GrowingQuestionAttempts={context:async()=>({studentId:'test',api:()=>reloadPending})};});try{
   assert.equal(re.c.snapshot().questions.find(q=>q.id===photo.id).sourceKey,photo.sourceKey);
   reloadRelease({studentId:'test',unitId:'math-8a-01',totalPerNode:10,questions:[{...candidate,revision:2,text:'updated photo question'}],counts:{}});await new Promise(resolve=>setTimeout(resolve,0));
   const frozen=re.c.snapshot().questions.find(q=>q.id===photo.id);assert.equal(frozen.sourceKey,photo.sourceKey);assert.equal(frozen.prompt,'original photo question');
   re.c.actions.pomodoroFinish();assert.notEqual(re.c.snapshot().questions.find(q=>q.id===photo.id).sourceKey,photo.sourceKey);
  }finally{re.close();}
 }finally{f.close();}
});
