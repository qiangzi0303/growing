import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),dir='../../app/src/main/assets/web/app-design/';
const S=require(dir+'math-source-session.js'),T=require(dir+'course-tools.js'),R=require(dir+'math-source-review.js');
const q={id:'thermal-test-multiple',topic:'phy-temperature',type:'multiple',originalType:'multiple',options:['甲','乙','丙','丁'],answer:[0,2],prompt:'选择正确说法',explanation:'甲丙正确',source:{title:'测试卷'},level:'basic',application:true,reviewStatus:'verified',minutes:2,signature:'thermal-test-multiple'};
const bank={unit:'physics-8a-04',subject:'physics',revision:'jnh-thermal-20261201-v1',variableCount:true,preserveHistory:true,nodes:[q.topic],questions:[q],resources:[{documentId:'1',title:'原卷',url:'thermal-source-documents/1.docx'}]};
test('additive thermal pack preserves all legacy fields and other-unit history across initialization and restart',()=>{
 const dom=new JSDOM('',{url:'https://test.invalid'}),storage=dom.window.localStorage,key='growing-physics-lessons-v1';
 const before={version:1,topics:{[q.topic]:{draft:'旧解释',self:[0],attempts:[],bestQuiz:3,practice10:{version:1,total:10,best:9},practiceSet:['old'],exams:[{correct:10}],customEvidence:{a:1}},'phy-source':{draft:'声学',self:[],attempts:[],practiceRound:{old:true}}},tools:T.empty(),pomodoro:{'physics-8a-04':{rounds:[{id:'old'}]}}};
 storage.setItem(key,JSON.stringify(before));const session=S.create({storage,unit:bank.unit,bank,tools:T});
 assert.deepEqual(session.read().topics,before.topics);assert.deepEqual(session.read().pomodoro,before.pomodoro);assert.deepEqual(session.read().tools,before.tools);
 assert.deepEqual(session.read().sourcePractice[bank.unit].legacyTopics[q.topic],before.topics[q.topic]);
 const saved=storage.getItem(key);S.create({storage,unit:bank.unit,bank,tools:T});assert.equal(storage.getItem(key),saved);dom.window.close();
});
test('real practice controller persists multiple choices, grades exact sets, rejects invalid selections and counts completion',async()=>{
 const dom=new JSDOM('',{url:'https://test.invalid',runScripts:'outside-only'}),w=dom.window;
 w.GrowingHandwriting=require(dir+'handwriting-core.js');w.GrowingApplicationPractice=require(dir+'application-practice.js');w.GrowingMathSourceFigures={render:()=>''};
 const session=S.create({storage:w.localStorage,unit:bank.unit,bank,tools:T});w.eval(await readFile(new URL(dir+'math-source-practice.js',import.meta.url),'utf8'));
 const create=()=>w.GrowingMathSourcePractice.create({storage:w.localStorage,unit:bank.unit,session,bank,currentNode:()=>q.topic,onNavigate(){}});let c=create();
 assert.equal(c.snapshot().completed,0);c.actions.answer(q.id,[0]);assert.equal(c.snapshot().completed,1);await c.actions.submit();assert.equal(c.snapshot().questions[0].result.passed,false);
 c.actions.answer(q.id,[2,0]);await c.actions.submit();assert.equal(c.snapshot().questions[0].result.passed,true);
 c.actions.answer(q.id,[0,0]);assert.deepEqual(Array.from(c.snapshot().questions[0].choice),[0,2]);
 c.destroy();c=create();assert.deepEqual(Array.from(c.snapshot().questions[0].choice),[0,2]);assert.equal(c.snapshot().resources[0].documentId,'1');
 c.actions.answer(q.id,[]);assert.equal(c.snapshot().completed,0);c.destroy();w.close();
 assert.throws(()=>R.validateBank({...bank,questions:[{...q,answer:[0,0]}]}),/多选/);
});
test('real thermal controller creates and restores a valid original for a reviewed written question',async()=>{
 const dom=new JSDOM('',{url:'https://test.invalid',runScripts:'outside-only'}),w=dom.window;
 const actualBank=require(dir+'thermal-source-bank.js').bank('physics-8a-04'),written=actualBank.questions.find(q=>q.type==='solution');assert.ok(written);
 w.GrowingHandwriting=require(dir+'handwriting-core.js');w.GrowingApplicationPractice=require(dir+'application-practice.js');w.GrowingMathSourceFigures={render:()=>''};
 const session=S.create({storage:w.localStorage,unit:actualBank.unit,bank:actualBank,tools:T});w.eval(await readFile(new URL(dir+'math-source-practice.js',import.meta.url),'utf8'));
 let href;const c=w.GrowingMathSourcePractice.create({storage:w.localStorage,unit:actualBank.unit,session,bank:actualBank,currentNode:()=>written.topic,onNavigate:value=>href=value});
 c.actions.handwriting(written.id);const row=c.snapshot().questions.find(q=>q.id===written.id);assert.ok(row.key,c.snapshot().message);assert.match(href,/handwriting\.html/);
 const doc=JSON.parse(w.localStorage.getItem(row.key));assert.equal(w.GrowingHandwriting.validate(doc),true);assert.equal(doc.bankRevision,actualBank.revision);assert.equal(doc.sourceQuestionId,written.id);
 c.destroy();w.close();
});
