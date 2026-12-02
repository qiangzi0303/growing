import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),dir='../../app/src/main/assets/web/app-design/';
const S=require(dir+'math-source-session.js'),T=require(dir+'course-tools.js');
const actual=require(dir+'thermal-source-bank.js').bank('physics-8a-04');
const script=await readFile(new URL(dir+'math-source-practice.js',import.meta.url),'utf8');
async function setup(bank={...actual,bankExtrasOnly:true}){
 const dom=new JSDOM('',{url:'https://test.invalid',runScripts:'outside-only'}),w=dom.window;
 w.GrowingHandwriting=require(dir+'handwriting-core.js');w.GrowingApplicationPractice=require(dir+'application-practice.js');w.GrowingMathSourceFigures={render:q=>q.diagram||''};
 w.GrowingMathSourceAnswer=require(dir+'math-source-answer.js');
 const session=S.create({storage:w.localStorage,unit:bank.unit,bank,tools:T});w.eval(script);
 const navigations=[];const c=w.GrowingMathSourcePractice.create({storage:w.localStorage,unit:bank.unit,session,bank,currentNode:()=>bank.nodes[0],onNavigate:href=>navigations.push(href)});
 return {w,session,c,navigations,close(){c.destroy();dom.window.close();}};
}
test('resource filters include aliases and application questions while the ordinary bank keeps extras-only behavior',async()=>{
 const h=await setup();try{
  h.c.actions.open('bank');assert.equal(h.c.snapshot().total,0);
  h.c.actions.resource('171018');const a=h.c.snapshot();assert.equal(a.total,44);assert.equal(a.filterResource,'171018');assert.match(a.resourceTitle,/物态变化/);
  assert.ok(a.questions.some(q=>q.id==='jnhthermal-169813-6'),'cross-paper duplicate retained under a source alias');
  h.c.actions.resource('170698');assert.equal(h.c.snapshot().total,43);
  h.c.actions.filter('phy-melting','improved');assert.equal(h.c.location().resource,'170698');assert.ok(h.c.snapshot().questions.every(q=>q.topic==='phy-melting'&&q.level==='improved'));
  h.c.actions.resource('unknown-resource');assert.equal(h.c.snapshot().total,0);assert.equal(h.c.snapshot().filterResource,'unknown-resource');
  h.c.actions.open('application');assert.equal(h.c.location().resource,'');assert.ok(h.c.snapshot().total>0);
 }finally{h.close();}
});
test('the same question has isolated resource drafts and restores its prior resource draft',async()=>{
 const h=await setup();try{
  const id='jnhthermal-171018-focus3-variant2-2';
  h.c.actions.resource('171018');h.c.actions.answer(id,0);assert.equal(h.c.snapshot().questions.find(q=>q.id===id).choice,0);
  h.c.actions.resource('170698');assert.equal(h.c.snapshot().questions.find(q=>q.id===id).choice,undefined);h.c.actions.answer(id,1);
  h.c.actions.resource('171018');assert.equal(h.c.snapshot().questions.find(q=>q.id===id).choice,0);
  h.c.actions.resource('170698');assert.equal(h.c.snapshot().questions.find(q=>q.id===id).choice,1);
  assert.equal(h.session.read().sourcePractice[actual.unit].revision,actual.revision);
 }finally{h.close();}
});
test('resource submission stays in bank mode and handwriting navigation preserves the resource and filters',async()=>{
 const h=await setup();try{
  h.c.actions.resource('171018');const choice=h.c.snapshot().questions.find(q=>q.type==='choice');h.c.actions.answer(choice.id,choice.answer);await h.c.actions.submit();
  assert.equal(h.c.snapshot().questions.find(q=>q.id===choice.id).result.passed,true);
  assert.equal(h.session.read().topics[choice.topic]?.practiceRound,undefined);
  const written=h.c.snapshot().questions.find(q=>q.type==='solution');h.c.actions.filter(written.topic,written.level);h.c.actions.handwriting(written.id);
  const url=new URL(h.navigations.at(-1),'https://test.invalid');assert.equal(url.searchParams.get('sourceResource'),'171018');assert.equal(url.searchParams.get('sourceTopic'),written.topic);assert.equal(url.searchParams.get('sourceLevel'),written.level);
  const firstKey=h.c.snapshot().questions.find(q=>q.id===written.id).key;assert.ok(firstKey);
  h.c.actions.open('application');h.c.actions.resource('171018');h.c.actions.filter(written.topic,written.level);
  assert.equal(h.c.snapshot().questions.find(q=>q.id===written.id).key,firstKey);
 }finally{h.close();}
});
test('resourceId fields match both primary and aliased sources without requiring documentId',async()=>{
 const qs=actual.questions.slice(0,2).map((q,i)=>({...q,source:{...q.source,documentId:'original',resourceId:i?'other':'resource-primary'},sourceAliases:i?[{resourceId:'resource-alias',title:'别名专题'}]:[]}));
 const bank={...actual,questions:qs,resources:[{resourceId:'resource-primary',title:'主来源专题'}],bankExtrasOnly:true};const h=await setup(bank);
 try{h.c.actions.resource('resource-primary');assert.equal(h.c.snapshot().total,1);assert.equal(h.c.snapshot().resourceTitle,'主来源专题');h.c.actions.resource('resource-alias');assert.equal(h.c.snapshot().total,1);assert.equal(h.c.snapshot().resourceTitle,'别名专题');}finally{h.close();}
});
test('an additive application version opens a new scope without replacing the legacy draft or scores',async()=>{
 const h=await setup(actual);let next;try{
  const node=actual.nodes[0],legacyKey='application:'+node;
  const question=h.c.snapshot().questions.find(q=>q.type==='choice');h.c.actions.answer(question.id,question.answer);await h.c.actions.submit();
  const before=h.session.read(),legacyScope=structuredClone(before.sourcePractice[actual.unit].scopes[legacyKey]),legacyRound=structuredClone(before.topics[node].practiceRound);
  const added={...question,id:'resource-added-application',sourceId:'resource-added-application',signature:'resource-added-application'};
  const bank={...actual,questions:[...actual.questions,added],applicationVersion:'jnh-20261202-v1'};
  const session=S.create({storage:h.w.localStorage,unit:bank.unit,bank,tools:T});
  next=h.w.GrowingMathSourcePractice.create({storage:h.w.localStorage,unit:bank.unit,session,bank,currentNode:()=>node,onNavigate(){}});
  assert.ok(next.snapshot().questions.some(q=>q.id===added.id));next.actions.answer(added.id,added.answer);
  assert.equal(next.snapshot().questions.find(q=>q.id===added.id).choice,added.answer);
  const saved=session.read();assert.deepEqual(saved.sourcePractice[actual.unit].scopes[legacyKey],legacyScope);assert.deepEqual(saved.topics[node].practiceRound,legacyRound);
  assert.ok(saved.sourcePractice[actual.unit].scopes[legacyKey+':jnh-20261202-v1']);assert.equal(saved.sourcePractice[actual.unit].revision,actual.revision);
 }finally{next?.destroy();h.close();}
});
