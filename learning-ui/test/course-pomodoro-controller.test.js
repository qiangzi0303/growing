import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),folder='../../app/src/main/assets/web/app-design/';
async function fixture(subject='math',data=new Map(),chapterId){
 const dom=new JSDOM('<main></main>',{url:'https://learn.test/',runScripts:'outside-only'}),w=dom.window;let at=1800000000000,alive=true,fail=false;
 for(const [name,file] of Object.entries({GrowingMath:'math-data.js',GrowingPhysics:'physics-data.js',GrowingPracticeProgress:'practice-progress.js',GrowingApplicationPractice:'application-practice.js',GrowingHandwriting:'handwriting-core.js',GrowingCourseTools:'course-tools.js',GrowingMathFeedback:'math-feedback.js'}))w[name]=require(folder+file);
 w.GrowingMathFigure=w.GrowingPhysicsFigure=()=>'<svg></svg>';w.UnitRewards={register(){},update(){}};
 const storage={get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,setItem(k,v){if(fail)throw Error('quota');data.set(k,v)}};
 for(const [name,file] of Object.entries({GrowingMathSourceBank:'math-source-bank.js',GrowingTrialSourceBank:'trial-source-bank.js',GrowingMathSourceSession:'math-source-session.js',GrowingMathSourceFigures:'math-source-figures.js',GrowingMathSourceAnswer:'math-source-answer.js'}))w[name]=require(folder+file);
 for(const file of ['math-pomodoro.js','math-pomodoro-session.js','course-pomodoro-plan.js','math-source-practice.js','student-math-course.js'])w.eval(await readFile(new URL(folder+file,import.meta.url),'utf8'));
 const c=w.GrowingStudentMathCourse.create({subject,params:new URLSearchParams({chapter:chapterId||(subject==='physics'?'physics-8a-02':'math-8a-01')}),storage,active:()=>alive,now:()=>at});
 return {w,c,data,fail(v){fail=v},advance(ms){at+=ms},expire(){alive=false},close(){c.destroy();w.close()}};
}
test('legacy source budgets remain available and bank practice cannot clear independent review requirements',async()=>{
 const f=await fixture('math',new Map(),'math-8b-11');try{
  const {c}=f,source=c.sourcePractice;let m=c.snapshot();assert.equal(m.sourceEnabled,true);
  const legacyPlans=f.w.GrowingCoursePomodoroPlan.build(m.chapter,'math',n=>f.w.GrowingApplicationPractice.questions(n,'math'));
  assert.ok(legacyPlans.every(p=>p.minutes===25&&p.tasks.reduce((sum,t)=>sum+t.minutes,0)<=25));
  const practice=legacyPlans.flatMap(p=>p.tasks).filter(t=>t.kind==='practice');assert.equal(practice.length,40);
  for(const task of practice)assert.equal(task.minutes,f.w.GrowingMathSourceBank.get(task.questionIds[0]).minutes);
  c.actions.markRead();c.actions.tab('practice');const q=source.snapshot().questions[0];source.actions.answer(q.id,(q.answer+1)%4);await source.actions.submit();assert.equal(c.snapshot().sourceWrongCount,1);
  const originalScore=JSON.stringify(c.snapshot().record.practiceRound);
  for(let i=0;i<2;i++){
   f.advance(1000);c.actions.pomodoroStart();m=c.snapshot();const review=m.pomodoro.selectedPlan.tasks.find(t=>t.kind==='review');if(i===0){assert.ok(review);c.actions.pomodoroGoTask(review.id);assert.equal(source.snapshot().mode,'review');}else source.actions.open('wrong');
   const selected=source.snapshot().questions;
   assert.equal(selected[0].id,q.id,'wrong questions precede unused bank questions');
   assert.equal(selected.length,1,'adaptive review includes the real mistake only');
   source.actions.answer(q.id,q.answer);await source.actions.submit();assert.equal(c.snapshot().sourceWrongCount,1,JSON.stringify({message:source.snapshot().message,row:JSON.parse(f.data.get('growing-math-lessons-v1')).sourcePractice['math-8b-11'].review.questions[q.id],rounds:c.snapshot().pomodoro.rounds.map(r=>({id:r.id,phase:r.phase}))}));c.actions.pomodoroFinish();
  }
  assert.equal(JSON.stringify(c.snapshot().record.practiceRound),originalScore);
 }finally{f.close();}
});

