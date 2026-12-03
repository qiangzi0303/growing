import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),dir='../../app/src/main/assets/web/app-design/';
const B=require(dir+'math-source-bank.js'),S=require(dir+'math-source-session.js'),T=require(dir+'course-tools.js'),C=require(dir+'handwriting-core.js');
const script=await readFile(new URL(dir+'math-source-practice.js',import.meta.url),'utf8');
function setup({resource=false}={}){
 const dom=new JSDOM('',{url:'https://course.test/',runScripts:'outside-only'}),w=dom.window,original=B.bank('math-8a-04');
 const bank=resource?{...original,questions:original.questions.map(q=>({...q,source:{...q.source,resourceId:'test-resource'}}))}:original;
 let failWrites=false;const storage={getItem:k=>w.localStorage.getItem(k),setItem(k,v){if(failWrites)throw Error('quota');w.localStorage.setItem(k,v);}};
 w.GrowingHandwriting=C;w.GrowingApplicationPractice=require(dir+'application-practice.js');
 w.GrowingMathSourceFigures={render:()=>'',questionImage:async()=>null};w.GrowingMathSourceAnswer=require(dir+'math-source-answer.js');
 const session=S.create({storage,unit:'math-8a-04',bank,tools:T});w.eval(script);
 const c=w.GrowingMathSourcePractice.create({storage,unit:'math-8a-04',session,bank,currentNode:()=>bank.nodes[0],onNavigate(){}});
 c.actions.open('bank');
 return {w,c,bank,session,storage,fail(value){failWrites=value;},row(id){return c.snapshot().questions.find(q=>q.id===id);},close(){c.destroy();w.close();}};
}

test('bank question help grades only its answer, counts distinct submissions and unlocks on third mistake',async()=>{
 const h=setup();try{
  const [q,other]=h.c.snapshot().questions.filter(q=>q.type==='choice');
  assert.equal(await h.c.actions.help(q.id),true);assert.equal(h.row(q.id).wrongCount,0);assert.equal(h.row(q.id).assisted,false);
  h.c.actions.answer(other.id,other.answer);
  const wrong=q.options.map((_,i)=>i).filter(i=>i!==q.answer);
  for(let i=0;i<3;i++){
   h.c.actions.answer(q.id,wrong[i%wrong.length]);
   assert.equal(await h.c.actions.help(q.id),true);
   assert.equal(h.row(q.id).wrongCount,i+1);assert.equal(h.row(q.id).result.passed,false);
   assert.equal(h.row(q.id).assisted,i===2);
   assert.equal(await h.c.actions.help(q.id),true);assert.equal(h.row(q.id).wrongCount,i+1,'reopening unchanged answer is not a new attempt');
   assert.equal(h.row(other.id).result,null);assert.equal(h.row(other.id).choice,other.answer);
  }
  h.c.actions.answer(q.id,q.answer);assert.equal(await h.c.actions.help(q.id),true);
  assert.equal(h.row(q.id).result.passed,true);assert.equal(h.row(q.id).wrongCount,3);
  assert.equal(h.session.read().topics[q.topic]?.practiceRound,undefined,'bank checks do not replace application scores');
 }finally{h.close();}
});

test('two wrong submissions followed by a correct one unlock permanently without grading option changes',async()=>{
 const h=setup();try{
  const q=h.c.snapshot().questions.find(q=>q.type==='choice'),wrong=q.options.map((_,i)=>i).filter(i=>i!==q.answer);
  for(const value of wrong.slice(0,2)){
   h.c.actions.answer(q.id,value);await h.c.actions.help(q.id);
   assert.equal(h.row(q.id).answerUnlocked,false);assert.equal(h.row(q.id).assisted,false);
  }
  await h.c.actions.help(q.id);
  assert.equal(h.row(q.id).answerUnlocked,false,'reopening the second submission is not a third attempt');
  h.c.actions.answer(q.id,q.answer);h.c.actions.answer(q.id,wrong[0]);h.c.actions.answer(q.id,q.answer);
  assert.equal(h.row(q.id).wrongCount,2);assert.equal(h.row(q.id).answerUnlocked,false);
  assert.equal(h.session.snapshot('').review.questions[q.id].attempts.length,2,'changing options saves drafts only');
  assert.equal(await h.c.actions.help(q.id),true);
  assert.equal(h.row(q.id).result.passed,true);assert.equal(h.row(q.id).wrongCount,2);
  assert.equal(h.row(q.id).answerUnlocked,true);assert.equal(h.row(q.id).assisted,true);
  h.c.actions.answer(q.id,null);assert.equal(h.row(q.id).answerUnlocked,true);
  await h.c.actions.help(q.id);assert.equal(h.session.snapshot('').review.questions[q.id].attempts.length,3);
  h.c.actions.open('wrong');assert.equal(h.row(q.id).answerUnlocked,true);
  h.c.actions.open('application');h.c.actions.open('bank');assert.equal(h.row(q.id).answerUnlocked,true);
 }finally{h.close();}
});

