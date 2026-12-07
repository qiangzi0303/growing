import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const learningClient=require('../../scripts/learning-test-client.cjs');

test('a saved valid handwritten/typed grade produces one event; failed storage waits for retry',async()=>{
 let fail=false;const f=await setup({subject:'english',unit:'english-8a-07',query:'prompt=Compare+seasons',writeError:()=>fail,request:async()=>{fail=true;return {score:100,parts:[25,20,35,20],feedback:'核验完成',needsReview:false};}}),client=learningClient();f.w.GrowingLearning=client.learning;
 try{f.controller.actions.setAnswerText('Spring is warm.');await f.controller.actions.grade();assert.equal(client.events().length,0);assert.equal(f.controller.snapshot().saveFailure,true);fail=false;assert.equal(f.controller.actions.save(),true);assert.equal(client.events().length,1);assert.equal(client.events()[0].answer,'Spring is warm.');assert.equal(client.events()[0].verdict,'correct');f.controller.actions.save();assert.equal(client.events().length,1);}finally{f.controller.destroy();}
});
const base=new URL('../../app/src/main/assets/web/app-design/',import.meta.url);
async function setup({query='',saved={},request,active=()=>{},writeError=()=>false,unit='math-8a-01',source=false,subject='math'}={}){
 const data=new Map(Object.entries(saved)),writes=[];
 const w={window:null,URLSearchParams,crypto:{randomUUID},console,setTimeout,clearTimeout,AbortController,Image:class{},history:{replaceState(){}},document:{hidden:false,addEventListener(){},removeEventListener(){}},addEventListener(){},removeEventListener(){}};w.window=w;vm.createContext(w);
 for(const f of ['curriculum.js','handwriting-core.js','fraction-paper-tasks.js','handwriting-tasks.js','practice-math-upper.js','practice-math-lower.js','practice-physics.js',...(source?['math-source-bank.js','math-source-review.js']:[]),'application-practice.js','student-handwriting.js'])vm.runInContext(await readFile(new URL(f,base),'utf8'),w);
 w.GrowingHandwriting.draw=()=>{};
 w.GrowingHandwritingAI={pageImage:async()=> 'actual-page-image',answerPages:async doc=>doc.subject==='english'&&Object.hasOwn(doc,'answerText')?['typed-page:'+doc.answerText]:doc.pages.map(()=>'actual-page-image'),request:request||(async()=>({score:100,parts:[20,30,30,20],feedback:'正确',needsReview:false})),details:()=>''};
 const storage={get length(){return data.size;},key:i=>[...data.keys()][i],getItem:key=>data.get(key)??null,setItem(key,value){if(writeError())throw Error('storage full');writes.push(key);data.set(key,value);}};
 const controller=w.GrowingStudentHandwriting.create({params:new URLSearchParams('subject='+subject+'&unit='+unit+'&'+query),storage,active});
 return {w,data,writes,storage,controller};
}
const key='growing-handwriting-v1:12345678-1234-1234-1234-123456789abc';

test('English typed drafts restore paragraphs, remove old ink and invalidate old grading',async()=>{
 const seed=await setup({subject:'english',unit:'english-8a-07'}),C=seed.w.GrowingHandwriting;seed.controller.destroy();
 const doc=C.create('english','english-8a-07','Compare two seasons.');
 doc.pages[0].push({tool:'pen',width:4,points:[[20,30,.5]]});
 doc.grades.push({revision:doc.revision,at:new Date().toISOString(),score:100,parts:[25,20,35,20],feedback:'Old answer',needsReview:false});
 const f=await setup({subject:'english',unit:'english-8a-07',query:'id='+key.split(':')[1],saved:{[key]:JSON.stringify(doc)}}),c=f.controller;
 try{
  const text='Spring is warm in my hometown.\n\nAutumn is cooler in Beijing.';
  c.actions.setAnswerText(text);assert.equal(c.snapshot().answerText,text);assert.equal(c.snapshot().grades[0].current,false);assert.equal(c.actions.save(),true);
  const saved=JSON.parse(f.data.get(key));assert.equal(saved.answerText,text);assert.deepEqual(saved.pages,[[]]);assert.equal(saved.grades.length,1);assert.ok(C.validate(saved));assert.equal(c.snapshot().records.length,1);
  const restored=await setup({subject:'english',unit:'english-8a-07',query:'id='+key.split(':')[1],saved:Object.fromEntries(f.data)});
  try{assert.equal(restored.controller.snapshot().answerText,text);assert.equal(restored.controller.snapshot().hasOriginal,false);}finally{restored.controller.destroy();}
  c.actions.setAnswerText('');c.actions.save();let requested=false;f.w.GrowingHandwritingAI.request=async()=>{requested=true;};await c.actions.grade();assert.equal(requested,false);assert.match(c.snapshot().status,/输入答案/);assert.equal(JSON.parse(f.data.get(key)).pages[0].length,0);
 }finally{c.destroy();}
});