test('math and physics select concrete plans and navigate tasks inside original classroom',async()=>{
 for(const subject of ['math','physics']){const f=await fixture(subject);try{const {c}=f;let m=c.snapshot();assert.equal(m.pomodoro.plans.length,1);assert.ok(m.pomodoro.selectedPlan.goal);assert.equal(m.pomodoro.rounds.length,0);c.actions.pomodoroStart();m=c.snapshot();assert.equal(m.pomodoro.rounds[0].planId,m.pomodoro.selectedPlanId);assert.equal(m.lessonTask.kind,'recall');assert.equal(m.selected,m.lessonTask.nodeId);assert.equal(m.view,'home');
 c.actions.pomodoroReviewDone();m=c.snapshot();assert.equal(m.pomodoro.selectedPlan.tasks[0].done,false);const practice=m.pomodoro.plans.flatMap(p=>p.tasks).find(t=>t.kind==='practice');const p=m.pomodoro.plans.find(p=>p.tasks.some(t=>t.id===practice.id));c.actions.pomodoroSelectPlan(p.id);c.actions.pomodoroGoTask(practice.id);m=c.snapshot();assert.equal(m.selected,practice.nodeId);assert.equal(m.tab,'practice');assert.equal(m.questions.length,10);assert.ok(m.lessonTask.questionIds.length);assert.equal(m.pomodoro.rounds.length,1);
 assert.ok(f.data.has('growing-'+subject+'-lessons-v1'));assert.equal(f.data.has('growing-'+(subject==='math'?'physics':'math')+'-lessons-v1'),false);
 }finally{f.close()}}
});

test('compact regrouping preserves an active legacy goal and reuses its learning evidence without crediting new reviews',async()=>{
 for(const subject of ['math','physics']){
  const seed=await fixture(subject),data=seed.data,chapter=seed.c.snapshot().chapter;
  const plan=seed.w.GrowingCoursePomodoroPlan.build(chapter,subject,n=>seed.w.GrowingApplicationPractice.questions(n,subject),{legacy:true})[0];
  const P=seed.w.GrowingMathPomodoro,at=1800000000000,nodeId=plan.tasks[0].nodeId,qid=plan.tasks.find(t=>t.kind==='practice').questionIds[0];
  let old=P.start(undefined,chapter.id,at,{nodeId,nodeTitle:plan.title,planId:plan.id});
  for(const item of [{id:'read:'+nodeId,kind:'read',nodeId,title:'已阅读',status:'read'},{id:'question:'+qid,kind:'question',nodeId,title:'第 1 题',status:'correct'}])old=P.record(old,chapter.id,at,{...item,detail:'已保存'},old.rounds[0].id);
  data.set('growing-'+subject+'-lessons-v1',JSON.stringify({version:1,topics:{},pomodoro:{[chapter.id]:old}}));seed.close();
  const f=await fixture(subject,data);try{
   let m=f.c.snapshot();assert.equal(m.pomodoro.selectedPlan.id,plan.id);
   assert.equal(JSON.stringify(m.pomodoro.selectedPlan.tasks.map(t=>t.id)),JSON.stringify(plan.tasks.map(t=>t.id)));
   assert.equal(m.pomodoro.rounds[0].items.length,2);
   f.c.actions.pomodoroFinish();m=f.c.snapshot();
   assert.equal(m.pomodoro.selectedPlan.adaptive,true);
   const first=m.pomodoro.selectedPlan;assert.ok(first.tasks.every(t=>t.kind!=='learn'));
   assert.equal(first.tasks.find(t=>t.kind==='practice').done,false);
   const persisted=JSON.parse(data.get('growing-'+subject+'-lessons-v1')).pomodoro[chapter.id];assert.equal(persisted.rounds[0].planId,plan.id);assert.equal(persisted.rounds[0].items.length,2);
   const re=await fixture(subject,data);try{const next=re.c.snapshot().pomodoro.selectedPlan;assert.equal(next.adaptive,true);}finally{re.close();}
  }finally{f.close();}
 }
});
test('time completion keeps unfinished math goals and historic records without repeating passed recall',async()=>{
 const f=await fixture();try{
  const c=f.c;c.actions.pomodoroStart();await passCoordinateRecall(f);const before=c.snapshot().pomodoro.selectedPlan;
  f.advance(1500000);assert.notEqual(c.snapshot().pomodoro.selectedPlan.status,'completed');c.actions.pomodoroSkipBreak();
  const next=c.snapshot().pomodoro.selectedPlan;assert.notEqual(next.id,before.id);assert.ok(next.tasks.every(t=>t.kind!=='recall'));
  c.actions.pomodoroStart();assert.equal(c.snapshot().pomodoro.rounds[1].planId,next.id);assert.ok(c.snapshot().pomodoro.rounds[0].items.length);
  const re=await fixture('math',f.data);try{assert.equal(re.c.snapshot().pomodoro.selectedPlanId,next.id);assert.equal(re.c.snapshot().pomodoro.rounds.length,2);}finally{re.close();}
 }finally{f.close();}
});

