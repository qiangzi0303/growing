import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),dir='../../app/src/main/assets/web/app-design/';
const B=require(dir+'trial-source-bank.js'),S=require(dir+'math-source-session.js'),C=require(dir+'handwriting-core.js');
const script=await readFile(new URL(dir+'math-source-practice.js',import.meta.url),'utf8');
function setup(){
 const w=new JSDOM('',{url:'https://physics.test/',runScripts:'outside-only'}).window,bank=B.bank('physics-8a-01');
 let fail=false;const storage={getItem:k=>w.localStorage.getItem(k),setItem(k,v){if(fail)throw Error('quota');w.localStorage.setItem(k,v);}};
 w.GrowingHandwriting=C;w.GrowingApplicationPractice=require(dir+'application-practice.js');w.GrowingMathSourceAnswer=require(dir+'math-source-answer.js');w.GrowingMathSourceFigures={render:()=>'',questionImage:async()=>null};
 const session=S.create({storage,unit:bank.unit,bank,tools:require(dir+'course-tools.js')});w.eval(script);
 const c=w.GrowingMathSourcePractice.create({storage,unit:bank.unit,bank,session,currentNode:()=>bank.nodes[0],onNavigate(){}});c.actions.open('bank');
 return {w,bank,c,session,storage,fail(v){fail=v;},row(id){return c.snapshot().questions.find(q=>q.id===id);},close(){c.destroy();w.close();}};
}
test('physics single-question checks share three-mistake history across bank, wrong and resource scopes',async()=>{
 const h=setup();try{
  const [q,other]=h.c.snapshot().questions.filter(q=>q.type==='choice');assert.ok(q&&other);
  assert.equal(await h.c.actions.help(q.id),true);assert.equal(h.row(q.id).assisted,false);
  h.c.actions.answer(other.id,other.answer);
  h.c.actions.answer(q.id,(q.answer+1)%q.options.length);assert.equal(await h.c.actions.help(q.id),true);
  assert.equal(h.row(q.id).wrongCount,1);assert.equal(h.row(other.id).result,null);assert.equal(h.row(other.id).choice,other.answer);
  await h.c.actions.help(q.id);assert.equal(h.row(q.id).wrongCount,1);
  h.c.actions.open('wrong');h.c.actions.answer(q.id,(q.answer+1)%q.options.length);await h.c.actions.help(q.id);
  assert.equal(h.row(q.id).wrongCount,2);assert.equal(h.row(q.id).assisted,false);
  const resource=q.source.documentId||q.source.resourceId;assert.ok(resource);h.c.actions.resource(resource);
  h.c.actions.answer(q.id,(q.answer+1)%q.options.length);await h.c.actions.help(q.id);
  assert.equal(h.row(q.id).wrongCount,3);assert.equal(h.row(q.id).assisted,true);
  const saved=h.storage.getItem('growing-physics-lessons-v1');h.c.actions.answer(q.id,null);
  assert.equal(h.row(q.id).choice,null);assert.equal(h.row(q.id).result,null);assert.equal(h.row(q.id).wrongCount,3);
  await h.c.actions.help(q.id);assert.equal(h.row(q.id).wrongCount,3);
  assert.equal(h.session.read().topics[q.topic]?.practiceRound,undefined);assert.ok(saved);
  assert.equal(h.storage.getItem('growing-math-lessons-v1'),null);
 }finally{h.close();}
});
test('physics application preserves the complete variable-size round, skips blank answers and unlocks at two mistakes',async()=>{
 const h=setup();try{
  h.c.actions.open('application');const q=h.c.snapshot().questions.find(q=>q.type==='choice');assert.ok(q);
  const total=h.c.snapshot().total;assert.equal(await h.c.actions.submit(),false);
  for(let n=1;n<=2;n++){
   h.c.actions.answer(q.id,(q.answer+n)%q.options.length);assert.equal(await h.c.actions.submit(),true);await h.c.actions.help(q.id);
   assert.equal(h.row(q.id).wrongCount,n);assert.equal(h.row(q.id).assisted,n===2);
  }
  const round=h.session.read().topics[q.topic].practiceRound;assert.equal(round.total,total);assert.equal(round.items.length,total);
  assert.equal(round.items.filter(i=>i.unanswered).length,total-1);
  assert.equal(h.c.snapshot().questions.filter(x=>x.id!==q.id).every(x=>x.wrongCount===0),true);
  assert.equal(await h.c.actions.submit(q.id),false);
 }finally{h.close();}
});
test('physics partial scope guards and failed save protect existing drafts and scores',async()=>{
 const h=setup();try{
  const [q,other]=h.bank.questions;
  h.session.scope('application:guard',[q]);assert.throws(()=>h.session.submit('application:guard',[q],[{id:q.id,passed:false}],{mode:'application',partial:true}),/题组/);
  const key=h.session.group('guard',[q]);h.session.scope(key,[q]);assert.throws(()=>h.session.submit(key,[other],[{id:other.id,passed:false}],{mode:'bank',partial:true}),/题组/);
  const choice=h.c.snapshot().questions.find(q=>q.type==='choice');h.c.actions.answer(choice.id,(choice.answer+1)%choice.options.length);
  const before=h.storage.getItem('growing-physics-lessons-v1');h.fail(true);assert.equal(await h.c.actions.help(choice.id),false);h.fail(false);
  assert.equal(h.storage.getItem('growing-physics-lessons-v1'),before);assert.equal(h.row(choice.id).wrongCount,0);assert.match(h.c.snapshot().message,/quota/);
 }finally{h.fail(false);h.close();}
});
test('physics handwritten single-question checks reuse the saved original and reject duplicate busy requests',async()=>{
 const h=setup();try{
  const q=h.c.snapshot().questions.find(q=>q.type==='solution');assert.ok(q);h.c.actions.handwriting(q.id);
  const key=h.row(q.id).key,doc=JSON.parse(h.storage.getItem(key));assert.equal(doc.subject,'physics');
  assert.equal(await h.c.actions.help(q.id),true);assert.equal(h.row(q.id).wrongCount,0);
  doc.pages=[[{tool:'pen',width:4,points:[[20,30,.5],[40,50,.5]]}]];C.change(doc);h.storage.setItem(key,JSON.stringify(doc));
  let finish,calls=0;h.w.GrowingHandwritingAI={answerPages:async()=>['mock-image'],request:()=>{calls++;return new Promise(resolve=>finish=resolve);}};
  const checking=h.c.actions.help(q.id);assert.equal(await h.c.actions.help(q.id),false);
  await new Promise(resolve=>setTimeout(resolve,0));finish({score:60,parts:[15,10,20,15],feedback:'检查条件',needsReview:false,source:'handwriting',corrections:[],knowledge:[{nodeId:q.topic,score:60,feedback:'检查条件'}]});
  assert.equal(await checking,true);assert.equal(h.row(q.id).wrongCount,1);assert.equal(h.row(q.id).key,key);
  await h.c.actions.help(q.id);assert.equal(calls,1);assert.equal(h.row(q.id).wrongCount,1);
  assert.deepEqual(JSON.parse(h.storage.getItem(key)).pages,doc.pages);assert.equal(JSON.parse(h.storage.getItem(key)).revision,doc.revision);
 }finally{h.close();}
});
test('returning from the editor to source help does not recount either legacy or new original revision events',async()=>{
 for(const legacy of [false,true]){
  const h=setup();try{
   const q=h.c.snapshot().questions.find(q=>q.type==='solution');h.c.actions.handwriting(q.id);
   const key=h.row(q.id).key,doc=JSON.parse(h.storage.getItem(key));
   doc.pages=[[{tool:'pen',width:4,points:[[20,30,.5],[40,50,.5]]}]];C.change(doc);
   const at=new Date().toISOString(),grade={score:60,parts:[15,10,20,15],feedback:'检查条件',needsReview:false,source:'handwriting',corrections:[],knowledge:[{nodeId:q.topic,score:60,feedback:'检查条件'}],revision:doc.revision,at};
   doc.grades=[grade];h.storage.setItem(key,JSON.stringify(doc));
   const storageKey='growing-physics-lessons-v1',data=JSON.parse(h.storage.getItem(storageKey)),source=data.sourcePractice[h.bank.unit];
   source.review=require(dir+'math-source-review.js').applyAttempt(source.review,q.id,{id:'original:'+key+':'+doc.revision+(legacy?':'+at:''),at:Date.parse(at),verdict:'incorrect',mode:'bank'});
   h.storage.setItem(storageKey,JSON.stringify(data));
   const before=JSON.stringify(source.review.questions[q.id]);
   assert.equal(await h.c.actions.help(q.id),true);assert.equal(h.row(q.id).wrongCount,1);assert.equal(h.row(q.id).result.score,60);
   // A second valid grade of the unchanged revision must still not become a mistake.
   doc.grades.push({...grade,at:new Date(Date.parse(at)+1).toISOString()});h.storage.setItem(key,JSON.stringify(doc));
   assert.equal(await h.c.actions.help(q.id),true);assert.equal(h.row(q.id).wrongCount,1);
   assert.equal(JSON.stringify(h.session.snapshot('').review.questions[q.id]),before);
   assert.equal(JSON.parse(h.storage.getItem(key)).grades.length,2);
  }finally{h.close();}
 }
});
