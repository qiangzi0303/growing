import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),dir='../../app/src/main/assets/web/app-design/';
const B=require(dir+'math-source-bank.js'),S=require(dir+'math-source-session.js'),T=require(dir+'course-tools.js'),P=require(dir+'practice-progress.js'),R=require(dir+'math-source-review.js');
function storage(){const map=new Map();return {get length(){return map.size;},key(i){return [...map.keys()][i];},getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};}
const q=B.questions('coordinates');
test('source feedback follows the last graded outcome across drafts, pending grades and review scopes',async()=>{
 const dom=new JSDOM('<body/>',{url:'https://course.test/',runScripts:'outside-only'}),w=dom.window,st=storage(),bank=B.bank('math-8a-04');
 for(const [name,file] of Object.entries({GrowingHandwriting:'handwriting-core.js',GrowingApplicationPractice:'application-practice.js',GrowingMathSourceFigures:'math-source-figures.js',GrowingMathSourceAnswer:'math-source-answer.js'}))w[name]=require(dir+file);
 w.eval(await readFile(new URL(dir+'math-source-practice.js',import.meta.url),'utf8'));
 const session=S.create({storage:st,unit:bank.unit||'math-8a-04',bank,tools:T});
 const c=w.GrowingMathSourcePractice.create({storage:st,unit:'math-8a-04',session,bank,currentNode:()=> 'coordinates',onNavigate(){}});
 try{
  const id=q[0].id;
  c.actions.answer(id,(q[0].answer+1)%q[0].options.length);await c.actions.submit();
  assert.equal(c.snapshot().questions[0].feedback,'incorrect');
  assert.equal(c.snapshot().questions[1].feedback,undefined);
  c.actions.answer(id,q[0].answer);assert.equal(c.snapshot().questions[0].result,null);
  assert.equal(c.snapshot().questions[0].feedback,'incorrect');
  session.scope('review-mark',[q[0]]);
  session.submit('review-mark',[q[0]],[{id,type:'choice',needsReview:true,passed:false}],{mode:'review',roundId:'one'});
  assert.equal(c.snapshot().questions[0].feedback,'incorrect');
  session.submit('review-mark',[q[0]],[{id,type:'choice',choice:q[0].answer,passed:true}],{mode:'review',roundId:'one'});
  assert.equal(c.snapshot().questions[0].feedback,'correct');
  assert.ok(c.snapshot().wrongCount,'correct icon does not bypass independent mastery rules');
 }finally{c.destroy();w.close();}
});
test('migration and review scopes are isolated; assistance and unfinished work never establish mastery',()=>{
 const st=storage();st.setItem(S.KEY,JSON.stringify({version:1,topics:{coordinates:{draft:'old',self:[],attempts:[],bestQuiz:3},other:{draft:'keep',self:[],attempts:[]}},pomodoro:{'math-8a-04':{old:1},other:{keep:1}}}));
 const s=S.create({storage:st,unit:'math-8a-04',bank:B.bank('math-8a-04'),tools:T,now:()=>1000});
 assert.equal(s.read().topics.coordinates,undefined);assert.equal(s.read().topics.other.draft,'keep');assert.equal(s.read().pomodoro.other.keep,1);
 s.scope('app',q);s.draft('app',q[0].id,1);s.help('app',q[0].id);
 const items=q.map((x,i)=>({id:x.id,type:x.type,choice:i?null:1,passed:false,unanswered:i>0}));s.submit('app',q,items);
 assert.equal(P.round(s.read().topics.coordinates.practiceRound),true);assert.deepEqual(s.snapshot('').wrongIds,[q[0].id]);
 for(const key of ['second-wrong','third-wrong']){s.scope(key,[q[0]]);s.submit(key,[q[0]],[items[0]],{mode:'bank'});}
 const before=JSON.stringify(s.read().topics.coordinates);
 const review=(key,assisted=false)=>{s.scope(key,[q[0]]);if(assisted)s.help(key,q[0].id);s.submit(key,[q[0]],[{id:q[0].id,type:'choice',choice:q[0].answer,passed:true}],{mode:'review',roundId:key});};
 review('r1',true);review('r2');review('r2');assert.equal(s.snapshot('').wrongIds.length,1);review('r3');assert.equal(s.snapshot('').wrongIds.length,0);
 assert.equal(JSON.stringify(s.read().topics.coordinates),before,'review must not overwrite application evidence');
 assert.throws(()=>s.scope('r3',[q[1]]),/固定/);
 s.reset();assert.equal(s.read().topics.coordinates,undefined);assert.equal(s.read().topics.other.draft,'keep');
 assert.deepEqual(s.snapshot('').wrongIds,[]);assert.equal(s.snapshot('app').scope,undefined);
 assert.equal(s.read().sourcePractice['math-8a-04'].revision,B.revision,'reset keeps the old-client tombstone');
 assert.equal(s.read().pomodoro.other.keep,1);
});