test('failed start or expired account cannot mark review complete',async()=>{
 const f=await fixture();try{f.fail(true);f.c.actions.pomodoroStart();f.c.actions.pomodoroReviewDone();assert.equal(f.c.snapshot().pomodoro.selectedPlan.done,0);f.fail(false);f.c.actions.pomodoroRetry();assert.equal(f.c.snapshot().lessonTask.kind,'recall');f.expire();const before=[...f.data];f.c.actions.pomodoroReviewDone();assert.deepEqual([...f.data],before)}finally{f.close()}
});
test('review of an unchanged saved choice requires fresh answering and preserves full ten-question scores',async()=>{
 const f=await fixture();try{const c=f.c,first=c.snapshot().pomodoro.plans[0];c.actions.pomodoroStart();const task=first.tasks.find(t=>t.kind==='practice');assert.ok(task);c.actions.pomodoroGoTask(task.id);const qs=c.snapshot().questions;
 const C=f.w.GrowingHandwriting,A=f.w.GrowingApplicationPractice;
 for(const [i,q] of qs.filter(q=>q.type==='solution').entries()){const doc=C.create('math',c.snapshot().chapter.id,A.prompt(q));doc.pages=[[{tool:'pen',width:3,points:[[20,20,.5],[40,40,.5]]}]];doc.updatedAt=new Date(1799999999000).toISOString();doc.grades=[{revision:doc.revision,at:doc.updatedAt,score:100,parts:[20,30,30,20],feedback:'有效原稿批改',needsReview:false,source:'handwriting',corrections:[],knowledge:[{nodeId:q.topic,score:100,feedback:'正确'}]}];assert.equal(C.validate(doc),true);f.data.set(C.PREFIX+'12345678-1234-1234-1234-123456789ab'+i,JSON.stringify(doc));}
 f.w.GrowingHandwritingAI={request(){assert.fail('unchanged valid solution must not be sent to AI again')}};
 for(const q of qs.filter(q=>q.type==='choice')){c.actions.practiceHelp(q.id);c.actions.practiceChoice(q.id,q.answer);}
 await c.actions.submitPractice();const originalScore=c.snapshot().practice.result.score;c.actions.pomodoroFinish();
 const next=c.snapshot().pomodoro.plans.find(p=>p.id!==first.id&&p.tasks.some(t=>t.kind==='review'&&t.nodeId===task.nodeId&&t.questionIds.length));assert.ok(next);c.actions.pomodoroSelectPlan(next.id);c.actions.pomodoroStart();const review=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='review');c.actions.pomodoroGoTask(review.id);
 assert.equal(c.snapshot().practice.result,null);for(const id of review.questionIds)assert.equal(c.snapshot().practice.choices[id],undefined);
 await c.actions.submitPractice();assert.equal(c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.id===review.id).done,false);
 for(const id of review.questionIds){const q=qs.find(q=>q.id===id);c.actions.practiceChoice(id,q.answer);}
 await c.actions.submitPractice();const m=c.snapshot();assert.equal(m.pomodoro.selectedPlan.tasks.find(t=>t.id===review.id).done,true);assert.equal(m.practice.result.score,originalScore);assert.equal(m.practice.result.items.length,10);
 }finally{f.close()}
});
test('new reviews prioritize wrong answers, freeze their question list and preserve free classroom navigation',async()=>{
 const f=await fixture();try{const c=f.c;c.actions.pomodoroStart();const qs=c.snapshot().questions,q=qs[2];c.actions.practiceChoice(q.id,(q.answer+1)%4);await c.actions.submitPractice();c.actions.pomodoroFinish();
 const plan=c.snapshot().pomodoro.plans.find(p=>p.tasks.some(t=>t.kind==='review'&&t.questionIds.includes(q.id)));assert.ok(plan);c.actions.pomodoroSelectPlan(plan.id);c.actions.pomodoroStart();const before=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='review');assert.ok(before.questionIds.includes(q.id));c.actions.practiceChoice(q.id,q.answer);await c.actions.submitPractice();assert.deepEqual(c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.id===before.id).questionIds,before.questionIds);
 const other=c.snapshot().chapter.nodes.find(n=>n.id!==before.nodeId);c.actions.choose(other.id);assert.equal(c.snapshot().lessonTask,null);const otherQ=c.snapshot().questions[0];c.actions.practiceChoice(otherQ.id,otherQ.answer);await c.actions.submitPractice();assert.equal(c.snapshot().practice.result.saved,true);
 }finally{f.close()}
});
test('starting physics pauses existing math timer and a failed pause refuses a second timer',async()=>{
 const data=new Map(),math=await fixture('math',data),physics=await fixture('physics',data);try{math.c.actions.pomodoroStart();physics.c.actions.pomodoroStart();assert.notEqual(math.c.snapshot().pomodoro.rounds[0].pausedAt,null);physics.c.actions.pomodoroFinish();math.c.actions.pomodoroResume();physics.fail(true);physics.c.actions.pomodoroStart();assert.equal(physics.c.snapshot().pomodoro.rounds.length,1);assert.match(physics.c.snapshot().message,/尚未开始/);assert.equal(math.c.snapshot().pomodoro.rounds[0].pausedAt,null)}finally{math.close();physics.close()}
});
test('previously mastered physics recall is not repeated and old best scores remain untouched',async()=>{
 const data=new Map(),key='growing-physics-lessons-v1';data.set(key,JSON.stringify({version:1,topics:{'phy-spectrum':{draft:'已有有效解释',seen:true,self:[],attempts:[{score:9,criticalErrors:[],feedback:'正确',answer:'白光是由多种色光组成的复色光。',at:'2026-01-01T00:00:00.000Z'}],practice10:{version:1,total:10,best:10}}}}));
 const f=await fixture('physics',data);try{const c=f.c,plan=c.snapshot().pomodoro.selectedPlan;assert.ok(plan.tasks.every(t=>t.kind==='practice'));assert.equal(plan.tasks[0].done,false);c.actions.pomodoroStart();const r=c.snapshot().pomodoro.rounds[0];assert.equal(r.items.length,0);assert.equal(c.snapshot().record.practice10.best,10);assert.equal(JSON.parse(data.get(key)).topics['phy-spectrum'].practice10.best,10)}finally{f.close()}
});
test('finishing the current exercise after the timer rings still belongs to that plan until rest',async()=>{
 const f=await fixture();try{const c=f.c;c.actions.pomodoroStart();const task=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='practice');c.actions.pomodoroGoTask(task.id);f.advance(1500000);const qs=c.snapshot().questions,choices=qs.filter(q=>q.type==='choice'&&task.questionIds.includes(q.id));for(const q of choices)c.actions.practiceChoice(q.id,q.answer);await c.actions.submitPractice();const m=c.snapshot();assert.equal(m.pomodoro.rounds[0].phase,'ready');assert.equal(m.pomodoro.rounds[0].elapsedMs,1500000);assert.ok(choices.every(q=>m.pomodoro.rounds[0].items.some(i=>i.questionId===q.id&&i.status==='correct')));assert.equal(m.pomodoro.selectedPlan.tasks.find(t=>t.id===task.id).done,false,'unanswered written problems remain unfinished');c.actions.pomodoroStartBreak();const count=c.snapshot().pomodoro.rounds[0].items.length;c.actions.markRead();assert.equal(c.snapshot().pomodoro.rounds[0].items.length,count)}finally{f.close()}
});
test('startup retry pauses the other subject again and malformed old question rounds do not crash plans',async()=>{
 const data=new Map(),math=await fixture('math',data),physics=await fixture('physics',data);try{math.fail(true);math.c.actions.pomodoroStart();math.fail(false);physics.c.actions.pomodoroStart();math.c.actions.pomodoroRetry();assert.equal(math.c.snapshot().pomodoro.rounds.length,1);assert.notEqual(physics.c.snapshot().pomodoro.rounds[0].pausedAt,null)}finally{math.close();physics.close()}
 const raw=new Map([['growing-physics-lessons-v1',JSON.stringify({version:1,topics:{'phy-source':{draft:'',seen:false,self:[],attempts:[],practiceRound:{}}}})]]),f=await fixture('physics',raw);try{assert.ok(f.c.snapshot().pomodoro.plans.length>0);assert.equal(JSON.parse(raw.get('growing-physics-lessons-v1')).topics['phy-source'].practiceRound.items,undefined)}finally{f.close()}
});
test('physics goals require valid recall and all ten answers rather than reading or elapsed time',async()=>{
 const f=await fixture('physics');try{const c=f.c;f.w.GrowingCourseAI={request:async()=>JSON.stringify({score:9,criticalErrors:[],feedback:'条件方法准确',gaps:[]})};c.actions.pomodoroStart();c.actions.pomodoroReviewDone();const tasks=c.snapshot().pomodoro.selectedPlan.tasks;
 for(const task of tasks.filter(t=>t.kind!=='review')){c.actions.pomodoroGoTask(task.id);if(task.kind==='learn')c.actions.markRead();else if(task.kind==='recall'){c.actions.draft('物体发声时正在振动，停止振动会停止发声，音叉实验可以检验。');await c.actions.grade();}else{const qs=c.snapshot().questions;for(const id of task.questionIds){const q=qs.find(q=>q.id===id);c.actions.practiceChoice(id,q.answer);}await c.actions.submitPractice();}}
 let m=c.snapshot();assert.ok(tasks.every(t=>t.kind!=='learn'));assert.notEqual(m.pomodoro.selectedPlan.status,'completed');assert.equal(m.pomodoro.rounds[0].phase,'learning');assert.equal(m.pomodoro.rounds[0].elapsedMs,0);
 const C=f.w.GrowingHandwriting,A=f.w.GrowingApplicationPractice;
 for(const [i,q] of m.questions.filter(q=>q.type==='solution').entries()){const doc=C.create('physics',m.chapter.id,A.prompt(q));doc.pages=[[{tool:'pen',width:3,points:[[20,20,.5],[40,40,.5]]}]];doc.updatedAt=new Date(1800000000000).toISOString();doc.grades=[{revision:doc.revision,at:doc.updatedAt,score:100,parts:[20,30,30,20],feedback:'有效原稿批改',needsReview:false,source:'handwriting',corrections:[],knowledge:[{nodeId:q.topic,score:100,feedback:'正确'}]}];assert.equal(C.validate(doc),true);f.data.set(C.PREFIX+'12345678-1234-1234-1234-123456789ab'+i,JSON.stringify(doc));}
 await c.actions.submitPractice();m=c.snapshot();assert.equal(m.practice.result.score,10);assert.equal(m.pomodoro.selectedPlan.status,'completed');assert.equal(m.pomodoro.rounds[0].phase,'learning');
 }finally{f.close()}
});

