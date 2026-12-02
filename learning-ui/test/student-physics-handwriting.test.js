import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const base=new URL('../../app/src/main/assets/web/app-design/',import.meta.url);
async function setup({query='',saved={},request,active=()=>{},writeError=()=>false,unit='math-8a-01',source=false,subject='math'}={}){
 const data=new Map(Object.entries(saved)),writes=[];
 const w={window:null,URLSearchParams,crypto:{randomUUID},console,setTimeout,clearTimeout,AbortController,Image:class{},history:{replaceState(){}},document:{hidden:false,addEventListener(){},removeEventListener(){}},addEventListener(){},removeEventListener(){}};w.window=w;vm.createContext(w);
 for(const f of ['curriculum.js','handwriting-core.js','fraction-paper-tasks.js','handwriting-tasks.js','practice-math-upper.js','practice-math-lower.js','practice-physics.js',...(source?['math-source-bank.js','math-source-review.js','trial-source-bank.js']:[]),'application-practice.js','student-handwriting.js'])vm.runInContext(await readFile(new URL(f,base),'utf8'),w);
 w.GrowingHandwriting.draw=()=>{};
 w.GrowingHandwritingAI={pageImage:async()=> 'actual-page-image',answerPages:async doc=>doc.subject==='english'&&Object.hasOwn(doc,'answerText')?['typed-page:'+doc.answerText]:doc.pages.map(()=>'actual-page-image'),request:request||(async()=>({score:100,parts:[20,30,30,20],feedback:'正确',needsReview:false})),details:()=>''};
 const storage={get length(){return data.size;},key:i=>[...data.keys()][i],getItem:key=>data.get(key)??null,setItem(key,value){if(writeError())throw Error('storage full');writes.push(key);data.set(key,value);}};
 const controller=w.GrowingStudentHandwriting.create({params:new URLSearchParams('subject='+subject+'&unit='+unit+'&'+query),storage,active});
 return {w,data,writes,storage,controller};
}
const key='growing-handwriting-v1:12345678-1234-1234-1234-123456789abc';

function writeStroke(c){
 c.actions.attachCanvas({getBoundingClientRect:()=>({left:0,top:0,width:400,height:550}),setPointerCapture(){}});
 const e={pointerId:1,pointerType:'pen',button:0,clientX:20,clientY:25,pressure:.8,preventDefault(){}};
 c.actions.pointerDown(e);c.actions.pointerMove({...e,clientX:30});c.actions.pointerEnd(e);
}

const subject='physics',unit='physics-8a-02';
async function taskFixture(){const f=await setup({subject,unit});const task=f.w.GrowingApplicationPractice.tasks(subject,unit)[0];f.controller.destroy();return {f,task};}
test('physics blank and eraser-only originals are not answers; ink persists with two-error application gate',async()=>{
 const {task}=await taskFixture();let calls=0;const f=await setup({subject,unit,query:'practice='+task.id,request:async()=>{calls++;}}),c=f.controller;
 try{assert.equal(c.snapshot().answerUnlockCount,2);await c.actions.grade();assert.equal(calls,0);c.actions.setTool('eraser');writeStroke(c);await c.actions.grade();assert.equal(calls,0);assert.equal(c.snapshot().records.length,0);c.actions.setTool('pen');writeStroke(c);assert.equal(c.snapshot().records.length,1);const doc=JSON.parse(f.data.get(c.snapshot().key));assert.ok(f.w.GrowingHandwriting.hasAnswer(doc));c.actions.setPrompt('changed');assert.equal(c.snapshot().prompt,task.prompt);const r=await setup({subject,unit,query:'practice='+task.id+'&id='+c.snapshot().key.split(':')[1],saved:Object.fromEntries(f.data)});assert.equal(r.controller.snapshot().hasOriginal,true);r.controller.destroy();}finally{c.destroy();}
});
for(const mode of ['bank','application'])test('physics original scope '+mode+' resists URL gate bypass and repeated grading',async()=>{
 const unit='physics-8a-01',seed=await setup({subject,unit,source:true}),task=seed.w.GrowingApplicationPractice.tasks(subject,unit)[0],C=seed.w.GrowingHandwriting,doc=C.create(subject,unit,task.prompt),scope=mode+':'+task.nodeId,lessonKey='growing-physics-lessons-v1';Object.assign(doc,{sourceQuestionId:task.id,bankRevision:task.question.bankRevision,practiceAttempt:scope});doc.pages[0].push({tool:'pen',width:4,points:[[10,10,.5]]});
 const lesson={sourcePractice:{[unit]:{revision:task.question.bankRevision,review:{version:1,questions:{}},scopes:{[scope]:{ids:[task.id],drafts:{[task.id]:{key}}}}}}};let review=false;
 const f=await setup({subject,unit,source:true,query:'practice='+task.id+'&id='+key.split(':')[1]+'&sourceView=application',saved:{[key]:JSON.stringify(doc),[lessonKey]:JSON.stringify(lesson)},request:async()=>({score:70,parts:[20,20,20,10],feedback:'反馈',source:'handwriting',needsReview:review,corrections:[],knowledge:task.nodes.map(nodeId=>({nodeId,score:70,feedback:'反馈'}))})}),c=f.controller;
 try{const gate=mode==='bank'?3:2;assert.equal(c.snapshot().answerUnlockCount,gate);for(let count=1;count<=3;count++){if(count>1)writeStroke(c);assert.equal(await c.actions.grade(),true);assert.equal(c.snapshot().questionReview.wrongCount,count);await c.actions.grade();c.actions.save();assert.equal(c.snapshot().questionReview.wrongCount,count);c.actions.questionHelp();const saved=JSON.parse(f.data.get(lessonKey)).sourcePractice[unit];assert.equal(!!saved.scopes[scope].drafts[task.id].assisted,count>=gate);}review=true;writeStroke(c);await c.actions.grade();assert.equal(c.snapshot().questionReview.wrongCount,3);}finally{c.destroy();}
});
test('physics dynamic handwriting verifies real subject/unit/source context and delegates grading to classroom',async()=>{
 const {f:seed,task}=await taskFixture(),C=seed.w.GrowingHandwriting,uuid=key.split(':')[1],doc=C.create(subject,unit,task.prompt);doc.practiceSource=uuid+':2:3';const context={subject,unitId:unit,practice:task.id,question:{id:task.id,topic:task.nodes[0],type:'solution',prompt:task.prompt,sourceKey:doc.practiceSource}},contextKey='growing-handwriting-question-v1:'+uuid,saved={[key]:JSON.stringify(doc),[contextKey]:JSON.stringify(context)},query='practice='+task.id+'&id='+uuid+'&context='+uuid;
 const f=await setup({subject,unit,query,saved});try{assert.equal(f.controller.snapshot().cloudPractice,true);writeStroke(f.controller);assert.equal(await f.controller.actions.grade(),false);}finally{f.controller.destroy();}
 for(const bad of [{...context,subject:'math'},{...context,unitId:'physics-8a-01'},{...context,question:{...context.question,sourceKey:'other'}}]){const f=await setup({subject,unit,query,saved:{...saved,[contextKey]:JSON.stringify(bad)}});try{assert.equal(f.controller.snapshot().kind,'error');assert.equal(f.writes.length,0);}finally{f.controller.destroy();}}
});
