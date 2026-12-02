import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),folder='../../app/src/main/assets/web/app-design/';
async function fixture({subject='physics',chapter='physics-8a-02',data=new Map(),params={},missingModule=false}={}){
 const query=new URLSearchParams({chapter,...params}),w=new JSDOM('<main/>',{url:'https://learn.test/'+subject+'-course.html?'+query,runScripts:'outside-only'}).window;
 let fail=false;const navigations=[],routeErrors=[];
 const replace=w.history.replaceState.bind(w.history);w.history.replaceState=(...args)=>{try{return replace(...args);}catch(error){routeErrors.push(error.message);throw error;}};
 const storage={get length(){return data.size;},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,setItem(k,v){if(fail)throw Error('quota');data.set(k,v);}};
 for(const [name,file] of Object.entries({GrowingMath:'math-data.js',GrowingPhysics:'physics-data.js',GrowingPracticeProgress:'practice-progress.js',GrowingApplicationPractice:'application-practice.js',GrowingHandwriting:'handwriting-core.js',GrowingCourseTools:'course-tools.js',GrowingMathFeedback:'math-feedback.js',GrowingTrialSourceBank:'trial-source-bank.js',GrowingMathSourceBank:'math-source-bank.js',GrowingMathSourceSession:'math-source-session.js',GrowingMathSourceFigures:'math-source-figures.js',GrowingMathSourceAnswer:'math-source-answer.js'}))w[name]=require(folder+file);
 if(!missingModule)w.GrowingPhysicsWrongBank=require(folder+'physics-wrong-bank.js');
 w.GrowingMathFigure=w.GrowingPhysicsFigure=()=>'<svg/>';w.UnitRewards={register(){},update(){}};
 for(const file of ['math-pomodoro.js','math-pomodoro-session.js','course-pomodoro-plan.js','math-source-practice.js','student-math-course.js'])w.eval(await readFile(new URL(folder+file,import.meta.url),'utf8'));
 const c=w.GrowingStudentMathCourse.create({subject,params:query,storage,onNavigate:href=>navigations.push(href),now:()=>1800000000000});
 return {w,c,data,navigations,routeErrors,fail:value=>{fail=value;},close(){c.destroy();w.close();}};
}
async function wrong(f){const q=f.c.snapshot().questions.find(q=>q.type==='choice');f.c.actions.practiceChoice(q.id,(q.answer+1)%q.options.length);await f.c.actions.submitPractice();f.c.actions.open('wrong');return q;}

test('each ordinary physics chapter lists only real submitted mistakes and restores the wrong-bank route',async()=>{
 for(const chapter of ['physics-8a-02','physics-8a-03','physics-8a-04','physics-8a-05']){
  const f=await fixture({chapter});let restored;
  try{
   const q=await wrong(f),state=f.c.snapshot();assert.equal(state.physicsWrongError,'');assert.deepEqual(state.physicsWrongItems.map(q=>q.id),[q.id]);
   assert.equal(new URLSearchParams(f.w.location.search).get('view'),'wrong',JSON.stringify(f.routeErrors));
   const before=f.data.get('growing-physics-lessons-v1');
   restored=await fixture({chapter,data:f.data,params:Object.fromEntries(new URLSearchParams(f.w.location.search))});
   assert.equal(restored.c.snapshot().view,'wrong');assert.deepEqual(restored.c.snapshot().physicsWrongItems.map(q=>q.id),[q.id]);assert.equal(f.data.get('growing-physics-lessons-v1'),before);
   restored.c.actions.wrongQuestion({...state.physicsWrongItems[0],questionId:'not-a-question'});assert.equal(restored.navigations.length,0);
   restored.c.actions.wrongQuestion(state.physicsWrongItems[0]);const href=new URL(restored.navigations[0],'https://learn.test/');
   assert.equal(href.pathname,'/physics-course.html');assert.equal(href.searchParams.get('chapter'),chapter);assert.equal(href.searchParams.get('node'),q.topic);assert.equal(href.searchParams.get('practice'),'1');assert.equal(href.hash,'#question-'+q.id);
  }finally{restored?.close();f.close();}
 }
});

