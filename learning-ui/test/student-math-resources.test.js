import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const base=new URL('../../app/src/main/assets/web/app-design/',import.meta.url);
import learningClient from '../../scripts/learning-test-client.cjs';
test('parallel paper submission captures actual objective answers with reviewed unit mapping',async()=>{
 const s=await setup(),client=learningClient();s.w.GrowingLearning=client.learning;
 try{s.c.actions.answer(1,'C');await s.c.actions.submit();await s.c.actions.submit();assert.equal(client.events().length,1);const e=client.events()[0];assert.equal(e.unitId,'math-8a-01');assert.equal(e.contentId,'midterm-parallel-20261029:1');assert.equal(e.verdict,'correct');assert.equal(e.answer,'C');}finally{s.c.destroy();}
});
test('paper answer exposure stays assisted through editing, reload and restart',async()=>{
 const s=await setup(),client=learningClient();s.w.GrowingLearning=client.learning;
 try{await s.c.actions.submit();assert.equal(client.events().length,0);assert.equal(s.c.snapshot().questions.find(q=>q.n===1).answerHtml,'C');s.c.actions.answer(1,'C');await s.c.actions.submit();assert.equal(client.events()[0].assisted,true);
  const saved=s.writes.at(-1),restored=await setup(saved),next=learningClient();restored.w.GrowingLearning=next.learning;
  try{restored.c.actions.restart();restored.c.actions.answer(1,'C');await restored.c.actions.submit();assert.equal(next.events()[0].assisted,true);}finally{restored.c.destroy();}
 }finally{s.c.destroy();}
});
test('objective evidence is persisted before asynchronous solution grading and survives leaving',async()=>{
 const s=await setup(JSON.stringify({version:1,answers:{1:'C'},scores:{},writing:{16:[[{tool:'pen',points:[[1,2]]}]]}})),client=learningClient();s.w.GrowingLearning=client.learning;
 let finish;s.w.GrowingHandwritingAI.request=()=>new Promise(resolve=>finish=resolve);
 const pending=s.c.actions.submit();await new Promise(resolve=>setTimeout(resolve,5));
 try{assert.equal(client.events().length,1);assert.equal(client.events()[0].assisted,false);assert.equal(client.events()[0].answer,'C');}finally{s.c.destroy();finish({score:100,needsReview:false,feedback:'late'});await pending;}
 assert.equal(client.events().length,1);
});
async function setup(saved,active=()=>{}){const data=new Map(saved?[[`growing-paper-draft-v1:midterm-parallel-20261029`,saved]]:[]),writes=[];const w={window:null,URLSearchParams,Date,setTimeout,clearTimeout,setInterval:()=>0,clearInterval(){},AbortController,console};w.window=w;vm.createContext(w);for(const f of ['handwriting-core.js','paper-photo-uploads.js','math-exam-practice-data.js','math-exam-practice-links.js','student-math-resources.js'])vm.runInContext(await readFile(new URL(f,base),'utf8'),w);w.GrowingMathFormat={html:s=>s,solutionHtml:s=>s};w.GrowingHandwritingAI={details:()=>'',pageImage:()=> 'image',request:async()=>({score:100,needsReview:false,feedback:'正确'})};const c=w.GrowingStudentMathResources.create({params:new URLSearchParams(),page:'math-exam-practice',storage:{get length(){return data.size},key:i=>[...data.keys()][i],getItem:k=>data.get(k)||null,setItem(k,v){data.set(k,v);writes.push(v);}},active});return {c,w,data,writes};}
test('paper keeps original answer key and restores draft without rewriting on open',async()=>{const raw=JSON.stringify({version:1,answers:{1:'C'},writing:{16:[[{tool:'pen',points:[[10,20]]}]]},scores:{},submitted:false,startedAt:Date.now()});const s=await setup(raw);assert.equal(s.c.snapshot().questions.length,23);assert.equal(s.c.snapshot().answers[1],'C');assert.equal(s.writes.length,0);s.c.actions.answer(9,'x≠4');await s.c.actions.submit();assert.equal(s.c.snapshot().objective,6);assert.equal(JSON.parse(s.writes.at(-1)).writing[16][0][0].points[0][0],10);s.c.destroy();});
test('corrupt paper is never overwritten and revoked account cannot save',async()=>{const s=await setup('{bad');assert.equal(s.c.snapshot().blocked,true);s.c.actions.answer(1,'C');await s.c.actions.submit();assert.equal(s.writes.length,0);s.c.destroy();let ok=true;const t=await setup(null,()=>{if(!ok)throw Error('账号已切换');});ok=false;assert.throws(()=>t.c.actions.answer(1,'C'),/账号/);assert.equal(t.writes.length,0);t.c.destroy();});
test('editing invalidates old score and late grading cannot write after destroy',async()=>{const s=await setup(JSON.stringify({version:1,answers:{},scores:{},writing:{16:[[{tool:'pen',points:[[1,2]]}]]}}));let resolve;s.w.GrowingHandwritingAI.request=()=>new Promise(r=>resolve=r);const pending=s.c.actions.submit();await new Promise(r=>setTimeout(r,5));const count=s.writes.length;s.c.destroy();resolve({score:100,needsReview:false,feedback:'late'});await pending;assert.equal(s.writes.length,count);});
test('archive preserves reviewed source IDs, filters and saved grade identity without record writes',async()=>{
 const s=await setup();s.c.destroy();for(const f of ['math-wrong-questions-transcribed.js','math-wrong-questions-data.js','math-midterm-20261029.js','math-wrong-question-links.js'])vm.runInContext(await readFile(new URL(f,base),'utf8'),s.w);
 const calls=[],id=s.w.GrowingMathWrongQuestions.questions[0].id;s.w.GrowingQuestionAttempts={context:async()=>({studentId:'student-a',api:async(path,options)=>{calls.push({path,options});if(path.includes('attempt-stats'))return [{questionId:id,wrongCount:3}];if(path.includes('unit-wrong'))return {question:{id:'saved-q',paperId:'saved-paper'},paper:{title:'Original',pages:[],questions:[{id:'saved-q'}]}};return {question:{id:'saved-q',number:'1',grades:[{id:'immutable-grade',kind:'initial',result:{feedback:'Saved'}}]},followups:[]};}})};
 let opened;s.w.GrowingStudentPhotoReview={create:()=>({snapshot:()=>({visible:true,question:{id:'saved-q'},locked:false}),subscribe:()=>()=>{},open:async q=>{opened=q;},close(){},beforeLeave(){},dispose(){}})};const c=s.w.GrowingStudentMathResources.create({page:'math-wrong-questions',params:new URLSearchParams(),storage:{}});await new Promise(r=>setTimeout(r,5));assert.equal(c.snapshot().questions.length,76);c.actions.filter('repeat',true);assert.equal(c.snapshot().questions.length,1);assert.equal(c.snapshot().questions[0].id,id);assert.match(c.snapshot().questions[0].links[0].href,/math-course\.html\?chapter=math-8a-01&node=/);await c.actions.history(id);assert.equal(opened.id,'saved-q');assert.equal(opened.paperId,'saved-paper');assert.equal(JSON.parse(calls.find(v=>v.path.includes('unit-wrong')).options.body).questionId,id);c.actions.closeHistory();assert.equal(c.snapshot().openId,'');assert.equal(s.writes.length,0);c.destroy();
});
test('malformed original strokes cannot leak invalid arrays into Vue and remain untouched',async()=>{const raw=JSON.stringify({version:1,answers:{},scores:{},writing:{16:'invalid'}}),s=await setup(raw);assert.equal(s.c.snapshot().blocked,true);assert.deepEqual(Object.keys(s.c.snapshot().writing),[]);assert.equal(s.data.values().next().value,raw);s.c.destroy();});