const plain=value=>JSON.parse(JSON.stringify(value));
async function passCoordinateRecall(f){
 const answer='有序数对先写横坐标再写纵坐标，例如点(2,3)向右2格再向上3格，坐标顺序不能交换。';
 f.w.GrowingCourseAI={request:async()=>JSON.stringify({criteria:[['core',4],['condition',2],['example',2],['boundary',2]].map(([id,score])=>({id,score,evidence:answer,feedback:'表达正确'})),good:['概念正确'],gaps:[],criticalErrors:[],followup:'横坐标为零时点在哪里？',comment:'概念与例子清楚'})};
 const recall=f.c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='recall');
 assert.ok(recall);f.c.actions.pomodoroGoTask(recall.id);f.c.actions.draft(answer);await f.c.actions.grade();
 assert.equal(f.c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.id===recall.id).passed,true,f.c.snapshot().message);
}

test('coordinate pilot recommends measurable grouped work and allows configuration only before starting',async()=>{
 const f=await fixture('math',new Map(),'math-8a-04');try{
  const c=f.c;let m=c.snapshot();assert.equal(m.pomodoro.adaptive,true);assert.equal(m.pomodoro.plans.length,1);
  assert.deepEqual(plain(m.pomodoro.selectedPlan.tasks.map(t=>t.kind)),['recall','practice']);
  assert.equal(m.pomodoro.selectedPlan.tasks[1].questionIds.length,10);assert.equal(m.pomodoro.selectedPlan.canStart,true);
  assert.ok(m.pomodoro.selectedPlan.tasks.every(t=>!('minutes' in t)));assert.equal(m.sourceWrongCount,0);
  for(const count of [2,4,6]){c.actions.pomodoroConfigure({count});m=c.snapshot();assert.equal(m.pomodoro.adaptiveCount,10);assert.equal(m.pomodoro.selectedPlan.tasks.find(t=>t.kind==='practice').questionIds.length,10);}
  const node=m.chapter.nodes[1];c.actions.pomodoroConfigure({nodeId:node.id,count:2});
  c.actions.pomodoroStart();m=c.snapshot();assert.equal(m.pomodoro.rounds.length,1);assert.equal(m.selected,node.id);
  const frozen=plain(m.pomodoro.rounds[0].goalPlan);
  c.actions.pomodoroConfigure({nodeId:m.chapter.nodes[2].id,count:6});assert.deepEqual(plain(c.snapshot().pomodoro.rounds[0].goalPlan),frozen);
  c.actions.markRead();assert.equal(c.snapshot().pomodoro.selectedPlan.done,0,'reading does not count as measurable output');
  const re=await fixture('math',f.data,'math-8a-04');try{assert.deepEqual(plain(re.c.snapshot().pomodoro.rounds[0].goalPlan),frozen);assert.equal(re.c.snapshot().pomodoro.selectedPlan.canStart,false);}finally{re.close();}
 }finally{f.close();}
 const old=await fixture('math',new Map(),'math-8b-11');try{assert.equal(old.c.snapshot().pomodoro.adaptive,true);assert.ok(old.c.snapshot().pomodoro.plans.every(p=>p.tasks.every(t=>!('minutes' in t)&&t.kind!=='learn')));}finally{old.close();}
});