test('English grading sends the current typed answer and saves its result before reporting success',async()=>{
 let received;
 const f=await setup({subject:'english',unit:'english-8a-07',query:'prompt=Compare+seasons',request:async data=>{received=data;return {score:100,parts:[25,20,35,20],feedback:'Typed answer reviewed',needsReview:false};}}),c=f.controller;
 try{
  const text='In spring, flowers grow.\nIn autumn, the leaves turn yellow.';c.actions.setAnswerText(text);
  assert.equal(await c.actions.grade(),true);assert.equal(received.studentText,text);assert.equal(received.pages.length,1);assert.equal(received.pages[0],'typed-page:'+text);
  assert.equal(JSON.parse(f.data.get(c.snapshot().key)).grades.length,1);assert.equal(c.snapshot().unsaved,false);
 }finally{c.destroy();}
});

test('English typing survives failed saves and cannot overwrite an unrelated task',async()=>{
 let fail=false;const f=await setup({subject:'english',unit:'english-8a-07',writeError:()=>fail}),c=f.controller;
 try{
  const originalKey=c.snapshot().key;fail=true;c.actions.setAnswerText('My answer stays here.');assert.equal(c.actions.save(),false);c.actions.chooseTask('custom');
  assert.equal(c.snapshot().key,originalKey);assert.equal(c.snapshot().answerText,'My answer stays here.');assert.equal(c.snapshot().unsaved,true);assert.equal(c.snapshot().saveFailure,true);assert.match(c.snapshot().saveStatus,/尚未保存/);
  fail=false;assert.equal(c.actions.save(),true);assert.equal(c.snapshot().saveFailure,false);assert.equal(JSON.parse(f.data.get(originalKey)).answerText,'My answer stays here.');
 }finally{c.destroy();}
});

function writeStroke(c){
 c.actions.attachCanvas({getBoundingClientRect:()=>({left:0,top:0,width:400,height:550}),setPointerCapture(){}});
 const e={pointerId:1,pointerType:'pen',button:0,clientX:20,clientY:25,pressure:.8,preventDefault(){}};
 c.actions.pointerDown(e);c.actions.pointerMove({...e,clientX:30});c.actions.pointerEnd(e);
}

