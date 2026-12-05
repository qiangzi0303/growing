import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {blankAnswer,blankValues} from '../src/inline-blanks.js';
const require=createRequire(import.meta.url),dir='../../app/src/main/assets/web/app-design/';
const B=require(dir+'jiangnanhui-source-bank.js'),D=require(dir+'jiangnanhui-source-data.js'),S=require(dir+'math-source-session.js'),C=require(dir+'handwriting-core.js');
const script=await readFile(new URL(dir+'math-source-practice.js',import.meta.url),'utf8');
const ink=[{tool:'pen',width:4,points:[[10,10,.5],[20,30,.5]]}];

test('mixed solution blanks preserve ink, history and grading scope through save and refresh',async()=>{
 const h=setup('math-8a-04','ms26-19-22-1');try{
  h.c.actions.handwriting(h.q.id);const key=h.row().key,doc=h.doc();doc.pages=[ink];C.change(doc);h.w.localStorage.setItem(key,JSON.stringify(doc));
  h.c.actions.answer(h.q.id,'(-1,1);(4,-3)');assert.equal(h.row().key,key);assert.deepEqual(h.doc().pages,[ink]);assert.equal(h.doc().answerText,undefined);
  h.reload();assert.equal(h.row().blankText,'(-1,1);(4,-3)');assert.equal(h.row().hasAnswer,true);
  assert.equal(await h.c.actions.submit(),true);assert.match(h.requests[0].studentText,/其他小问/);assert.match(h.requests[0].studentText,/\(-1,1\);\(4,-3\)/);assert.doesNotMatch(h.requests[0].reference,/不因未写推导过程扣分/);
  const old=h.w.localStorage.getItem(key);h.c.actions.answer(h.q.id,'(-2,1);(4,-3)');assert.notEqual(h.row().key,key);assert.equal(h.w.localStorage.getItem(key),old);assert.deepEqual(h.doc().pages,[ink]);assert.equal(h.row().result,null);
  h.c.actions.answer(h.q.id,'');assert.equal(h.row().hasAnswer,true);assert.deepEqual(h.doc().pages,[ink]);
  h.fail('all');h.c.actions.answer(h.q.id,'(-1,1);(4,-3)');assert.equal(h.row().unsaved,true);assert.equal(h.row().blankText,'(-1,1);(4,-3)');
  h.fail('');await h.c.actions.upload(h.q.id);assert.equal(h.row().unsaved,false);h.reload();assert.equal(h.row().blankText,'(-1,1);(4,-3)');
 }finally{h.close();}
});

test('mixed blank workbench keeps canvas, edits and clears independent answer parts',async()=>{
 const h=setup('math-8a-04','ms26-19-22-1');let editor;
 try{
  h.c.actions.answer(h.q.id,'(-1,1);(4,-3)');const key=h.row().key,doc=h.doc();doc.pages=[ink];h.w.localStorage.setItem(key,JSON.stringify(doc));
  h.w.eval(await readFile(new URL(dir+'curriculum.js',import.meta.url),'utf8'));h.w.GrowingHandwritingTasks=require(dir+'handwriting-tasks.js');h.w.GrowingMathSourceReview=require(dir+'math-source-review.js');h.w.GrowingHandwritingAI.details=()=>'';
  h.w.eval(await readFile(new URL(dir+'student-handwriting.js',import.meta.url),'utf8'));
  editor=h.w.GrowingStudentHandwriting.create({storage:h.w.localStorage,params:new URLSearchParams({subject:'math',unit:h.bank.unit,practice:h.q.id,id:key.slice(C.PREFIX.length)})});
  assert.equal(editor.snapshot().blocked,false);assert.equal(editor.snapshot().mixedBlanks,true);assert.equal(editor.snapshot().typed,false);assert.equal(editor.snapshot().hasOriginal,true);
  editor.actions.setBlankText('');assert.equal(editor.actions.save(),true);assert.deepEqual(h.doc(key).pages,[ink]);assert.equal(C.hasAnswer(h.doc(key)),true);
  editor.actions.setBlankText('(-1,1);(4,-3)');editor.actions.clear();assert.equal(h.doc(key).blankText,'(-1,1);(4,-3)');assert.deepEqual(h.doc(key).pages,[[]]);
  assert.equal(await editor.actions.grade(),true);assert.match(h.requests.at(-1).studentText,/其他小问/);
  const old=h.w.localStorage.getItem(key);editor.actions.setBlankText('(-2,1);(4,-3)');assert.equal(editor.actions.save(),true);assert.notEqual(editor.snapshot().key,key);assert.equal(h.w.localStorage.getItem(key),old);
  editor.actions.openRecord(key);assert.equal(editor.snapshot().blankText,'(-1,1);(4,-3)');
 }finally{editor?.destroy();h.close();}
});