test('coordinate pilot carries unfinished work after time expires without counting old answers again',async()=>{
 const f=await fixture('math',new Map(),'math-8a-04');try{
  const c=f.c,s=c.sourcePractice;c.actions.pomodoroConfigure({count:2});c.actions.pomodoroStart();await passCoordinateRecall(f);
  const task=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='practice');c.actions.pomodoroGoTask(task.id);
  const q=s.snapshot().questions.find(q=>q.id===task.questionIds[0]);s.actions.answer(q.id,q.answer);await s.actions.submit();
  const before=c.snapshot().pomodoro.selectedPlan;assert.equal(before.tasks.find(t=>t.id===task.id).done,false);
  f.advance(1500000);assert.equal(c.snapshot().pomodoro.rounds[0].phase,'ready');assert.equal(c.snapshot().pomodoro.selectedPlan.status,'learning');
  c.actions.pomodoroSkipBreak();let m=c.snapshot(),next=m.pomodoro.selectedPlan;
  assert.notEqual(next.id,before.id);assert.equal(next.canStart,true);assert.ok(next.tasks.every(t=>t.kind!=='recall'),'passed recall is not repeated');
  const nextTask=next.tasks.find(t=>t.kind==='practice');assert.ok(nextTask.questionIds.includes(task.questionIds[1]));assert.ok(!nextTask.questionIds.includes(q.id));
  c.actions.pomodoroSelectPlan(before.id);c.actions.pomodoroStart();assert.equal(c.snapshot().pomodoro.rounds.length,1,'historical goals cannot start new rounds');
  c.actions.pomodoroSelectPlan(next.id);c.actions.pomodoroStart();c.actions.pomodoroGoTask(nextTask.id);
  const fill=s.snapshot().questions.find(q=>q.id===task.questionIds[1]);assert.equal(fill.type,'fill');s.actions.answer(fill.id,String(fill.answer));await s.actions.submit();
  m=c.snapshot();assert.equal(m.pomodoro.rounds[1].items.some(i=>i.questionId===q.id),false,'unchanged previous result is not credited to this round');
  assert.equal(m.pomodoro.rounds[1].items.some(i=>i.questionId===fill.id),true);assert.equal(m.record.practiceRound.items.length,10,'application keeps its full question vector');
  assert.deepEqual(plain(m.pomodoro.rounds[0].goalPlan.tasks.map(t=>t.questionIds)),plain(before.tasks.map(t=>t.questionIds)));
 }finally{f.close();}
});