for(const subject of ['math','physics'])test(subject+' clear removes every page, photo and redo, persists and preserves history',async()=>{
 const unit=subject==='math'?'math-8a-01':'physics-8a-02',seed=await setup({subject,unit});
 const task=seed.w.GrowingApplicationPractice.tasks(subject,unit).find(t=>!t.question?.bankRevision),C=seed.w.GrowingHandwriting,doc=C.create(subject,unit,task.prompt);seed.controller.destroy();
 const ink={tool:'pen',width:4,points:[[20,30,.5]]};doc.pages=[[ink],[ink]];
 doc.photos=['data:image/jpeg;base64,/9j/'+'A'.repeat(120),null];
 doc.grades=[{revision:0,at:new Date().toISOString(),score:100,parts:[20,30,30,20],feedback:'Previous grade',needsReview:false}];
 assert.ok(C.validate(doc));
 const raw=JSON.stringify(doc),otherKey=key.replace('12345678','22345678'),query='practice='+task.id+'&id='+key.split(':')[1];
 const f=await setup({subject,unit,query,saved:{[key]:raw,[otherKey]:raw}}),c=f.controller;
 try{
  c.actions.turn(1);c.actions.undo();assert.equal(c.snapshot().canRedo,true);
  assert.equal(c.actions.clear(),true);const saved=JSON.parse(f.data.get(key));
  assert.deepEqual(saved.pages,[[]]);assert.equal(saved.photos,undefined);assert.equal(saved.prompt,doc.prompt);
  assert.deepEqual(saved.grades,doc.grades);assert.equal(c.snapshot().grades[0].current,false);assert.equal(saved.recognition,null);
  assert.equal(c.snapshot().page,0);assert.equal(c.snapshot().pageCount,1);assert.equal(c.snapshot().canRedo,false);assert.equal(c.snapshot().hasOriginal,false);
  c.actions.redo();c.actions.undo();assert.deepEqual(JSON.parse(f.data.get(key)).pages,[[]]);assert.equal(f.data.get(otherKey),raw);
  const restored=await setup({subject,unit,query,saved:Object.fromEntries(f.data)});
  try{assert.equal(restored.controller.snapshot().hasOriginal,false);assert.equal(restored.controller.snapshot().pageCount,1);}finally{restored.controller.destroy();}
 }finally{c.destroy();}
});

test('clear respects active strokes, grading, revoked sessions and read-only originals',async()=>{
 let revoked=false,finish;
 const f=await setup({query:'practice=perp-bisector-application-9',active:()=>{if(revoked)throw Error('revoked');},request:()=>new Promise(r=>finish=r)}),c=f.controller;
 try{
  writeStroke(c);const id=c.snapshot().key;
  const e={pointerId:2,pointerType:'pen',button:0,clientX:20,clientY:25,pressure:.8,preventDefault(){}};
  c.actions.pointerDown(e);const before=f.data.get(id);c.actions.clear();assert.equal(f.data.get(id),before);c.actions.pointerEnd(e);
  revoked=true;assert.throws(()=>c.actions.clear(),/revoked/);assert.equal(c.snapshot().hasOriginal,true);revoked=false;
  const grading=c.actions.grade();await new Promise(r=>setTimeout(r,0));const during=f.data.get(id);c.actions.clear();assert.equal(f.data.get(id),during);
  finish({score:100,parts:[20,30,30,20],feedback:'Previous grade',needsReview:false});await grading;
  const ro=await setup({query:'id='+id.split(':')[1],saved:{[id]:f.data.get(id)}});
  try{const original=ro.data.get(id);ro.controller.actions.clear();assert.equal(ro.data.get(id),original);assert.equal(ro.writes.length,0);}finally{ro.controller.destroy();}
  c.destroy();const closed=f.data.get(id);c.actions.clear();assert.equal(f.data.get(id),closed);
 }finally{c.destroy();}
});

test('failed clear save keeps the empty draft visible and supports retry',async()=>{
 let fail=false;const f=await setup({query:'practice=perp-bisector-application-9',writeError:()=>fail}),c=f.controller;
 try{
  writeStroke(c);const id=c.snapshot().key,original=f.data.get(id);fail=true;
  assert.equal(c.actions.clear(),false);assert.equal(c.snapshot().hasOriginal,false);assert.equal(c.snapshot().unsaved,true);assert.equal(c.snapshot().saveFailure,true);assert.equal(f.data.get(id),original);
  fail=false;assert.equal(c.actions.save(),true);assert.deepEqual(JSON.parse(f.data.get(id)).pages,[[]]);assert.equal(c.snapshot().saveFailure,false);
 }finally{c.destroy();}
});

