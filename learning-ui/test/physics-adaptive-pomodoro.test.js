import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';

const require=createRequire(import.meta.url),folder='../../app/src/main/assets/web/app-design/';
const KEY='growing-physics-lessons-v1',plain=v=>JSON.parse(JSON.stringify(v));
async function fixture(unit='physics-8a-02',data=new Map(),clock={at:1800000000000},params={}){
 const dom=new JSDOM('<main></main>',{url:'https://learn.test/',runScripts:'outside-only'}),w=dom.window;let fail=false;
 for(const [name,file] of Object.entries({GrowingMath:'math-data.js',GrowingPhysics:'physics-data.js',GrowingPracticeProgress:'practice-progress.js',GrowingApplicationPractice:'application-practice.js',GrowingHandwriting:'handwriting-core.js',GrowingCourseTools:'course-tools.js',GrowingMathFeedback:'math-feedback.js'}))w[name]=require(folder+file);
 w.GrowingMathFigure=w.GrowingPhysicsFigure=()=>'<svg></svg>';w.UnitRewards={register(){},update(){}};
 for(const [name,file] of Object.entries({GrowingMathSourceBank:'math-source-bank.js',GrowingTrialSourceBank:'trial-source-bank.js',GrowingMathSourceSession:'math-source-session.js',GrowingMathSourceFigures:'math-source-figures.js',GrowingMathSourceAnswer:'math-source-answer.js'}))w[name]=require(folder+file);
 const storage={get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,setItem(k,v){if(fail)throw Error('quota');data.set(k,v)},removeItem:k=>data.delete(k)};
 for(const file of ['math-pomodoro.js','math-pomodoro-session.js','course-pomodoro-plan.js','math-source-practice.js','student-math-course.js'])w.eval(await readFile(new URL(folder+file,import.meta.url),'utf8'));
 const c=w.GrowingStudentMathCourse.create({subject:'physics',params:new URLSearchParams({chapter:unit,...params}),storage,active:()=>true,now:()=>clock.at});
 return {w,c,data,clock,fail:v=>fail=v,advance(ms){clock.at+=ms},close(){c.destroy();w.close()}};
}
async function recall(f,score=9,criticalErrors=[]){
 f.w.GrowingCourseAI={request:async()=>JSON.stringify({score,criticalErrors,feedback:'已核对物理概念、条件及例子',gaps:[]})};
 const task=f.c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='recall');
 if(task)f.c.actions.pomodoroGoTask(task.id);
 f.c.actions.draft('声音由物体振动产生，声源振动停止后，已经发出的声波仍能在介质中传播。');
 await f.c.actions.grade();
}

test('all five physics chapters recommend one 25-minute outcome plan using up to ten actual questions',async()=>{
 const chapters=require(folder+'physics-data.js').chapters;assert.equal(chapters.length,5);
 for(const chapter of chapters){const f=await fixture(chapter.id);try{
  const {c}=f,m=c.snapshot(),plan=m.pomodoro.selectedPlan;
  assert.equal(m.pomodoro.adaptive,true);assert.equal(plan.minutes,25);assert.equal(m.pomodoro.plans.length,1);
  assert.deepEqual(plain(plan.tasks.map(t=>t.kind)),['recall','practice']);assert.ok(plan.tasks.every(t=>!('minutes' in t)));
  const ids=plan.tasks.flatMap(t=>t.questionIds);assert.equal(ids.length,10);assert.equal(new Set(ids).size,10);
  c.actions.pomodoroConfigure({nodeId:chapter.nodes.at(-1).id,count:2});c.actions.pomodoroStart();
  const started=c.snapshot().pomodoro.rounds[0],available=f.w.GrowingApplicationPractice.questions(chapter.nodes.at(-1),'physics').length;assert.ok(started.goalPlan.tasks.every(t=>t.nodeId===chapter.nodes.at(-1).id));assert.equal(started.goalPlan.tasks.flatMap(t=>t.questionIds).length,Math.min(10,available));
  if(!m.sourceEnabled)assert.equal(JSON.parse(f.data.get(KEY)).sourcePractice,undefined);assert.equal(f.data.has('growing-math-lessons-v1'),false);
 }finally{f.close();}}
});