test('coordinate pilot assigns real mistakes or assisted answers to independent review without overwriting application scores',async()=>{
 for(const assisted of [false,true]){
  const f=await fixture('math',new Map(),'math-8a-04');try{
   const c=f.c,s=c.sourcePractice;c.actions.pomodoroConfigure({count:2});c.actions.pomodoroStart();await passCoordinateRecall(f);
   const task=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.kind==='practice');c.actions.pomodoroGoTask(task.id);
   const q=s.snapshot().questions.find(q=>q.id===task.questionIds[0]);if(assisted)s.actions.help(q.id);
   s.actions.answer(q.id,assisted?q.answer:(q.answer+1)%q.options.length);await s.actions.submit();
   const application=plain(c.snapshot().record.practiceRound),result=c.snapshot().pomodoro.rounds[0].items.find(i=>i.questionId===q.id);
   assert.equal(result.assisted,assisted);assert.equal(c.snapshot().sourceWrongCount,assisted?0:1);
   c.actions.pomodoroFinish();const next=c.snapshot().pomodoro.selectedPlan,review=next.tasks.find(t=>t.kind==='review');assert.ok(review.questionIds.includes(q.id));
   c.actions.pomodoroStart();c.actions.pomodoroGoTask(review.id);assert.equal(s.snapshot().mode,'review');assert.equal(s.snapshot().questions.find(x=>x.id===q.id).choice,undefined);
   s.actions.answer(q.id,q.answer);await s.actions.submit();assert.deepEqual(plain(c.snapshot().record.practiceRound),application);
   const reviewed=c.snapshot().pomodoro.selectedPlan.tasks.find(t=>t.id===review.id);assert.equal(reviewed.done,true);assert.equal(reviewed.passed,true);
   assert.equal(c.snapshot().pomodoro.rounds[1].items.find(i=>i.questionId===q.id).assisted,false);
  }finally{f.close();}
 }
});