test('ordinary math application ink saves, restores, undoes and preserves its task return',async()=>{
 const practice='perp-bisector-application-9',s=await setup({query:'practice='+practice+'&plan=round-plan&task=round-task'}),c=s.controller;
 try{
  const m=c.snapshot();assert.equal(m.title,'数学手写答案');assert.match(m.backHref,/plan=round-plan&task=round-task/);
  writeStroke(c);assert.equal(JSON.parse(s.data.get(m.key)).pages[0].length,1);
  c.actions.undo();assert.equal(JSON.parse(s.data.get(m.key)).pages[0].length,0);
  c.actions.redo();assert.equal(JSON.parse(s.data.get(m.key)).pages[0].length,1);
  c.actions.addPage();assert.equal(c.snapshot().pageCount,2);
  const restored=await setup({query:'practice='+practice+'&id='+m.key.split(':')[1],saved:Object.fromEntries(s.data)});
  try{assert.equal(restored.controller.snapshot().pageCount,2);assert.equal(restored.controller.snapshot().hasOriginal,true);assert.equal(restored.controller.snapshot().prompt,m.prompt);}finally{restored.controller.destroy();}
 }finally{c.destroy();}
});

test('dynamic math questions retain their source and refuse mismatched contexts or original records',async()=>{
 const seed=await setup(),C=seed.w.GrowingHandwriting;seed.controller.destroy();
 const uuid=key.split(':')[1],practice='perp-bisector-application-9',prompt='已核对的拍照解答题',doc=C.create('math','math-8a-01',prompt);doc.practiceSource=uuid+':2:3';
 const context={subject:'math',unitId:'math-8a-01',practice,question:{id:practice,topic:'perp-bisector',type:'solution',prompt,sourceKey:doc.practiceSource,diagram:'<svg></svg>'}},contextKey='growing-handwriting-question-v1:'+uuid;
 const saved={[key]:JSON.stringify(doc),[contextKey]:JSON.stringify(context)},query='practice='+practice+'&id='+uuid+'&context='+uuid;
 const s=await setup({query,saved,request:async()=>assert.fail('dynamic questions must be graded by the classroom')});
 try{
  assert.equal(s.controller.snapshot().cloudPractice,true);assert.equal(s.controller.snapshot().prompt,prompt);
  writeStroke(s.controller);assert.equal(JSON.parse(s.data.get(key)).practiceSource,doc.practiceSource);
  assert.equal(await s.controller.actions.grade(),false);assert.match(s.controller.snapshot().status,/返回课堂/);
  const foreign=C.create('math','math-8a-01',prompt);foreign.practiceSource=uuid+':1:1';const otherKey=key.replace('12345678','22345678');s.data.set(otherKey,JSON.stringify(foreign));
  s.controller.actions.openRecord(otherKey);assert.equal(s.controller.snapshot().key,key);
  const restored=await setup({query,saved:Object.fromEntries(s.data)});
  try{assert.equal(restored.controller.snapshot().hasOriginal,true);assert.equal(restored.controller.snapshot().cloudPractice,true);}finally{restored.controller.destroy();}
 }finally{s.controller.destroy();}
 for(const bad of [{...context,unitId:'math-8b-07'},{...context,question:{...context.question,sourceKey:'other:1:1'}},{...context,question:{...context.question,topic:'coordinates'}}]){
  const f=await setup({query,saved:{...saved,[contextKey]:JSON.stringify(bad)}});
  try{assert.equal(f.controller.snapshot().kind,'error');assert.equal(f.writes.length,0);}finally{f.controller.destroy();}
 }
});

test('ordinary physics application originals support editable handwriting',async()=>{
 const subject='physics',unit='physics-8a-02',seed=await setup({subject,unit}),task=seed.w.GrowingApplicationPractice.tasks(subject,unit)[0];seed.controller.destroy();
 const s=await setup({subject,unit,query:'practice='+task.id});
 try{
  writeStroke(s.controller);assert.equal(JSON.parse(s.data.get(s.controller.snapshot().key)).pages[0].length,1);
  s.controller.actions.addPage();assert.equal(s.controller.snapshot().pageCount,2);
 }finally{s.controller.destroy();}
});