test('paper submission acknowledges only a saved result and reports grading failure',async()=>{
 const s=await setup();assert.equal(await s.c.actions.submit(),true);s.c.destroy();
 const t=await setup(JSON.stringify({version:1,answers:{},scores:{},writing:{16:[[{tool:'pen',points:[[1,2]]}]]}}));
 t.w.GrowingHandwritingAI.request=async()=>{throw Error('离线');};
 assert.equal(await t.c.actions.submit(),false);assert.match(t.c.snapshot().status,/离线/);t.c.destroy();
 const u=await setup();u.c.destroy();const c=u.w.GrowingStudentMathResources.create({page:'math-exam-practice',storage:{getItem:()=>null,setItem(){throw Error('空间不足');},length:0}});
 assert.equal(await c.actions.submit(),false);assert.match(c.snapshot().status,/保存失败/);c.destroy();
});

test('paper photos take priority over legacy ink, preserve repeated uploads and survive restart',async()=>{
 const s=await setup(JSON.stringify({version:1,answers:{},scores:{},writing:{16:[[{tool:'pen',points:[[1,2]]}]]}}));
 let sequence=0;s.w.crypto={randomUUID:()=>`12345678-1234-1234-1234-123456789ab${++sequence}`};s.w.URL={createObjectURL:()=> 'blob:photo',revokeObjectURL(){}};s.w.Image=class{naturalWidth=100;naturalHeight=100;decode(){return Promise.resolve();}};s.w.document={createElement:()=>({getContext:()=>({fillRect(){},drawImage(){}}),toDataURL:()=> 'data:image/jpeg;base64,/9j/AAAA'})};
 const file={type:'image/jpeg',size:10};await s.c.actions.upload(16,file);const first=s.c.snapshot().questions.find(q=>q.n===16).photo.key;await s.c.actions.upload(16,file);
 let q=s.c.snapshot().questions.find(q=>q.n===16);assert.equal(q.uploads.length,2);assert.notEqual(q.photo.key,first);assert.equal(s.c.actions.writing,undefined);
 let calls=0;s.w.GrowingHandwritingAI.request=async request=>{calls++;assert.equal(request.pages[0],'data:image/jpeg;base64,/9j/AAAA');return {score:100,needsReview:false,feedback:'照片批改'};};await s.c.actions.submit();q=s.c.snapshot().questions.find(q=>q.n===16);assert.equal(q.grade.feedback,'照片批改');assert.equal(q.uploads.find(row=>row.key===q.photo.key).grade.feedback,'照片批改');assert.equal(calls,1);
 s.c.actions.restart();q=s.c.snapshot().questions.find(q=>q.n===16);assert.equal(q.photo,null);assert.equal(q.uploads.length,2);assert.equal(s.c.snapshot().writing[16].length,1);await s.c.actions.submit();assert.equal(calls,1);
 s.c.actions.selectPhoto(16,first);assert.equal(s.c.snapshot().questions.find(q=>q.n===16).photo.key,first);s.c.destroy();
});
