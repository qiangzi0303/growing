import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';

const require=createRequire(import.meta.url),folder='../../app/src/main/assets/web/app-design/';
const KEY='growing-math-lessons-v1',plain=value=>JSON.parse(JSON.stringify(value));
const chapters=require(folder+'math-data.js').chapters;
const sourceUnits=['math-8a-04','math-8b-11','math-8a-05'];

test('math handwriting opens the exact solution and reuses its saved original without clearing choices',async()=>{
 const f=await fixture('math-8b-07');
 try{
  let href;f.w.GrowingCloudHost={cloud:{navigate:value=>href=value}};
  const c=f.c,qs=c.snapshot().questions,q=qs.find(q=>q.type==='solution'),choice=qs.find(q=>q.type==='choice');
  c.actions.practiceChoice(choice.id,1);c.actions.draft('保留概念复述草稿');
  c.actions.handwriting(choice.id);assert.equal(href,undefined);
  c.actions.handwriting(q.id);const url=new URL(href);
  assert.equal(url.searchParams.get('practice'),q.id);assert.equal(url.searchParams.get('unit'),'math-8b-07');
  const key='growing-handwriting-v1:'+url.searchParams.get('id'),doc=JSON.parse(f.data.get(key));
  assert.equal(doc.prompt,q.prompt);assert.equal(doc.subject,'math');assert.equal(doc.unitId,'math-8b-07');
  doc.pages[0].push({tool:'pen',width:4,points:[[20,30,.5],[30,40,.5]]});doc.revision++;f.data.set(key,JSON.stringify(doc));
  c.actions.handwriting(q.id);assert.equal(new URL(href).searchParams.get('id'),url.searchParams.get('id'));
  assert.equal(c.snapshot().record.draft,'保留概念复述草稿');assert.equal(c.snapshot().record.practiceChoices[choice.id],1);
 }finally{f.close();}
});