test('application writing returns to the exact question with its unchanged prompt',async()=>{
 const id='perp-bisector-application-9',s=await setup({query:'practice='+id});
 const state=s.controller.snapshot(),task=s.w.GrowingApplicationPractice.tasks('math','math-8a-01').find(t=>t.id===id);
 assert.equal(state.prompt,task.prompt);assert.equal(state.backHref,'math-course.html?chapter=math-8a-01&node=perp-bisector&practice=1#question-'+id);
 s.controller.destroy();
});
test('existing original restores without writes and corrupt originals remain protected',async()=>{
 const empty=await setup();const core=empty.w.GrowingHandwriting;empty.controller.destroy();const doc=core.create('math','math-8a-01','existing original');doc.pages[0].push({tool:'pen',width:4,points:[[10,20,.4]]});
 const s=await setup({query:'id='+key.split(':')[1],saved:{[key]:JSON.stringify(doc)}});
 assert.equal(s.controller.snapshot().prompt,'existing original');assert.equal(s.writes.length,0);s.controller.destroy();
 const broken=await setup({query:'id='+key.split(':')[1],saved:{[key]:'invalid'}});assert.equal(broken.controller.snapshot().blocked,true);broken.controller.actions.setPrompt('must not overwrite');assert.equal(broken.data.get(key),'invalid');assert.equal(broken.writes.length,0);broken.controller.destroy();
});
test('historical multi-page originals preserve pressure and remain read-only',async()=>{
 const initial=await setup(),doc=initial.w.GrowingHandwriting.create('math','math-8a-01','historical question');initial.controller.destroy();
 doc.pages=[[{tool:'pen',width:4,points:[[40,50,.8],[60,50,.8]]}],[{tool:'pen',width:2,points:[[20,30,.4]]}]];
 const raw=JSON.stringify(doc),s=await setup({query:'id='+key.split(':')[1],saved:{[key]:raw}}),c=s.controller;
 const canvas={getBoundingClientRect:()=>({left:0,top:0,width:400,height:550}),setPointerCapture(){}};c.actions.attachCanvas(canvas);
 const event={pointerId:1,pointerType:'pen',button:0,clientX:20,clientY:25,pressure:.8,preventDefault(){}};
 c.actions.pointerDown(event);c.actions.pointerMove({...event,clientX:30});c.actions.pointerEnd(event);
 c.actions.undo();c.actions.redo();c.actions.addPage();assert.equal(c.snapshot().pageCount,2);c.actions.turn(1);assert.equal(c.snapshot().page,1);c.actions.turn(0);assert.equal(c.snapshot().page,0);
 assert.equal(s.data.get(key),raw);assert.equal(s.writes.length,0);assert.ok(s.w.GrowingHandwriting.validate(JSON.parse(s.data.get(key))));c.destroy();
});
test('save failure retains the visible draft and prevents task switching',async()=>{
 const s=await setup(),c=s.controller,original=c.snapshot().key;
 s.w.GrowingHandwriting.validate=()=>false;c.actions.setPrompt('unsaved question');c.actions.chooseTask('custom');
 assert.equal(c.snapshot().key,original);assert.equal(c.snapshot().prompt,'unsaved question');assert.match(c.snapshot().saveStatus,/尚未保存/);c.destroy();
});
test('leaving a session aborts grading and cannot save a late AI response',async()=>{
 const initial=await setup(),doc=initial.w.GrowingHandwriting.create('math','math-8a-01','complete question');initial.controller.destroy();doc.pages[0].push({tool:'pen',width:4,points:[[5,5,.5]]});
 let finish;const s=await setup({query:'id='+key.split(':')[1],saved:{[key]:JSON.stringify(doc)},request:()=>new Promise(r=>finish=r)}),c=s.controller;
 const job=c.actions.grade();await new Promise(r=>setTimeout(r,0));c.destroy();const count=s.writes.length;
 finish({score:100,parts:[20,30,30,20],feedback:'late',needsReview:false});await job;assert.equal(s.writes.length,count);assert.equal(JSON.parse(s.data.get(c.snapshot().key)).grades.length,0);
});
test('invalid application task displays an error and creates no unrelated original',async()=>{
 const s=await setup({query:'practice=unknown'});assert.equal(s.controller.snapshot().kind,'error');assert.equal(s.writes.length,0);s.controller.destroy();
});