test('coordinate pilot preserves an active source1 round and switches only the next round to adaptive goals',async()=>{
 const seed=await fixture('math',new Map(),'math-8a-04'),data=seed.data,chapter=seed.c.snapshot().chapter;
 const plan=seed.w.GrowingCoursePomodoroPlan.build(chapter,'math',n=>seed.w.GrowingApplicationPractice.questions(n,'math'))[0];
 const old=seed.w.GrowingMathPomodoro.start(undefined,chapter.id,1800000000000,{nodeId:plan.tasks[0].nodeId,nodeTitle:plan.title,planId:plan.id,reviewQuestions:{[plan.tasks[0].id]:[]}});
 seed.close();const saved=JSON.parse(data.get('growing-math-lessons-v1'));saved.pomodoro={[chapter.id]:old};data.set('growing-math-lessons-v1',JSON.stringify(saved));
 const f=await fixture('math',data,'math-8a-04');try{
  let m=f.c.snapshot();assert.equal(m.pomodoro.selectedPlanId,plan.id);assert.equal(m.pomodoro.rounds[0].goalPlan,undefined);assert.deepEqual(plain(m.pomodoro.selectedPlan.tasks.map(t=>t.id)),plain(plan.tasks.map(t=>t.id)));
  f.c.actions.pomodoroFinish();m=f.c.snapshot();assert.equal(m.pomodoro.rounds[0].planId,plan.id);assert.equal(m.pomodoro.selectedPlan.adaptive,true);assert.equal(m.pomodoro.selectedPlan.canStart,true);
  f.c.actions.pomodoroStart();assert.equal(f.c.snapshot().pomodoro.rounds.length,2);assert.equal(f.c.snapshot().pomodoro.rounds[1].goalPlan.adaptive,true);
 }finally{f.close();}
});

