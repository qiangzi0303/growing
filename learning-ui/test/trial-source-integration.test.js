import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),dir='../../app/src/main/assets/web/app-design/';
const B=require(dir+'trial-source-bank.js'),S=require(dir+'math-source-session.js'),P=require(dir+'practice-progress.js'),A=require(dir+'application-practice.js'),E=require(dir+'diagnosis-engine.js'),T=require(dir+'course-tools.js');
test('trial replaces practice and diagnostic IDs including empty nodes; real counts drive scores',()=>{
 for(const [subject,unit] of [['math','math-8a-05'],['physics','physics-8a-01']]){
  const data=require(dir+subject+'-data.js'),chapter=data.chapters.find(c=>c.id===unit),bank=B.bank(unit),g=E.graph({...data,version:B.revision});
  for(const n of chapter.nodes){assert.deepEqual(A.questions(n,subject).map(q=>q.id),B.questions(n.id).map(q=>q.id));assert.ok(g.bank.get(n.id).every(q=>bank.questions.some(b=>b.id===q.id)));}
  const st=new JSDOM('',{url:'https://test.invalid'}).window.localStorage,s=S.create({storage:st,unit,bank,tools:T});
  for(const node of bank.nodes){const qs=B.questions(node);if(!qs.length){assert.equal(P.result({sourceRevision:B.revision}).passed,false);assert.equal(P.mastery({sourceRevision:B.revision}).application,0);continue;}
   s.scope(node,qs);const items=qs.map(q=>q.type==='choice'?{id:q.id,type:q.type,choice:q.answer,passed:true}:{id:q.id,type:q.type,unanswered:true,passed:false});s.submit(node,qs,items);
   const record=s.read().topics[node];assert.equal(P.round(record.practiceRound),true);assert.equal(P.result(record).total,qs.length);
   assert.equal(P.round({...record.practiceRound,items:record.practiceRound.items.slice(1)}),false);
  }
  let session=E.createAssessment(g,chapter.nodes.map(n=>n.id));const seen=new Set();
  while(E.inspect(g,session).next){const q=E.inspect(g,session).next.question;assert.ok(bank.questions.some(b=>b.id===q.id));assert.equal(seen.has(q.id),false);seen.add(q.id);session=E.answer(g,session,q.id,q.answer);}
  const credit=E.assessmentCredit(g,session);assert.ok(Object.values(credit).every(v=>v===1));assert.equal(session.limit,seen.size);
  for(const n of chapter.nodes.filter(n=>!g.bank.get(n.id).length)){assert.equal(credit[n.id],undefined);assert.throws(()=>E.createAssessment(g,[n.id]),/暂无/);}
 }
});
test('actual physics controller saves and restores fill/choice drafts, and creates physics originals',async()=>{
 const dom=new JSDOM('<body/>',{url:'https://test.invalid/physics-course.html?chapter=physics-8a-01',runScripts:'outside-only'}),w=dom.window;
 for(const [name,file] of Object.entries({GrowingPhysics:'physics-data.js',GrowingMath:'math-data.js',GrowingCourseTools:'course-tools.js',GrowingPracticeProgress:'practice-progress.js',GrowingApplicationPractice:'application-practice.js',GrowingHandwriting:'handwriting-core.js',GrowingTrialSourceBank:'trial-source-bank.js',GrowingMathSourceSession:'math-source-session.js',GrowingMathSourceFigures:'math-source-figures.js',GrowingMathSourceAnswer:'math-source-answer.js',GrowingMathFeedback:'math-feedback.js',GrowingCoursePomodoroPlan:'course-pomodoro-plan.js'}))w[name]=require(dir+file);
 w.GrowingPhysicsFigure=()=>'';w.GrowingCourseSpeech={create:()=>({stop(){},play(){}})};w.UnitRewards={register(){},update(){}};
 for(const file of ['math-source-practice.js','student-math-course.js'])w.eval(await readFile(new URL(dir+file,import.meta.url),'utf8'));
 const c=w.GrowingStudentMathCourse.create({subject:'physics',params:new URLSearchParams({chapter:'physics-8a-01'}),storage:w.localStorage,onNavigate:()=>{}});
 try{assert.equal(c.snapshot().sourceEnabled,true);const sp=c.sourcePractice;assert.ok(sp);
  const node=B.bank('physics-8a-01').nodes.find(n=>B.questions(n).some(q=>q.type==='choice'));c.actions.choose?.(node);
  sp.actions.open('bank');const choice=sp.snapshot().questions.find(q=>q.type==='choice');sp.actions.answer(choice.id,choice.answer);await sp.actions.submit();assert.equal(sp.snapshot().questions.find(q=>q.id===choice.id).result.passed,true);
  const written=sp.snapshot().questions.find(q=>q.type==='solution');sp.actions.handwriting(written.id);const key=sp.snapshot().questions.find(q=>q.id===written.id).key,doc=JSON.parse(w.localStorage.getItem(key));assert.equal(doc.subject,'physics');assert.equal(doc.bankRevision,B.revision);assert.equal(doc.sourceQuestionId,written.id);assert.equal(w.localStorage.getItem('growing-math-lessons-v1'),null);
 }finally{c.destroy();w.close();}
});