test('grading only reports completion after its result is saved',async()=>{
 const initial=await setup(),doc=initial.w.GrowingHandwriting.create('math','math-8a-01','complete question');initial.controller.destroy();
 doc.pages[0].push({tool:'pen',width:4,points:[[5,5,.5]]});
 let fail=false;
 const s=await setup({query:'id='+key.split(':')[1],saved:{[key]:JSON.stringify(doc)},writeError:()=>fail,request:async()=>{fail=true;return {score:100,parts:[20,30,30,20],feedback:'正确',needsReview:false};}});
 try{
  assert.equal(await s.controller.actions.grade(),false);
  assert.equal(s.controller.snapshot().unsaved,true);
  assert.match(s.controller.snapshot().status,/未保存/);
  assert.equal(JSON.parse(s.data.get(key)).grades.length,0);
  assert.equal(s.controller.snapshot().grades.length,1,'pending result remains available for save retry');
  fail=false;assert.equal(s.controller.actions.save(),true);
  assert.equal(s.controller.snapshot().unsaved,false);
  assert.equal(JSON.parse(s.data.get(key)).grades.length,1);
 }finally{s.controller.destroy();}
});

test('math bank handwriting unlocks after two wrong originals and one correct original, preserving history on reload',async()=>{
 const unit='math-8a-04',initial=await setup({unit,source:true}),bank=initial.w.GrowingMathSourceBank.bank(unit),q=bank.questions.find(q=>q.type==='solution'&&q.application),task=initial.w.GrowingApplicationPractice.tasks('math',unit).find(t=>t.id===q.id),doc=initial.w.GrowingHandwriting.create('math',unit,task.prompt),scope='bank:'+q.topic,lessonKey='growing-math-lessons-v1';initial.controller.destroy();
 Object.assign(doc,{practiceAttempt:scope,bankRevision:bank.revision,sourceQuestionId:q.id});doc.pages[0].push({tool:'pen',width:4,points:[[5,5,.5]]});
 const lesson={version:1,topics:{},sourcePractice:{[unit]:{revision:bank.revision,review:{version:1,questions:{}},scopes:{[scope]:{ids:[q.id],drafts:{[q.id]:{key}}}}}}};
 let score=70;
 const options={unit,source:true,query:'practice='+q.id+'&id='+key.split(':')[1]};
 const f=await setup({...options,saved:{[key]:JSON.stringify(doc),[lessonKey]:JSON.stringify(lesson)},request:async()=>({score,parts:score===70?[20,20,20,10]:[20,30,30,20],feedback:'批改反馈',source:'handwriting',needsReview:false,corrections:[],knowledge:[{nodeId:q.topic,score,feedback:'知识点反馈'}]})}),c=f.controller;
 try{
  for(let i=0;i<2;i++){
   if(i)writeStroke(c);
   await new Promise(r=>setTimeout(r,3));assert.equal(await c.actions.grade(),true);
   assert.equal(c.snapshot().questionReview.answerUnlocked,false);c.actions.questionHelp();
  }
  assert.equal(c.snapshot().questionReview.wrongCount,2);
  assert.equal(!!JSON.parse(f.data.get(lessonKey)).sourcePractice[unit].scopes[scope].drafts[q.id].assisted,false);
  score=100;writeStroke(c);await new Promise(r=>setTimeout(r,3));assert.equal(await c.actions.grade(),true);
  assert.equal(c.snapshot().questionReview.answerUnlocked,true);assert.equal(c.snapshot().questionReview.wrongCount,2);
  assert.equal(c.actions.questionHelp(),true);c.actions.save();
  const row=JSON.parse(f.data.get(lessonKey)).sourcePractice[unit];assert.equal(row.review.questions[q.id].attempts.length,3);assert.equal(row.scopes[scope].drafts[q.id].assisted,true);
  const restored=await setup({...options,saved:Object.fromEntries(f.data)});
  try{assert.equal(restored.controller.snapshot().questionReview.answerUnlocked,true);assert.equal(restored.controller.snapshot().questionReview.wrongCount,2);}finally{restored.controller.destroy();}
  const prior=JSON.parse(f.data.get(key)),review=JSON.stringify(JSON.parse(f.data.get(lessonKey)).sourcePractice[unit].review);
  assert.equal(c.actions.clear(),true);const cleared=JSON.parse(f.data.get(key));
  for(const field of ['practiceAttempt','bankRevision','sourceQuestionId','prompt'])assert.equal(cleared[field],prior[field]);
  assert.deepEqual(cleared.grades,prior.grades);assert.ok(c.snapshot().grades.every(g=>!g.current));
  const after=JSON.parse(f.data.get(lessonKey)).sourcePractice[unit];assert.equal(after.scopes[scope].drafts[q.id].result,null);assert.equal(JSON.stringify(after.review),review);
 }finally{c.destroy();}
});