test('two math application mistakes unlock solutions without counting hints, duplicate submissions, pending work or failed writes',async()=>{
 const dom=new JSDOM('<body/>',{url:'https://course.test/',runScripts:'outside-only'}),w=dom.window,st=storage(),bank=B.bank('math-8a-04');
 for(const [name,file] of Object.entries({GrowingHandwriting:'handwriting-core.js',GrowingApplicationPractice:'application-practice.js',GrowingMathSourceFigures:'math-source-figures.js',GrowingMathSourceAnswer:'math-source-answer.js'}))w[name]=require(dir+file);
 w.eval(await readFile(new URL(dir+'math-source-practice.js',import.meta.url),'utf8'));
 const s=S.create({storage:st,unit:'math-8a-04',bank,tools:T}),c=w.GrowingMathSourcePractice.create({storage:st,unit:'math-8a-04',session:s,bank,currentNode:()=> 'coordinates',onNavigate(){}}),id=q[0].id,wrong=q[0].options.map((_,i)=>i).filter(i=>i!==q[0].answer),row=()=>c.snapshot().questions.find(q=>q.id===id);
 try{
  c.actions.help(id);assert.equal(row().assisted,false,'zero mistakes exposes knowledge only');
  for(let index=0;index<3;index++){
   c.actions.answer(id,wrong[index%wrong.length]);await c.actions.submit();
   assert.equal(row().wrongCount,index+1);assert.equal(row().incorrect,true);
   const before=s.snapshot('').review.questions[id].attempts.length;c.actions.help(id);await c.actions.submit();
   assert.equal(row().wrongCount,index+1,'viewing help and resubmitting does not add a mistake');
   assert.equal(s.snapshot('').review.questions[id].attempts.length,before);
   assert.equal(row().assisted,index>=1,'knowledge-only hints do not mark assisted; two mistakes unlock the answer');
  }
  const restored=S.create({storage:st,unit:'math-8a-04',bank,tools:T});assert.equal(restored.snapshot('').review.questions[id].wrongCount,3);
  c.actions.open('wrong');assert.equal(row().wrongCount,3);assert.equal(row().incorrect,true);
  s.scope('pending',[q[0]]);s.submit('pending',[q[0]],[{id,type:'choice',passed:false,needsReview:true}],{mode:'bank'});assert.equal(row().wrongCount,3);
  const set=st.setItem,before=st.getItem(S.KEY);st.setItem=()=>{throw Error('quota');};
  assert.throws(()=>s.submit('pending',[q[0]],[{id,type:'choice',choice:wrong[0],passed:false}],{mode:'bank'}),/quota/);assert.equal(st.getItem(S.KEY),before);st.setItem=set;
  c.actions.answer(id,q[0].answer);await c.actions.submit();assert.equal(row().incorrect,false);assert.equal(row().wrongCount,3,'a later correct answer keeps the actual mistake count');
 }finally{c.destroy();w.close();}
});