test('coordinate pilot shows the new recommendation when a legacy round has already timed out',async()=>{
 const seed=await fixture('math',new Map(),'math-8a-04'),data=seed.data,chapter=seed.c.snapshot().chapter;
 const plan=seed.w.GrowingCoursePomodoroPlan.build(chapter,'math',n=>seed.w.GrowingApplicationPractice.questions(n,'math'))[0],at=1800000000000;
 let old=seed.w.GrowingMathPomodoro.start(undefined,chapter.id,at,{nodeId:plan.tasks[0].nodeId,nodeTitle:plan.title,planId:plan.id,reviewQuestions:{[plan.tasks[0].id]:[]}});
 old=seed.w.GrowingMathPomodoro.record(old,chapter.id,at+1000,{id:'read:'+plan.tasks[0].nodeId,nodeId:plan.tasks[0].nodeId,title:'已阅读',kind:'read',status:'read',detail:'保留旧轮记录'});
 old=seed.w.GrowingMathPomodoro.advance(old,chapter.id,at+1500000);seed.close();
 const key='growing-math-lessons-v1',saved=JSON.parse(data.get(key));saved.pomodoro={[chapter.id]:old};data.set(key,JSON.stringify(saved));
 const f=await fixture('math',data,'math-8a-04');try{
  let m=f.c.snapshot();assert.equal(m.pomodoro.legacyReady,true);assert.equal(m.pomodoro.selectedPlan.adaptive,true);assert.equal(m.pomodoro.selectedPlan.canStart,true);
  assert.ok(m.pomodoro.selectedPlan.tasks.every(t=>!('minutes' in t)&&t.kind!=='learn'&&t.kind!=='review'));
  assert.equal(m.pomodoro.rounds[0].phase,'ready','preview does not silently end the old round');
  f.fail(true);f.c.actions.pomodoroSkipBreak();assert.equal(f.c.snapshot().pomodoro.legacyReady,true);assert.match(f.c.snapshot().pomodoro.error,/保存/);
  f.fail(false);f.c.actions.pomodoroSkipBreak();m=f.c.snapshot();assert.equal(m.pomodoro.legacyReady,false);assert.equal(m.pomodoro.rounds[0].phase,'finished');assert.equal(m.pomodoro.rounds[0].items[0].detail,'保留旧轮记录');
  f.c.actions.pomodoroStart();m=f.c.snapshot();assert.equal(m.pomodoro.rounds.length,2);assert.equal(m.pomodoro.rounds[1].goalPlan.adaptive,true);
 }finally{f.close();}
});

test('coordinate pilot advances a mastered topic but keeps pending grading and a latest failed recall unfinished',async()=>{
 const seed=await fixture('math',new Map(),'math-8a-04'),data=seed.data,chapter=seed.c.snapshot().chapter,first=chapter.nodes[0].id,next=chapter.nodes[1].id,bank=seed.w.GrowingMathSourceBank.bank(chapter.id);
 seed.close();
 const key='growing-math-lessons-v1',saved=JSON.parse(data.get(key)),review=require(folder+'math-source-review.js');
 saved.topics[first]={draft:'坐标解释',seen:true,self:[],attempts:[{score:9,feedback:'正确',criticalErrors:[],answer:'坐标解释',at:'2026-01-01T00:00:00.000Z'}]};
 for(const q of bank.questions.filter(q=>q.application&&q.topic===first))saved.sourcePractice[chapter.id].review=review.applyAttempt(saved.sourcePractice[chapter.id].review,q.id,{id:'seed:'+q.id,at:1799999999000,verdict:'correct',mode:'application',assisted:false});
 data.set(key,JSON.stringify(saved));
 const mastered=await fixture('math',data,'math-8a-04');try{assert.equal(mastered.c.snapshot().pomodoro.selectedPlan.tasks[0].nodeId,next);}finally{mastered.close();}
 let updated=JSON.parse(data.get(key));updated.topics[first].attempts.push({score:6,feedback:'坐标顺序混淆',criticalErrors:['坐标顺序混淆'],answer:'错误复述',at:'2026-01-02T00:00:00.000Z'});data.set(key,JSON.stringify(updated));
 const failed=await fixture('math',data,'math-8a-04');try{const tasks=failed.c.snapshot().pomodoro.selectedPlan.tasks;assert.equal(tasks[0].nodeId,first);assert.deepEqual(plain(tasks.map(t=>t.kind)),['recall']);}finally{failed.close();}
 updated=JSON.parse(data.get(key));updated.topics[first].attempts.pop();const q=bank.questions.find(q=>q.application&&q.topic===first);
 updated.sourcePractice[chapter.id].scopes['application:'+first]={ids:bank.questions.filter(q=>q.application&&q.topic===first).map(q=>q.id),drafts:{[q.id]:{choice:q.answer,result:{id:q.id,type:q.type,needsReview:true,passed:false}}},createdAt:1799999999000};data.set(key,JSON.stringify(updated));
 const pending=await fixture('math',data,'math-8a-04');try{const tasks=pending.c.snapshot().pomodoro.selectedPlan.tasks;assert.equal(tasks[0].nodeId,first);assert.equal(tasks[0].kind,'practice');assert.ok(tasks[0].questionIds.includes(q.id));assert.equal(pending.c.snapshot().sourceWrongCount,0);}finally{pending.close();}
});