test('mixed blanks in all three source subjects accept scoped originals and blank-only clearing is unanswered',()=>{
 const T=require(dir+'trial-source-bank.js'),counts={};
 for(const subject of ['math','physics','english'])for(const unit of C.units(subject))for(const q of T.bank(unit)?.questions||[]){
  if(q.type!=='solution'||q.originalType==='fill'||!/(?:[_＿]{2,}|\\underline\{)/.test(q.prompt))continue;
  const bank=T.bank(unit),doc={...C.create(subject,unit,q.prompt),practiceAttempt:'bank:test',bankRevision:bank.revision,sourceQuestionId:q.id,blankText:'answer'};
  assert.equal(C.validate(doc),true,q.id);assert.equal(C.hasAnswer(doc),true);doc.blankText='';assert.equal(C.hasAnswer(doc),false);counts[subject]=(counts[subject]||0)+1;
 }
 for(const subject of ['math','physics','english'])assert.ok(counts[subject]>0,subject);
});
function setup(unit='math-8a-03',target){
 const dom=new JSDOM('',{url:'https://course.test/',runScripts:'outside-only'}),w=dom.window,bank=(target?require(dir+'trial-source-bank.js'):B).bank(unit),requests=[];
 let fail='';
 const storage={getItem:k=>w.localStorage.getItem(k),setItem(k,v){if(fail==='all'||fail==='session'&&!C.KEY.test(k))throw Error('quota');w.localStorage.setItem(k,v);}};
 w.GrowingHandwriting=C;w.GrowingApplicationPractice=require(dir+'application-practice.js');
 w.GrowingMathSourceFigures={render:()=>'',questionImage:async()=>null};
 w.GrowingMathSourceAnswer={check(q,text){assert.equal(q.type,'fill');assert.equal(text,'');return {passed:false,verdict:'unanswered'};}};
 w.GrowingHandwritingAI={answerPages:async doc=>{assert.ok(C.validate(doc));return ['typed-page'];},request:async payload=>{
  requests.push(payload);return {score:60,parts:[20,20,10,10],feedback:'Mock: one incorrect answer',needsReview:false,source:'handwriting',corrections:[],knowledge:[{nodeId:payload.nodeIds[0],score:60,feedback:'Mock feedback'}]};
 }};
 const session=S.create({storage,unit,bank});w.eval(script);
 const options={storage,unit,session,bank,currentNode:()=>bank.nodes[0],onNavigate(){}};
 let c=w.GrowingMathSourcePractice.create(options);c.actions.open('bank');
 const q=bank.questions.find(q=>target?q.id===target:q.type==='solution'&&q.originalType==='fill');
 return {w,bank,q,session,requests,get c(){return c;},fail(value){fail=value;},row(){return c.snapshot().questions.find(row=>row.id===q.id);},doc(key=this.row().key){return JSON.parse(storage.getItem(key));},keys(){return Object.keys(w.localStorage).filter(k=>C.KEY.test(k));},reload(){c.destroy();c=w.GrowingMathSourcePractice.create(options);c.actions.open('bank');},close(){c.destroy();w.close();}};
}

for(const unit of ['math-8a-03','english-8a-01'])test(unit+': grouped drafts survive refresh, clear, save and grade without per-key history',async()=>{
 const h=setup(unit);try{
  h.c.actions.answer(h.q.id,blankAnswer(['2','']));const key=h.row().key;
  for(const value of ['2;1','2;10','2;10 or 20'])h.c.actions.answer(h.q.id,value);
  assert.deepEqual(h.keys(),[key]);assert.equal(h.row().type,'solution');assert.equal(h.row().originalType,'fill');
  assert.equal(h.session.snapshot('').review.questions[h.q.id],undefined);assert.equal(h.doc().grades.length,0);
  h.c.refresh();h.reload();assert.equal(h.row().answerText,'2;10 or 20');assert.deepEqual(blankValues(h.row().answerText,2),['2','10 or 20']);
  assert.equal(h.c.snapshot().completed,1);assert.equal(await h.c.actions.submit(),true);
  assert.equal(h.requests.length,1);assert.equal(h.requests[0].studentText,'2;10 or 20');assert.equal(h.requests[0].subject,h.bank.subject);
  assert.equal(h.row().result.type,'solution');assert.equal(h.row().result.key,key);assert.equal(h.row().wrongCount,1);
  const original=h.w.localStorage.getItem(key),attempts=()=>h.session.snapshot('').review.questions[h.q.id].attempts.length;
  assert.equal(await h.c.actions.submit(),true);assert.equal(h.requests.length,1);assert.equal(attempts(),1);
  h.c.actions.answer(h.q.id,'3;10');const next=h.row().key;
  assert.notEqual(next,key);assert.equal(h.w.localStorage.getItem(key),original);assert.equal(h.row().result,null);
  h.c.actions.answer(h.q.id,'4;10');assert.equal(h.row().key,next);assert.equal(h.keys().length,2);assert.equal(attempts(),1);
  h.c.actions.answer(h.q.id,blankAnswer(['','']));h.reload();assert.equal(h.row().answerText,'');assert.equal(h.row().hasAnswer,false);assert.equal(h.c.snapshot().completed,0);
  assert.equal(h.row().wrongCount,1);assert.equal(await h.c.actions.submit(),false);assert.equal(h.requests.length,1);
  h.c.actions.answer(h.q.id,'4;10');assert.equal(await h.c.actions.submit(),true);assert.equal(h.requests.length,2);assert.equal(attempts(),2);
  assert.equal(h.keys().length,2);assert.equal(h.w.localStorage.getItem(key),original);
 }finally{h.close();}
});

test('typing preserves old handwritten originals and scores, without treating old photos as the cleared answer',async()=>{
 const h=setup();try{
  h.c.actions.handwriting(h.q.id);const key=h.row().key,doc=h.doc();
  doc.pages=[[{tool:'pen',width:4,points:[[10,10,.5]]}]];C.change(doc);h.w.localStorage.setItem(key,JSON.stringify(doc));
  const original=h.w.localStorage.getItem(key);
  h.c.actions.answer(h.q.id,'2;10');assert.notEqual(h.row().key,key);assert.equal(h.w.localStorage.getItem(key),original);
  assert.deepEqual(h.doc().pages,[[]]);assert.equal(h.doc().photos,undefined);
  h.c.actions.answer(h.q.id,'');assert.equal(h.row().hasAnswer,false);assert.equal(h.w.localStorage.getItem(key),original);
 }finally{h.close();}
});

for(const failure of ['all','session'])test('failed '+failure+' writes keep the typed draft and retry the same key',async()=>{
 const h=setup();try{
  h.c.actions.answer(h.q.id,'first;answer');const key=h.row().key;
  h.fail(failure);h.c.actions.answer(h.q.id,'latest;answer');assert.equal(h.row().unsaved,true);assert.equal(h.row().answerText,'latest;answer');
  assert.equal(h.c.snapshot().completed,0);assert.match(h.c.snapshot().message,/quota/);
  h.fail('');await h.c.actions.upload(h.q.id);assert.equal(h.row().unsaved,false);assert.equal(h.row().key,key);assert.equal(h.doc().answerText,'latest;answer');
  h.reload();assert.equal(h.row().answerText,'latest;answer');assert.equal(h.keys().length,1);
 }finally{h.close();}
});

test('all 40 reviewed grouped questions accept typed originals under the existing source identity contract',()=>{
 const totals={};let count=0;
 for(const [unit,pack] of Object.entries(D.units))for(const q of pack.questions.filter(q=>q.type==='solution'&&q.originalType==='fill')){
  const bank=B.bank(unit),doc={...C.create(pack.subject,unit,q.prompt),practiceAttempt:'bank:test',bankRevision:bank.revision,sourceQuestionId:q.id,answerText:'answer 1;answer 2'};
  assert.equal(C.validate(doc),true,q.id);assert.equal(C.hasAnswer(doc),true);count++;totals[pack.subject]=(totals[pack.subject]||0)+1;
  assert.equal(C.validate({...doc,sourceQuestionId:'unknown'}),false);assert.equal(C.validate({...doc,answerText:7}),false);
  assert.equal(C.validate({...doc,answerText:'x'.repeat(C.MAX_ANSWER_TEXT+1)}),false);
 }
 assert.equal(count,40);assert.deepEqual(totals,{math:6,english:34});
 assert.equal(C.validate({...C.create('math','math-8a-03'),answerText:'unscoped'}),false);
 assert.equal(C.validate({...C.create('physics','physics-8a-01'),answerText:'unscoped'}),false);
});

test('grouped typing respects limits and in-flight AI submissions',async()=>{
 const h=setup();try{
  h.c.actions.answer(h.q.id,'x'.repeat(C.MAX_ANSWER_TEXT+1));assert.equal(h.keys().length,0);
  h.c.actions.answer(h.q.id,7);assert.equal(h.keys().length,0);
  h.c.actions.answer(h.q.id,'2;10');const original=h.doc().answerText;
  let release;h.w.GrowingHandwritingAI.request=()=>new Promise(resolve=>release=resolve);
  const submitting=h.c.actions.submit();await new Promise(resolve=>setTimeout(resolve,0));
  h.c.actions.answer(h.q.id,'must not replace');assert.equal(h.doc().answerText,original);
  release({score:null,parts:null,feedback:'Mock pending review',needsReview:true,source:'handwriting',corrections:[]});
  assert.equal(await submitting,true);assert.equal(h.row().result.needsReview,true);assert.equal(h.row().wrongCount,0);
 }finally{h.close();}
});

test('math typed originals reopen in the workbench, retain math grading and switch back to old ink records',async()=>{
 const h=setup();let editor;
 try{
  h.c.actions.answer(h.q.id,'2;10');const key=h.row().key;
  h.w.eval(await readFile(new URL(dir+'curriculum.js',import.meta.url),'utf8'));
  h.w.GrowingHandwritingTasks=require(dir+'handwriting-tasks.js');
  h.w.GrowingMathSourceReview=require(dir+'math-source-review.js');
  h.w.GrowingHandwritingAI.details=()=>'';
  h.w.eval(await readFile(new URL(dir+'student-handwriting.js',import.meta.url),'utf8'));
  editor=h.w.GrowingStudentHandwriting.create({storage:h.w.localStorage,params:new URLSearchParams({subject:'math',unit:h.bank.unit,practice:h.q.id,id:key.slice(C.PREFIX.length)})});
  assert.equal(editor.snapshot().kind,'handwriting');assert.equal(editor.snapshot().blocked,false);
  assert.equal(editor.snapshot().typed,true);assert.equal(editor.snapshot().inlineFill,true);assert.equal(editor.snapshot().essay,false);
  editor.actions.setAnswerText('3;10');assert.equal(editor.actions.save(),true);assert.equal(h.doc(key).answerText,'3;10');
  assert.equal(await editor.actions.grade(),true);assert.equal(h.requests.at(-1).studentText,'3;10');assert.equal(h.requests.at(-1).subject,'math');
  const ink={...h.doc(key),pages:[[{tool:'pen',width:4,points:[[1,2,.5]]}]],grades:[]};delete ink.answerText;
  const oldKey=C.PREFIX+h.w.crypto.randomUUID();h.w.localStorage.setItem(oldKey,JSON.stringify(ink));
  editor.actions.openRecord(oldKey);assert.equal(editor.snapshot().typed,false);assert.equal(editor.snapshot().inlineFill,false);assert.equal(editor.snapshot().hasOriginal,true);
  editor.actions.openRecord(key);assert.equal(editor.snapshot().typed,true);assert.equal(editor.snapshot().answerText,'3;10');
 }finally{editor?.destroy();h.close();}
});