test('third wrong-bank answer reveal marks only the owning question assisted; hints do not',async()=>{
 const f=await fixture();try{
  const q=await wrong(f),second=f.c.snapshot().chapter.nodes[1];
  assert.equal(f.c.actions.wrongHelp(f.c.snapshot().physicsWrongItems[0]),true);
  assert.equal(f.c.snapshot().record.practiceAssisted?.[q.id],undefined);
  for(const attempt of [2,3]){f.c.actions.practiceChoice(q.id,(q.answer+attempt)%q.options.length);await f.c.actions.submitPractice();}
  const first=f.c.snapshot().physicsWrongItems[0];assert.equal(first.wrongCount,3);
  f.c.actions.choose(second.id);f.c.actions.draft('第二个知识点的复述草稿');f.c.actions.open('wrong');
  const key='growing-physics-lessons-v1',before=JSON.parse(f.data.get(key)),originalKey='growing-handwriting-v1:12345678-1234-1234-1234-123456789abc';
  f.data.set(originalKey,JSON.stringify({retained:'旧原稿内容'}));const original=f.data.get(originalKey);
  assert.equal(f.c.actions.wrongHelp(first),true);
  const saved=JSON.parse(f.data.get(key));assert.equal(saved.topics[q.topic].practiceAssisted[q.id].value,true);assert.equal(saved.topics[q.topic].practiceAssisted[q.id].sourceKey,'');
  assert.deepEqual(saved.topics[second.id],before.topics[second.id]);assert.deepEqual(saved.topics[q.topic].practiceRound,before.topics[q.topic].practiceRound);assert.equal(f.data.get(originalKey),original);assert.equal(f.c.snapshot().selected,second.id);assert.equal(f.c.snapshot().view,'wrong');
  assert.equal(f.c.actions.wrongHelp({...first,nodeId:'coordinates'}),false);
  const beforeFailure=f.data.get(key);f.fail(true);assert.equal(f.c.actions.wrongHelp(first),false);assert.equal(f.data.get(key),beforeFailure);
 }finally{f.fail(false);f.close();}
});

test('a missing wrong-bank module reports an error without pretending the bank is empty or rewriting archives',async()=>{
 const f=await fixture({missingModule:true});try{
  await wrong(f);const key='growing-physics-lessons-v1',before=f.data.get(key),state=f.c.snapshot();
  assert.match(state.physicsWrongError,/错题读取失败.*尚未加载/);assert.equal(state.physicsWrongItems.length,0);assert.equal(f.data.get(key),before);
 }finally{f.close();}
});

test('math ignores the physics wrong route and never reads or rewrites physics practice',async()=>{
 const untouched=JSON.stringify({version:1,topics:{'phy-spectrum':{draft:'物理复述',self:[],attempts:[]}}}),data=new Map([['growing-physics-lessons-v1',untouched]]);
 const f=await fixture({subject:'math',chapter:'math-8a-01',data,params:{view:'wrong'},missingModule:true});try{
  assert.equal(f.c.snapshot().view,'home');assert.equal(f.c.snapshot().physicsWrongError,'');assert.equal(f.c.snapshot().physicsWrongItems.length,0);
  const q=f.c.snapshot().questions[0];f.c.actions.practiceChoice(q.id,q.answer);await f.c.actions.submitPractice();
  assert.equal(f.c.snapshot().practice.result.score,1);assert.equal(f.data.get('growing-physics-lessons-v1'),untouched);
  f.c.actions.wrongQuestion({nodeId:'phy-spectrum',questionId:'phy-spectrum-application-1'});assert.equal(f.navigations.length,0);
 }finally{f.close();}
});