for(const scopeMode of ['application','review','bank'])test('native written '+scopeMode+' questions use their saved scope for hints and never recount saved grades',async()=>{
 const unit='math-8a-04',initial=await setup({unit,source:true}),bank=initial.w.GrowingMathSourceBank.bank(unit),q=bank.questions.find(q=>q.type==='solution'&&q.application),task=initial.w.GrowingApplicationPractice.tasks('math',unit).find(t=>t.id===q.id),doc=initial.w.GrowingHandwriting.create('math',unit,task.prompt),scope=scopeMode+':'+q.topic,threshold=scopeMode==='bank'?3:2,lessonKey='growing-math-lessons-v1';initial.controller.destroy();
 Object.assign(doc,{practiceAttempt:scope,bankRevision:bank.revision,sourceQuestionId:q.id});doc.pages[0].push({tool:'pen',width:4,points:[[5,5,.5]]});
 const lesson={version:1,topics:{},sourcePractice:{
  [unit]:{revision:bank.revision,review:{version:1,questions:{}},scopes:{[scope]:{ids:[q.id],drafts:{[q.id]:{key}}}}}
 }};
 let score=70;
 const f=await setup({unit,source:true,query:'practice='+q.id+'&id='+key.split(':')[1]+'&sourceView='+(scopeMode==='bank'?'application':'bank'),saved:{[key]:JSON.stringify(doc),[lessonKey]:JSON.stringify(lesson)},request:async()=>({score,parts:score===70?[20,20,20,10]:[20,30,30,20],feedback:'批改反馈',source:'handwriting',needsReview:false,corrections:[],knowledge:[{nodeId:q.topic,score,feedback:'知识点反馈'}]})}),c=f.controller;
 try{
  assert.equal(c.snapshot().answerUnlockCount,threshold,'saved original scope wins over URL view');
  for(const count of [1,2,3]){
   if(count>1)writeStroke(c);
   await new Promise(r=>setTimeout(r,3));assert.equal(await c.actions.grade(),true);
   assert.equal(c.snapshot().questionReview.wrongCount,count);assert.equal(c.snapshot().questionReview.incorrect,true);
   assert.equal(c.actions.questionHelp(),true);assert.equal(c.actions.save(),true);
   const saved=JSON.parse(f.data.get(lessonKey)).sourcePractice[unit];assert.equal(saved.review.questions[q.id].wrongCount,count);assert.equal(!!saved.scopes[scope].drafts[q.id].assisted,count>=threshold);
  }
  const S=require('../../app/src/main/assets/web/app-design/math-source-session.js'),B=require('../../app/src/main/assets/web/app-design/math-source-bank.js'),session=S.create({storage:f.storage,unit,bank:B.bank(unit)}),grade=JSON.parse(f.data.get(key)).grades.at(-1);
  session.submit(scope,[q],[{id:q.id,type:'solution',key,revision:doc.revision,at:grade.at,score:70,passed:false}],{mode:'bank'});
  assert.equal(session.snapshot(scope).review.questions[q.id].wrongCount,3,'returning to source practice does not count the original twice');
  score=100;await new Promise(r=>setTimeout(r,3));assert.equal(await c.actions.grade(),true);assert.equal(c.snapshot().questionReview.incorrect,false);assert.equal(c.snapshot().questionReview.wrongCount,3);assert.equal(JSON.parse(f.data.get(key)).grades.length,4,'historical grading remains intact');
 }finally{c.destroy();}
});
