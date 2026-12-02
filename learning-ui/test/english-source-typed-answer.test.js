import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),dir='../../app/src/main/assets/web/app-design/';
const C=require(dir+'handwriting-core.js'),S=require(dir+'math-source-session.js'),T=require(dir+'course-tools.js');
const originalBank=require(dir+'jiangnanhui-source-bank.js').bank('english-8a-07');
const q=originalBank.questions.find(q=>q.type==='solution'),bank={...originalBank,questions:[{...q,application:true}],nodes:[q.topic]};

test('English source practice counts and grades typed originals, restores them and reuses only the current revision',async()=>{
 const dom=new JSDOM('',{url:'https://test.invalid',runScripts:'outside-only'}),w=dom.window,requests=[],rendered=[];
 w.GrowingHandwriting=C;w.GrowingApplicationPractice=require(dir+'application-practice.js');w.GrowingMathSourceFigures={render:()=>'',questionImage:async()=>null};
 w.GrowingHandwritingAI={answerPages:async doc=>{rendered.push(structuredClone(doc));return ['rendered-current-text'];},request:async data=>{requests.push(data);return {score:100,parts:[25,20,35,20],feedback:'回答正确',needsReview:false,source:'handwriting',corrections:[],knowledge:[{nodeId:q.topic,score:100,feedback:'正确使用本题知识'}]};}};
 const session=S.create({storage:w.localStorage,unit:bank.unit,bank,tools:T});
 w.eval(await readFile(new URL(dir+'math-source-practice.js',import.meta.url),'utf8'));
 const create=()=>w.GrowingMathSourcePractice.create({storage:w.localStorage,unit:bank.unit,session,bank,currentNode:()=>q.topic,onNavigate(){}});
 let c=create();
 try{
  c.actions.handwriting(q.id);const key=c.snapshot().questions[0].key;assert.ok(key);
  const doc=JSON.parse(w.localStorage.getItem(key));doc.answerText='Autumn is cooler than summer.\nWe can see colourful leaves.';C.change(doc);assert.ok(C.validate(doc));w.localStorage.setItem(key,JSON.stringify(doc));
  assert.equal(c.snapshot().subject,'english');assert.equal(c.snapshot().completed,1);assert.equal(c.snapshot().questions[0].answerText,doc.answerText);
  await c.actions.submit();assert.equal(requests.length,1);assert.equal(requests[0].studentText,doc.answerText);assert.deepEqual(Array.from(requests[0].pages),['rendered-current-text']);assert.equal(rendered[0].answerText,doc.answerText);assert.equal(c.snapshot().questions[0].result.passed,true);
  c.destroy();c=create();assert.equal(c.snapshot().completed,1);assert.equal(c.snapshot().questions[0].key,key);assert.equal(c.snapshot().questions[0].answerText,doc.answerText);await c.actions.submit();assert.equal(requests.length,1);
  const edited=JSON.parse(w.localStorage.getItem(key));C.change(edited);edited.answerText='Winter is cold, but summer is hot.';w.localStorage.setItem(key,JSON.stringify(edited));await c.actions.submit();assert.equal(requests.length,2);assert.equal(requests[1].studentText,edited.answerText);assert.equal(JSON.parse(w.localStorage.getItem(key)).grades.length,2);
  const blank=JSON.parse(w.localStorage.getItem(key));blank.pages=[[{tool:'pen',width:4,points:[[20,30,.5]]}]];C.change(blank);blank.answerText='';w.localStorage.setItem(key,JSON.stringify(blank));assert.equal(c.snapshot().completed,0);await c.actions.submit();assert.equal(requests.length,2);
 }finally{c.destroy();dom.window.close();}
});

test('deleting an old graded English original clears its current score without deleting review history, then accepts a new typed answer',async()=>{
 const dom=new JSDOM('',{url:'https://test.invalid',runScripts:'outside-only'}),w=dom.window,requests=[];
 w.GrowingHandwriting=C;w.GrowingApplicationPractice=require(dir+'application-practice.js');w.GrowingMathSourceFigures={render:()=>'',questionImage:async()=>null};
 w.GrowingHandwritingAI={answerPages:async()=>['current-answer-image'],request:async data=>{requests.push(data);return {score:100,parts:[25,20,35,20],feedback:'回答正确',needsReview:false,source:'handwriting',corrections:[],knowledge:[{nodeId:q.topic,score:100,feedback:'正确使用本题知识'}]};}};
 const session=S.create({storage:w.localStorage,unit:bank.unit,bank,tools:T});
 w.eval(await readFile(new URL(dir+'math-source-practice.js',import.meta.url),'utf8'));
 const c=w.GrowingMathSourcePractice.create({storage:w.localStorage,unit:bank.unit,session,bank,currentNode:()=>q.topic,onNavigate(){}});
 try{
  c.actions.handwriting(q.id);const key=c.snapshot().questions[0].key,doc=JSON.parse(w.localStorage.getItem(key));
  doc.pages=[[{tool:'pen',width:4,points:[[20,30,.5]]}]];C.change(doc);w.localStorage.setItem(key,JSON.stringify(doc));
  await c.actions.submit();assert.equal(c.snapshot().completed,1);assert.equal(c.snapshot().score,1);assert.equal(c.snapshot().submitted,true);assert.equal(requests.length,1);
  const history=JSON.stringify(session.read().sourcePractice[bank.unit].review),oldResult=JSON.stringify(c.snapshot().questions[0].result);
  assert.equal(C.clearEnglishOriginals(w.localStorage),1);
  const cleared=c.snapshot();assert.equal(cleared.completed,0);assert.equal(cleared.score,0);assert.equal(cleared.submitted,false);assert.equal(cleared.questions[0].result,null);assert.equal(JSON.stringify(session.read().sourcePractice[bank.unit].review),history);
  const saved=JSON.parse(w.localStorage.getItem(key));assert.equal(JSON.stringify(session.snapshot(saved.practiceAttempt).scope.drafts[q.id].result),oldResult);
  saved.answerText='My new typed answer compares the two places.';C.change(saved);w.localStorage.setItem(key,JSON.stringify(saved));
  assert.equal(c.snapshot().completed,1);assert.equal(c.snapshot().score,0);await c.actions.submit();assert.equal(requests.length,2);assert.equal(requests[1].studentText,saved.answerText);assert.equal(c.snapshot().score,1);assert.equal(c.snapshot().questions[0].result.revision,saved.revision);assert.equal(JSON.parse(w.localStorage.getItem(key)).grades.length,2);
 }finally{c.destroy();dom.window.close();}
});