test('fill-in help handles blank, pending, incorrect and correct answers independently',async()=>{
 const h=setup();try{
  const q=h.c.snapshot().questions.find(q=>q.type==='fill'&&Number.isFinite(Number(q.answer)));
  assert.ok(q);await h.c.actions.help(q.id);assert.equal(h.row(q.id).wrongCount,0);
  h.c.actions.answer(q.id,'cannot parse');await h.c.actions.help(q.id);
  assert.equal(h.row(q.id).result.needsReview,true);assert.equal(h.row(q.id).wrongCount,0);assert.equal(h.row(q.id).assisted,false);
  for(let n=1;n<=3;n++){h.c.actions.answer(q.id,String(Number(q.answer)+n));await h.c.actions.help(q.id);assert.equal(h.row(q.id).wrongCount,n);}
  h.c.actions.answer(q.id,String(q.answer));await h.c.actions.help(q.id);assert.equal(h.row(q.id).result.passed,true);assert.equal(h.row(q.id).wrongCount,3);
 }finally{h.close();}
});

test('wrong-bank and resource checks preserve neighboring results and share question mistake history',async()=>{
 const h=setup({resource:true});try{
  const [q,other]=h.c.snapshot().questions.filter(q=>q.type==='choice');
  h.c.actions.answer(other.id,other.answer);await h.c.actions.help(other.id);
  const saved=JSON.stringify(h.row(other.id).result);
  h.c.actions.answer(q.id,(q.answer+1)%q.options.length);await h.c.actions.help(q.id);
  assert.equal(JSON.stringify(h.row(other.id).result),saved);
  h.c.actions.open('wrong');assert.ok(h.row(q.id));h.c.actions.answer(q.id,(q.answer+2)%q.options.length);await h.c.actions.help(q.id);
  assert.equal(h.row(q.id).wrongCount,2);assert.equal(h.row(q.id).assisted,false);
  const source=q.source.documentId||q.source.resourceId;
  assert.ok(source);h.c.actions.resource(source);assert.ok(h.row(q.id));
  h.c.actions.answer(q.id,(q.answer+3)%q.options.length);await h.c.actions.help(q.id);
  assert.equal(h.row(q.id).wrongCount,3);assert.equal(h.row(q.id).assisted,true);
 }finally{h.close();}
});

test('a failed single-question save keeps the draft and refuses to open help',async()=>{
 const h=setup();try{
  const q=h.c.snapshot().questions.find(q=>q.type==='choice');h.c.actions.answer(q.id,(q.answer+1)%q.options.length);
  h.fail(true);assert.equal(await h.c.actions.help(q.id),false);assert.match(h.c.snapshot().message,/quota/);h.fail(false);
  assert.equal(h.row(q.id).wrongCount,0);assert.equal(h.row(q.id).result,null);
  assert.equal(await h.c.actions.help(q.id),true);assert.equal(h.row(q.id).wrongCount,1);
 }finally{h.close();}
});

test('written answers use one-question async grading; busy clicks and repeated originals do not add attempts',async()=>{
 const h=setup();try{
  const q=h.c.snapshot().questions.find(q=>q.type==='solution');
  h.c.actions.handwriting(q.id);const key=h.row(q.id).key,doc=JSON.parse(h.storage.getItem(key));
  doc.pages=[[{tool:'pen',width:4,points:[[20,30,.5],[40,50,.5]]}]];C.change(doc);h.storage.setItem(key,JSON.stringify(doc));
  let resolveGrade,requests=0;
  const response={score:60,parts:[15,10,20,15],feedback:'再检查条件',needsReview:false,source:'handwriting',corrections:[],knowledge:[{nodeId:q.topic,score:60,feedback:'需重新检查'}]};
  h.w.GrowingHandwritingAI={answerPages:async()=>['test-image'],request:()=>{requests++;return new Promise(resolve=>{resolveGrade=resolve;});}};
  const checking=h.c.actions.help(q.id);assert.equal(h.c.snapshot().busy,true);assert.equal(await h.c.actions.help(q.id),false);
  await new Promise(resolve=>setTimeout(resolve,0));assert.equal(requests,1);resolveGrade(response);
  assert.equal(await checking,true);assert.equal(h.row(q.id).wrongCount,1);assert.equal(h.row(q.id).result.score,60);
  assert.equal(await h.c.actions.help(q.id),true);assert.equal(requests,1);assert.equal(h.row(q.id).wrongCount,1);
 }finally{h.close();}
});