test('physics resumes unfinished work, freezes its snapshot and does not credit old answers again',async()=>{
 const untouched=JSON.stringify({version:1,topics:{sentinel:{draft:'数学原草稿',attempts:[]}}}),data=new Map([['growing-math-lessons-v1',untouched]]),f=await fixture('physics-8a-02',data);
 try{
  const c=f.c;c.actions.pomodoroStart();await recall(f);
  const task=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='practice');c.actions.pomodoroGoTask(task.id);
  const q=c.snapshot().questions.find(q=>q.id===task.questionIds[0]);c.actions.practiceChoice(q.id,q.answer);await c.actions.submitPractice();
  const plan=plain(c.snapshot().pomodoro.rounds[0].goalPlan),re=await fixture('physics-8a-02',data,f.clock);
  try{assert.deepEqual(plain(re.c.snapshot().pomodoro.rounds[0].goalPlan),plan);assert.equal(re.c.snapshot().practice.choices[q.id],q.answer);}finally{re.close();}
  f.advance(1500000);assert.notEqual(c.snapshot().pomodoro.selectedPlan.status,'completed');c.actions.pomodoroSkipBreak();
  const next=c.snapshot().pomodoro.selectedPlan;assert.ok(next.tasks.every(t=>t.kind!=='recall'));assert.equal(next.tasks.flatMap(t=>t.questionIds).length,9);assert.ok(!next.tasks.flatMap(t=>t.questionIds).includes(q.id));
  c.actions.pomodoroStart();const nextTask=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='practice');c.actions.pomodoroGoTask(nextTask.id);
  const q2=c.snapshot().questions.find(q=>q.id===nextTask.questionIds[0]);c.actions.practiceChoice(q2.id,q2.answer);await c.actions.submitPractice();
  assert.ok(!c.snapshot().pomodoro.rounds[1].items.some(i=>i.questionId===q.id));assert.ok(c.snapshot().pomodoro.rounds[1].items.some(i=>i.questionId===q2.id));
  assert.equal(c.snapshot().record.practiceRound.items.length,10);assert.equal(data.get('growing-math-lessons-v1'),untouched);
 }finally{f.close();}
});

test('physics wrong or assisted answers require fresh independent redoing',async()=>{
 for(const assisted of [false,true]){const f=await fixture();try{
  const c=f.c;c.actions.pomodoroStart();await recall(f);const task=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='practice');c.actions.pomodoroGoTask(task.id);
  const q=c.snapshot().questions.find(q=>q.id===task.questionIds[0]);if(assisted)assert.equal(c.actions.practiceHelp(q.id),true);
  c.actions.practiceChoice(q.id,assisted?q.answer:(q.answer+1)%q.options.length);await c.actions.submitPractice();
  assert.equal(c.snapshot().pomodoro.rounds[0].items.find(i=>i.questionId===q.id).assisted,assisted);
  c.actions.pomodoroFinish();const review=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='review');assert.ok(review.questionIds.includes(q.id));
  c.actions.pomodoroStart();c.actions.pomodoroGoTask(review.id);assert.equal(c.snapshot().practice.choices[q.id],undefined);
  await c.actions.submitPractice();assert.equal(c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.id===review.id).done,false);
  c.actions.practiceChoice(q.id,q.answer);await c.actions.submitPractice();const outcome=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.id===review.id);
  assert.equal(outcome.passed,true);assert.equal(c.snapshot().pomodoro.rounds[1].items.find(i=>i.questionId===q.id).assisted,false);
 }finally{f.close();}}
});

test('latest physics recall error overrides an old good grade without deleting it',async()=>{
 const data=new Map([[KEY,JSON.stringify({version:1,topics:{'phy-spectrum':{draft:'保留草稿',seen:true,self:[],attempts:[{score:9,criticalErrors:[],feedback:'原先通过'},{score:8,criticalErrors:['误把白光当作单色光'],feedback:'有核心错误'}],practice10:{version:1,total:10,best:10}}}})]]),f=await fixture('physics-8a-02',data);
 try{assert.equal(f.c.snapshot().pomodoro.selectedPlan.tasks[0].kind,'recall');f.c.actions.pomodoroStart();const row=JSON.parse(data.get(KEY)).topics['phy-spectrum'];assert.equal(row.attempts.length,2);assert.equal(row.practice10.best,10);assert.equal(row.draft,'保留草稿');}finally{f.close();}
});