async function fixture(unit,data=new Map(),query={}){
 const params=new URLSearchParams({chapter:unit,...query});
 const dom=new JSDOM('<main></main>',{url:'https://learn.test/math-course.html?'+params,runScripts:'outside-only'}),w=dom.window;
 for(const [name,file] of Object.entries({GrowingMath:'math-data.js',GrowingPhysics:'physics-data.js',GrowingPracticeProgress:'practice-progress.js',GrowingApplicationPractice:'application-practice.js',GrowingHandwriting:'handwriting-core.js',GrowingCourseTools:'course-tools.js',GrowingMathFeedback:'math-feedback.js',GrowingMathSourceBank:'math-source-bank.js',GrowingTrialSourceBank:'trial-source-bank.js',GrowingMathSourceSession:'math-source-session.js',GrowingMathSourceFigures:'math-source-figures.js',GrowingMathSourceAnswer:'math-source-answer.js',GrowingPhysicsWrongBank:'physics-wrong-bank.js'}))w[name]=require(folder+file);
 w.GrowingMathFigure=w.GrowingPhysicsFigure=()=>'<svg></svg>';w.UnitRewards={register(){},update(){}};
 // Exercise legacy ordinary courses independently of newly installed public packs.
 for(const [name,file] of Object.entries({GrowingPracticeMathUpper:'practice-math-upper.js',GrowingPracticeMathLower:'practice-math-lower.js',GrowingPracticePhysics:'practice-physics.js'}))w[name]=require(folder+file);
 for(const file of ['trial-source-bank.js','application-practice.js','knowledge-data.js','math-builder.js','math-upper.js','math-lower.js','trial-source-adapter.js','math-data.js'])w.eval(await readFile(new URL(folder+file,import.meta.url),'utf8'));
 const storage={get length(){return data.size;},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 for(const file of ['math-pomodoro.js','math-pomodoro-session.js','course-pomodoro-plan.js','math-source-practice.js','student-math-course.js'])w.eval(await readFile(new URL(folder+file,import.meta.url),'utf8'));
 const c=w.GrowingStudentMathCourse.create({subject:'math',params,storage,now:()=>1800000000000});
 return {w,c,data,close(){c.destroy();w.close();}};
}

test('every ordinary math chapter has an honest empty bank and topic-isolated training',async()=>{
 for(const chapter of chapters.filter(c=>!sourceUnits.includes(c.id))){
  const f=await fixture(chapter.id);
  try{
   assert.equal(f.c.snapshot().sourceEnabled,false,chapter.id);
   f.c.actions.openBank();assert.equal(f.c.snapshot().view,'bank',chapter.id);
   assert.equal(f.c.sourcePractice,null,'ordinary courses must not masquerade as source banks');
   f.c.actions.open('training');assert.equal(f.c.snapshot().view,'training');
   const node=chapter.nodes.at(-1);f.c.actions.trainTopic(node.id);
   const m=f.c.snapshot();assert.equal(m.view,'home');assert.equal(m.tab,'practice');assert.equal(m.selected,node.id);
   assert.ok(m.questions.length>0,chapter.id);assert.ok(m.questions.every(q=>q.topic===node.id),chapter.id);
   const before=plain({view:m.view,tab:m.tab,selected:m.selected,ids:m.questions.map(q=>q.id)});
   const foreign=chapters.find(c=>c.id!==chapter.id).nodes[0].id;
   f.c.actions.trainTopic(foreign);f.c.actions.trainTopic('does-not-exist');
   const after=f.c.snapshot();assert.deepEqual(plain({view:after.view,tab:after.tab,selected:after.selected,ids:after.questions.map(q=>q.id)}),before);
   const saved=JSON.parse(f.data.get(KEY)||'{}');assert.equal(saved.sourcePractice,undefined,'opening tools must not migrate legacy storage');
  }finally{f.close();}
 }
});

test('ordinary bank, wrong and training tool views survive refresh',async()=>{
 const unit='math-8b-07';
 for(const view of ['bank','wrong','training']){
  const f=await fixture(unit);
  try{
   if(view==='bank')f.c.actions.openBank();else if(view==='wrong')f.c.actions.openWrong();else f.c.actions.open(view);
   assert.equal(new URL(f.w.location.href).searchParams.get('view'),view);
   const query=Object.fromEntries(new URL(f.w.location.href).searchParams),re=await fixture(unit,f.data,query);
   try{assert.equal(re.c.snapshot().view,view);assert.equal(re.c.snapshot().chapter.id,unit);}finally{re.close();}
  }finally{f.close();}
 }
});

test('ordinary math wrong bank includes only submitted mistakes and preserves drafts and marks',async()=>{
 const unit='math-8a-01',f=await fixture(unit);
 try{
  const c=f.c,node=c.snapshot().selected;
  c.actions.draft('保留这一份概念复述草稿');c.actions.trainTopic(node);
  const qs=c.snapshot().questions,q=qs.find(q=>q.type==='choice'),correct=qs.find(x=>x.type==='choice'&&x.id!==q.id);
  c.actions.practiceChoice(q.id,(q.answer+1)%q.options.length);c.actions.practiceChoice(correct.id,correct.answer);await c.actions.submitPractice();
  const record=plain(c.snapshot().record);assert.ok(record.practiceRound.items.some(i=>i.id===q.id&&!i.passed&&!i.unanswered));
  c.actions.openWrong();const m=c.snapshot();assert.equal(m.view,'wrong');assert.equal(m.physicsWrongError,'');
  assert.deepEqual(Array.from(m.physicsWrongItems,q=>q.questionId),[q.id]);
  c.actions.openBank();c.actions.open('training');c.actions.trainTopic(node);
  assert.deepEqual(plain(c.snapshot().record),record);
  const re=await fixture(unit,f.data,{view:'wrong'});
  try{assert.deepEqual(Array.from(re.c.snapshot().physicsWrongItems,q=>q.questionId),[q.id]);assert.deepEqual(plain(re.c.snapshot().record),record);}finally{re.close();}
 }finally{f.close();}
});

test('source and variable-count math keep bank, wrong and topic training in their own unit',async()=>{
 for(const unit of sourceUnits){
  const f=await fixture(unit);
  try{
   const c=f.c,bank=f.w.GrowingTrialSourceBank.bank(unit)||f.w.GrowingMathSourceBank.bank(unit);
   c.actions.openBank();assert.equal(c.sourcePractice.snapshot().view,'bank');
   assert.ok(c.sourcePractice.snapshot().questions.length>0);
   c.actions.openWrong();assert.equal(c.sourcePractice.snapshot().view,'wrong');assert.equal(c.sourcePractice.snapshot().questions.length,0);
   c.actions.open('training');assert.equal(c.snapshot().view,'training');
   const topic=bank.questions.find(q=>!bank.bankExtrasOnly||!q.application).topic;
   c.actions.trainTopic(topic);const practice=c.sourcePractice.snapshot();
   assert.equal(c.snapshot().view,'home');assert.equal(c.snapshot().tab,'practice');assert.equal(practice.view,'bank');assert.equal(practice.filterTopic,topic);
   const expected=Array.from(bank.questions.filter(q=>q.topic===topic&&(!bank.bankExtrasOnly||!q.application)),q=>q.id);
   assert.deepEqual(Array.from(practice.questions,q=>q.id),expected);
   const foreign=chapters.find(ch=>ch.id!==unit).nodes[0].id;c.actions.trainTopic(foreign);
   assert.equal(c.sourcePractice.snapshot().filterTopic,topic);
   const query=Object.fromEntries(new URL(f.w.location.href).searchParams),re=await fixture(unit,f.data,query);
   try{assert.equal(re.c.sourcePractice.snapshot().view,'bank');assert.equal(re.c.sourcePractice.snapshot().filterTopic,topic);assert.deepEqual(Array.from(re.c.sourcePractice.snapshot().questions,q=>q.id),expected);}finally{re.close();}
  }finally{f.close();}
 }
});