test('math review tasks share the two-mistake gate while public bank help retains its rule',()=>{
 const st=storage(),s=S.create({storage:st,unit:'math-8a-04',bank:B.bank('math-8a-04'),tools:T}),id=q[0].id;
 for(const key of ['review:round:task','bank:all'])s.scope(key,[q[0]]);
 s.help('review:round:task',id);assert.equal(s.snapshot('review:round:task').scope.drafts[id]?.assisted,undefined);
 for(let i=1;i<=2;i++){
  const key='wrong-'+i;s.scope(key,[q[0]]);s.submit(key,[q[0]],[{id,type:'choice',choice:(q[0].answer+i)%4,passed:false}],{mode:'bank'});
  s.help('review:round:task',id);assert.equal(!!s.snapshot('review:round:task').scope.drafts[id]?.assisted,i===2);
  s.help('bank:all',id);assert.equal(s.snapshot('bank:all').scope.drafts[id]?.assisted,undefined);
 }
});

test('one valid written original counts once across the editor and classroom; pending and unanswered never unlock help',()=>{
 const st=storage(),bank=B.bank('math-8a-04'),s=S.create({storage:st,unit:'math-8a-04',bank,tools:T,now:()=>Date.parse('2026-12-02T06:02:00.000Z')}),question=bank.questions.find(q=>q.type==='solution'&&q.application),id=question.id,scope='review:round:written';
 s.scope(scope,[question]);
 const key='growing-handwriting-v1:12345678-1234-1234-1234-123456789abc',at='2026-12-02T06:00:00.000Z';
 const data=s.read();data.sourcePractice['math-8a-04'].review=R.applyAttempt(data.sourcePractice['math-8a-04'].review,id,{id:'original:'+key+':1:'+at,at:Date.parse(at),verdict:'incorrect',mode:'bank'});st.setItem(S.KEY,JSON.stringify(data));
 const item={id,type:'solution',key,revision:1,at,score:60,passed:false};
 s.submit(scope,[question],[item],{mode:'review',roundId:'one'});
 s.submit(scope,[question],[item],{mode:'review',roundId:'one'});
 assert.equal(s.snapshot(scope).review.questions[id].wrongCount,1);
 for(const pending of [{...item,revision:2,score:null,needsReview:true},{...item,revision:2,score:null,unanswered:true}])s.submit(scope,[question],[pending],{mode:'review',roundId:'one'});
 s.help(scope,id);assert.equal(s.snapshot(scope).review.questions[id].wrongCount,1);assert.equal(s.snapshot(scope).scope.drafts[id].assisted,undefined);
 s.submit(scope,[question],[{...item,revision:2,at:'2026-12-02T06:01:00.000Z'}],{mode:'review',roundId:'one'});
 s.help(scope,id);assert.equal(s.snapshot(scope).review.questions[id].wrongCount,2);assert.equal(s.snapshot(scope).scope.drafts[id].assisted,true);
});
test('unverified banks and failed writes cannot pretend to migrate or save an attempt',()=>{
 const st=storage(),bank=B.bank('math-8a-04');assert.throws(()=>S.create({storage:st,unit:'math-8a-04',bank:{...bank,questions:bank.questions.slice(1)},tools:T}),/6基础/);assert.equal(st.getItem(S.KEY),null);
 const s=S.create({storage:st,unit:'math-8a-04',bank,tools:T});s.scope('a',[q[0]]);const before=st.getItem(S.KEY);st.setItem=()=>{throw Error('quota');};assert.throws(()=>s.help('a',q[0].id),/quota/);assert.equal(st.getItem(S.KEY),before);
});

