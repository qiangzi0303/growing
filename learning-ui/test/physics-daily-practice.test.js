import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {physicsDailyQuestions,selectPhysicsDailyQuestions,PHYSICS_DAILY_KEY} from '../src/physics-daily-practice.js';
import {createDailyPractice,browserGrade,DAILY_KEY} from '../src/math-daily-practice.js';
const require=createRequire(import.meta.url);
const bank=require('../../app/src/main/assets/web/app-design/trial-source-bank.js').bank('physics-8a-05');
const C=require('../../app/src/main/assets/web/app-design/handwriting-core.js');
const questions=physicsDailyQuestions(bank);
test('physics solution transcripts survive writing, reload, submission and grading',async()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};
 const requests=[];
 const W={GrowingHandwriting:C,GrowingHandwritingAI:{textPages:t=>['text:'+t],answerPages:async()=>['ink'],
   request:async data=>{requests.push(data);return {score:100};}},
   document:{createElement:()=>({getContext:()=>({clearRect(){},save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},getImageData:()=>({data:[0,0,0,255]})})})}};
 const context={subject:'physics',unitId:'physics-8a-05',nodeId:'phy-length'};
 const config={...context,storage,questions,grade:browserGrade(W,context)};
 const [, ,third,fourth]=questions;
 let m=createDailyPractice(config);m.start();
 assert.equal(m.answer(third.id,'文字答案'),true);
 m.answer(fourth.id,'口述');
 const doc=C.create('physics',context.unitId,fourth.prompt);
 doc.pages[0].push({tool:'pen',width:3,points:[[10,10,.5],[20,20,.5]]});
 m.document(fourth.id,doc);
 assert.equal(m.snapshot().attempt.answers[fourth.id].value,'口述');
 m.answer(fourth.id,'编辑后的口述');
 m.destroy();
 m=createDailyPractice(config);
 assert.deepEqual(m.snapshot().attempt.answers[fourth.id],{doc,value:'编辑后的口述'});
 await m.submit();
 assert.equal(m.snapshot().attempt.score,6);
 assert.equal(m.answer(third.id,'覆盖'),false);
 assert.deepEqual(requests.find(r=>r.studentText==='文字答案').pages,['text:文字答案']);
 assert.deepEqual(requests.find(r=>r.studentText==='编辑后的口述').pages,['ink']);
 m.destroy();
});
test('reviewed physical measurement excerpts preserve source identity and isolate removed subquestions',async()=>{
 const before=JSON.stringify(bank),retry=await selectPhysicsDailyQuestions(bank,[{questions}]);
 assert.equal(JSON.stringify(bank),before);
 for(const set of [questions,retry]){
  assert.deepEqual(set.map(q=>q.type),['choice','fill','solution','solution']);
  assert.deepEqual(set.map(q=>q.points),[2,2,2,4]);
  assert.deepEqual(set.map(q=>q.level),['basic','basic','basic','improved']);
  for(const q of set){
   assert.equal(q.subject,'physics');assert.equal(q.unitId,'physics-8a-05');assert.equal(q.topic,'phy-length');
   assert.equal(q.id,q.sourceQuestionId);assert.ok(q.sourceSnapshot);assert.ok(q.rubric);assert.ok(q.source.title);
   assert.doesNotMatch(q.prompt,/秒表|停表|纸带|袖子|衬衫/);
   for(const src of q.questionImages)assert.ok(readFileSync(new URL('../../app/src/main/assets/web/app-design/'+src,import.meta.url)).length>0);
   if(q.figureCrop){
    const data=readFileSync(new URL('../../app/src/main/assets/web/app-design/'+q.sourceSnapshot.questionImages[0],import.meta.url));
    assert.equal(createHash('sha256').update(data).digest('hex'),q.figureCrop.sourceSHA256);
    assert.notEqual(q.diagram,q.sourceSnapshot.diagram);
   }
  }
 }
 assert.equal(questions[0].answer,2);assert.equal(retry[0].answer,3);
 assert.equal((1e-9/1e-2).toPrecision(1),'1e-7');assert.equal(0.07*1000,70);
 assert.equal(6.5-3.5,3);assert.equal((9.2-8).toFixed(2),'1.20');
 assert.doesNotMatch(questions[2].answer,/58\.83/);
 assert.doesNotMatch(questions[3].answer,/337/);
 assert.ok(retry.every(q=>!questions.some(old=>old.id===q.id||old.prompt===q.prompt)));
 await assert.rejects(selectPhysicsDailyQuestions(bank,[{questions},{questions:retry}]),/已用完/);
});
test('source revisions and wrong-subject bank entries fail closed',()=>{
 for(const mutation of [q=>q.prompt+='变更',q=>q.subject='math',q=>q.reviewStatus='pending',q=>q.topic='phy-time']){
  const changed=structuredClone(bank);mutation(changed.questions.find(q=>q.id===questions[0].id));
  assert.throws(()=>physicsDailyQuestions(changed),/重新核验/);
 }
});
test('physical rounds, drafts and exhausted regeneration never overwrite math or history',async()=>{
 const map=new Map([[DAILY_KEY,'existing-math-record']]),storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};
 const config={storage,key:PHYSICS_DAILY_KEY,nodeId:'phy-length',questions,grade:async()=>({score:50}),regenerateQuestions:a=>selectPhysicsDailyQuestions(bank,a)};
 let m=createDailyPractice(config);m.start();
 const doc=C.create('physics','physics-8a-05',questions[2].prompt);doc.pages[0].push({tool:'pen',width:3,points:[[1,1,.5],[20,20,.5]]});
 m.document(questions[2].id,doc);await m.submit();
 const old=m.snapshot().attempt;assert.match(old.id,/:phy-length$/);assert.equal(old.score,1);
 assert.equal(await m.regenerate(),true);const fresh=m.snapshot().attempt;assert.equal(fresh.parentAttemptId,old.id);
 m=createDailyPractice(config);assert.deepEqual(m.snapshot().attempt,fresh);assert.equal(m.snapshot().elapsed,0);
 m.history(old.id);assert.deepEqual(m.snapshot().attempt,old);assert.equal(m.snapshot().canRegenerate,false);
 m.today();m.start();await m.submit();const saved=map.get(PHYSICS_DAILY_KEY);
 assert.equal(await m.regenerate(),false);assert.match(m.snapshot().error,/已用完/);assert.equal(map.get(PHYSICS_DAILY_KEY),saved);
 assert.equal(map.get(DAILY_KEY),'existing-math-record');
});
test('browser grading sends physics context and current cropped figure; foreign originals are rejected',async()=>{
 const requests=[];
 const W={GrowingHandwriting:C,document:{createElement:()=>({getContext:()=>({clearRect(){},save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},getImageData:()=>({data:[0,0,0,255]})})})},
 GrowingHandwritingAI:{answerPages:async d=>{assert.equal(d.subject,'physics');return ['current-original'];},textPages:t=>[t],request:async payload=>{requests.push(payload);return {score:50};}},GrowingMathSourceFigures:{questionImage:async q=>q.questionImages[0]}};
 const grade=browserGrade(W,{subject:'physics',unitId:'physics-8a-05',nodeId:'phy-length'}),signal=new AbortController().signal;
 assert.equal((await grade(questions[1],{value:'10^-7;70'},signal)).score,100);
 assert.equal(requests.length,0);
 await grade(questions[1],{value:'0.0000001；70'},signal);
 const doc=C.create('physics','physics-8a-05',questions[3].prompt);doc.pages[0].push({tool:'pen',width:3,points:[[10,10,.5],[20,20,.5]]});
 await grade(questions[3],{doc},signal);
 assert.equal(requests.length,2);
 for(const request of requests){assert.equal(request.subject,'physics');assert.equal(request.unitId,'physics-8a-05');assert.deepEqual(request.nodeIds,['phy-length']);}
 assert.match(requests[1].questionImage,/daily-length-157007-22/);assert.match(requests[1].reference,/6.50/);assert.deepEqual(requests[1].pages,['current-original']);
 const wrong=C.create('math','math-8a-04','other');await assert.rejects(grade(questions[3],{doc:wrong},signal),/所属学科/);assert.equal(requests.length,2);
});