test('partial submissions cannot bypass application completeness or submit an unrelated question',()=>{
 const h=setup();try{
  const qs=h.bank.questions.filter(q=>q.application&&q.topic===h.bank.nodes[0]),q=qs[0],item={id:q.id,type:'choice',choice:0,passed:false};
  h.session.scope('application:guard',qs);
  assert.throws(()=>h.session.submit('application:guard',[q],[item],{mode:'application',partial:true}),/题组/);
  const key=h.session.group('guard',[q]);h.session.scope(key,[q]);
  const other=h.bank.questions.find(x=>x.id!==q.id);
  assert.throws(()=>h.session.submit(key,[other],[{...item,id:other.id}],{mode:'bank',partial:true}),/题组/);
 }finally{h.close();}
});

test('application submissions skip absent and empty written originals without grading or counting mistakes',async()=>{
 for(const original of ['absent','empty','extra-page','eraser']){
  const h=setup();try{
   h.c.actions.open('application');
   const choice=h.c.snapshot().questions.find(q=>q.type==='choice'),written=h.c.snapshot().questions.find(q=>q.type==='solution');
   assert.ok(choice);assert.ok(written);
   let aiCalls=0;
   const unexpected=async()=>{aiCalls++;throw Error('Blank originals must not reach AI');};
   h.w.GrowingHandwritingAI={answerPages:unexpected,request:unexpected};
   if(original!=='absent'){
    h.c.actions.handwriting(written.id);
    const key=h.row(written.id).key,doc=JSON.parse(h.storage.getItem(key));
    if(original==='extra-page')doc.pages.push([]);
    if(original==='eraser')doc.pages[0].push({tool:'eraser',width:20,points:[[20,30,.5],[40,50,.5]]});
    if(original!=='empty')C.change(doc);
    assert.equal(C.validate(doc),true,original);
    h.storage.setItem(key,JSON.stringify(doc));
   }
   assert.equal(h.row(written.id).hasAnswer,false,original);
   assert.equal(h.c.snapshot().completed,0,original);
   assert.equal(await h.c.actions.submit(),false,original);
   assert.equal(h.c.snapshot().submitted,false,original);
   h.c.actions.answer(choice.id,choice.answer);
   assert.equal(await h.c.actions.submit(),true,original);
   assert.equal(h.c.snapshot().completed,1,original);
   assert.equal(h.c.snapshot().score,1,original);
   assert.equal(h.row(choice.id).result.passed,true,original);
   for(const q of h.c.snapshot().questions.filter(q=>q.type==='solution')){
    assert.equal(q.result.unanswered,true,original);
    assert.equal(q.result.score,null,original);
    assert.equal(q.wrongCount,0,original);
    assert.equal(q.incorrect,false,original);
   }
   assert.equal(aiCalls,0,original);
  }finally{h.close();}
 }
});

test('clearing a math choice persists an unanswered draft without deleting its graded history',async()=>{
 const h=setup();try{
  const q=h.c.snapshot().questions.find(q=>q.type==='choice');
  h.c.actions.answer(q.id,(q.answer+1)%q.options.length);await h.c.actions.help(q.id);
  assert.equal(h.c.snapshot().completed,1);assert.equal(h.row(q.id).wrongCount,1);
  h.c.actions.answer(q.id,null);
  assert.equal(h.row(q.id).choice,null);assert.equal(h.row(q.id).result,null);assert.equal(h.c.snapshot().completed,0);
  await h.c.actions.help(q.id);assert.equal(h.row(q.id).wrongCount,1);assert.equal(h.row(q.id).result,null);
  h.c.actions.open('application');h.c.actions.open('bank');
  assert.equal(h.row(q.id).choice,null,'returning to the bank restores the cleared draft');
  h.c.actions.answer(q.id,q.answer);await h.c.actions.help(q.id);
  assert.equal(h.row(q.id).result.passed,true);assert.equal(h.row(q.id).wrongCount,1);
 }finally{h.close();}
});