test('application allocation and extra bank are disjoint while wrong questions include both',async()=>{
 const dom=new JSDOM('<body/>',{url:'https://course.test/',runScripts:'outside-only'}),w=dom.window;
 for(const [name,file] of Object.entries({GrowingHandwriting:'handwriting-core.js',GrowingApplicationPractice:'application-practice.js',GrowingMathSourceFigures:'math-source-figures.js',GrowingMathSourceAnswer:'math-source-answer.js'}))w[name]=require(dir+file);
 w.eval(await readFile(new URL(dir+'math-source-practice.js',import.meta.url),'utf8'));
 try{for(const unit of Object.keys(B.units)){
  const st=storage(),bank=B.bank(unit),s=S.create({storage:st,unit,bank,tools:T});let node=bank.nodes[0];
  const c=w.GrowingMathSourcePractice.create({storage:st,unit,session:s,bank,currentNode:()=>node,onNavigate:()=>{}});
  try{
   const appIds=[];
   for(const topic of bank.nodes){node=topic;const snapshot=c.snapshot();assert.equal(snapshot.questions.length,10);appIds.push(...snapshot.questions.map(q=>q.id));}
   c.actions.open('bank');const extras=c.snapshot().questions;
   assert.equal(extras.length,bank.questions.length-40);assert.ok(extras.every(q=>!appIds.includes(q.id)));
   for(const topic of bank.nodes){c.actions.filter(topic,'basic');assert.ok(c.snapshot().questions.every(q=>q.topic===topic&&q.level==='basic'&&!q.application));}
   const wrong=[bank.questions.find(q=>q.application&&q.type==='choice'),extras.find(q=>q.type==='choice')];
   s.scope('wrong-fixture',wrong);s.submit('wrong-fixture',wrong,wrong.map(q=>({id:q.id,type:'choice',choice:(q.answer+1)%q.options.length,passed:false})),{mode:'bank'});
   c.actions.open('wrong');assert.deepEqual(new Set(c.snapshot().questions.map(q=>q.id)),new Set(wrong.map(q=>q.id)));
  }finally{c.destroy();}
 }}finally{w.close();}
});
test('source practice persists native fill drafts and grades the actual current vector original',async()=>{
 const dom=new JSDOM('<body/>',{url:'https://course.test/',runScripts:'outside-only'}),w=dom.window,st=w.localStorage;
 for(const [name,file] of Object.entries({GrowingHandwriting:'handwriting-core.js',GrowingApplicationPractice:'application-practice.js',GrowingMathSourceFigures:'math-source-figures.js',GrowingMathSourceAnswer:'math-source-answer.js'}))w[name]=require(dir+file);
 const bank=B.bank('math-8a-04'),s=S.create({storage:st,unit:'math-8a-04',bank,tools:T}),C=w.GrowingHandwriting;
 w.GrowingHandwritingAI={answerPages:async doc=>{assert.equal(doc.pages[0][0].points.length,2);assert.equal(doc.answerText,undefined);return ['test-page'];},request:async payload=>{assert.equal(payload.pages[0],'test-page');assert.ok(payload.reference.includes('参考答案'));return {score:100,parts:[20,30,30,20],feedback:'测试批改响应',needsReview:false,source:'handwriting',corrections:[],knowledge:[{nodeId:'coordinates',score:100,feedback:'测试'}]};}};
 w.eval(await readFile(new URL(dir+'math-source-practice.js',import.meta.url),'utf8'));
 const c=w.GrowingMathSourcePractice.create({storage:st,unit:'math-8a-04',session:s,bank,currentNode:()=> 'coordinates',onNavigate:()=>{}});
 try{
  c.actions.answer(q[0].id,q[0].answer);c.actions.answer(q[1].id,'2');assert.equal(c.snapshot().questions[1].text,'2');
  const written=q.find(x=>x.type==='solution');c.actions.handwriting(written.id);const key=s.snapshot('application:coordinates').scope.drafts[written.id].key,doc=JSON.parse(st.getItem(key));
  assert.equal(C.validate(doc),true);doc.pages=[[{tool:'pen',width:4,points:[[10,10,.5],[100,100,.5]]}]];C.change(doc);st.setItem(key,JSON.stringify(doc));
  await c.actions.submit();assert.match(c.snapshot().message,/已保存/);assert.equal(c.snapshot().score,3);assert.equal(P.round(s.read().topics.coordinates.practiceRound),true);assert.equal(c.snapshot().wrongCount,0);
  assert.equal(JSON.parse(st.getItem(key)).grades.length,1);assert.equal(JSON.parse(st.getItem(key)).pages[0][0].points.length,2);
  st.setItem=()=>{throw Error('quota');};
 }finally{c.destroy();w.close();}
});