test('physics keeps a running legacy timer then offers new goals at timeout even with its old URL',async()=>{
 const seed=await fixture(),chapter=seed.c.snapshot().chapter,plan=seed.w.GrowingCoursePomodoroPlan.build(chapter,'physics',n=>seed.w.GrowingApplicationPractice.questions(n,'physics'))[0],clock=seed.clock;
 const state=seed.w.GrowingMathPomodoro.start(undefined,chapter.id,clock.at,{nodeId:chapter.nodes[0].id,nodeTitle:plan.title,planId:plan.id});seed.close();
 const data=new Map([[KEY,JSON.stringify({version:1,topics:{'phy-spectrum':{draft:'旧轮草稿',seen:true,self:[],attempts:[],practice10:{version:1,total:10,best:8}}},pomodoro:{[chapter.id]:state}})]]),f=await fixture(chapter.id,data,clock,{plan:plan.id});
 try{
  assert.equal(f.c.snapshot().pomodoro.selectedPlan.id,plan.id);f.advance(1500000);
  assert.equal(f.c.snapshot().pomodoro.legacyReady,true);assert.equal(f.c.snapshot().pomodoro.selectedPlan.adaptive,true);
  f.fail(true);f.c.actions.pomodoroSkipBreak();assert.equal(JSON.parse(data.get(KEY)).pomodoro[chapter.id].rounds.length,1);
  f.fail(false);f.c.actions.pomodoroRetry();f.c.actions.pomodoroStart();
  const saved=JSON.parse(data.get(KEY));assert.equal(saved.pomodoro[chapter.id].rounds.length,2);assert.equal(saved.pomodoro[chapter.id].rounds[0].planId,plan.id);assert.equal(saved.topics['phy-spectrum'].draft,'旧轮草稿');assert.equal(saved.topics['phy-spectrum'].practice10.best,8);
 }finally{f.close();}
});

test('late physics recall grading belongs to its original round, not the next one',async()=>{
 const f=await fixture();let resolve;
 try{
  const c=f.c;f.w.GrowingCourseAI={request:()=>new Promise(r=>resolve=r)};c.actions.pomodoroStart();c.actions.draft('声音由物体振动产生，真空不能传声，空气可以传声。');const grading=c.actions.grade();
  f.advance(1500000);c.actions.pomodoroSkipBreak();c.actions.pomodoroStart();resolve(JSON.stringify({score:9,criticalErrors:[],feedback:'概念准确',gaps:[]}));await grading;
  const rounds=c.snapshot().pomodoro.rounds;assert.equal(rounds[0].items.filter(i=>i.kind==='recall').length,1);assert.equal(rounds[1].items.length,0);
 }finally{f.close();}
});

test('physics source-bank plans freeze ten IDs but retain the full variable-count scoring vector',async()=>{
 const f=await fixture('physics-8a-01');try{
  const {c}=f,s=c.sourcePractice;assert.ok(s);c.actions.pomodoroStart();await recall(f);
  const task=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='practice');c.actions.pomodoroGoTask(task.id);
  const qs=s.snapshot().questions,q=qs.find(q=>q.type==='choice'&&task.questionIds.includes(q.id));assert.ok(q);assert.equal(task.questionIds.length,10);assert.ok(qs.length>10);
  s.actions.answer(q.id,q.answer);await s.actions.submit();const result=plain(c.snapshot().record.practiceRound);
  assert.equal(result.items.length,qs.length);assert.ok(c.snapshot().pomodoro.rounds[0].items.some(i=>i.questionId===q.id));
  c.actions.pomodoroFinish();assert.ok(!c.snapshot().pomodoro.selectedPlan.tasks.flatMap(t=>t.questionIds).includes(q.id));assert.deepEqual(plain(c.snapshot().record.practiceRound),result);
 }finally{f.close();}
});
