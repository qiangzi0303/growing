import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/english-daily-unit6.json' with {type:'json'};
import units from '../src/english-daily-units.json' with {type:'json'};
import builder from '../../scripts/build-english-daily.cjs';
import {createEnglishDailyPractice,englishGrader,englishResult,validEnglishSet,ENGLISH_DAILY_KEY,sectionValues,englishDailyKey,englishDailyUnits} from '../src/english-daily-practice.js';
import {LIMIT,GRACE} from '../src/math-daily-practice.js';
function fixture(extra={}){
 let time=Date.parse('2026-12-08T08:00:00+08:00'),fail=false,live=true;
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem(k,v){if(fail)throw Error('disk full');map.set(k,v);}};
 const context={unitId:'english-8a-06',storage,now:()=>time,active:()=>live,request:async()=>{throw Error('unavailable');},...extra};
 const model=createEnglishDailyPractice(context);
 return {model,context,map,advance:t=>time+=t,fail:v=>fail=v,logout:()=>live=false};
}
function answerAll(m,edit=(v)=>v){for(const q of m.snapshot().questions)m.answer(q.id,JSON.stringify(q.items.map((i,n)=>edit(i.accepted[0],q,n))));}
test('configured sections stay within Unit 6, have 10/4/2/4 items and do not expose dictation answers',()=>{
 for(const qs of data.sets){assert.ok(validEnglishSet(qs));const later=qs.slice(1).map(q=>q.prompt+' '+q.items.map(i=>i.options?.join(' ')||'').join(' ')).join(' ');for(const i of qs[0].items)assert.ok(!new RegExp('\\b'+i.answer+'\\b','i').test(later));}
 assert.throws(()=>createEnglishDailyPractice({unitId:'english-8b-01'}));
});
test('new sets reproduce selected bank records with complete sources, independent parts and no spelling leaks',()=>{
 assert.deepEqual(JSON.parse(JSON.stringify(builder.generate())),units);
 for(const [unitId,c] of Object.entries(units)){
  assert.equal(englishDailyUnits[unitId],c.title);
  const used=new Set();
  for(const qs of c.sets){
   assert.ok(validEnglishSet(qs),unitId);
   assert.ok(qs[3].passage);
   for(const q of qs){assert.equal(q.unitId,unitId);assert.ok(!used.has(q.prompt));used.add(q.prompt);}
   for(const i of qs.slice(1).flatMap(q=>q.items)){assert.equal(i.unitId,unitId);assert.ok(i.sourceQuestionId);assert.ok(i.sourceId);assert.ok(i.bankRevision);assert.ok(i.explanation);}
   const later=qs.slice(1).map(q=>q.prompt).join(' ');
   for(const i of qs[0].items)assert.ok(!new RegExp('\\b'+i.answer.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i').test(later),unitId+':'+i.answer);
  }
 }
});
test('all configured units isolate drafts and scores, retain old Unit 6 keys and only regenerate unused sets',async()=>{
 const f=fixture();f.model.start();answerAll(f.model);await f.model.submit();const old=f.map.get(ENGLISH_DAILY_KEY);
 for(const [unitId,c] of Object.entries(units)){
  const context={...f.context,unitId},m=createEnglishDailyPractice(context);assert.equal(m.snapshot().attempt,null);m.start();
  const q=m.snapshot().questions[0];m.answer(q.id,JSON.stringify(q.items.map(i=>i.answer)));
  const restored=createEnglishDailyPractice(context);assert.equal(sectionValues(q,restored.snapshot().attempt.answers[q.id].value)[0],q.items[0].answer);
  await restored.submit();assert.equal(restored.snapshot().attempt.score,2);assert.equal(restored.snapshot().marker,'bad');
  for(let n=1;n<c.sets.length;n++){assert.equal(await restored.regenerate(),true);assert.deepEqual(restored.snapshot().questions,c.sets[n]);assert.equal(restored.snapshot().attempt.status,'ready');restored.start();await restored.submit();}
  assert.equal(await restored.regenerate(),false);assert.match(restored.snapshot().error,/用完/);
  assert.equal(JSON.parse(f.map.get(englishDailyKey(unitId))).attempts.length,c.sets.length);
  const full=fixture({unitId});full.model.start();answerAll(full.model);await full.model.submit();assert.equal(full.model.snapshot().attempt.score,10,unitId);
  assert.equal(f.map.get(ENGLISH_DAILY_KEY),old);
 }
});
test('free expression grading receives the active unit and only its pending items',async()=>{
 let input;
 const f=fixture({unitId:'english-8a-07',request:async({task,format})=>{assert.equal(format,'json_object');input=JSON.parse(task.slice(task.indexOf('\n')+1));return {items:input.items.map(i=>({id:i.id,score:1,needsReview:false,feedback:'表达正确'}))};}});
 f.model.start();answerAll(f.model,(v,q,n)=>q.kind==='expression'&&n===0?'an equivalent expression':v);await f.model.submit();
 assert.equal(input.unitId,'english-8a-07');assert.equal(input.unit,'Unit 7 The natural world');assert.equal(input.items.length,1);assert.equal(f.model.snapshot().attempt.score,10);
});
test('full set scores locally, locks answers and restores independent history without touching mastery',async()=>{
 const f=fixture();f.map.set('growing-english-course-v1:english-8a-06','existing');assert.ok(f.model.start());answerAll(f.model);await f.model.submit();
 assert.equal(f.model.snapshot().attempt.score,10);assert.equal(f.model.snapshot().marker,'good');assert.equal(f.model.snapshot().canRegenerate,false);
 assert.equal(f.model.answer(f.model.snapshot().questions[0].id,'[]'),false);
 const restored=createEnglishDailyPractice(f.context);assert.equal(restored.snapshot().attempt.score,10);assert.equal(f.map.get('growing-english-course-v1:english-8a-06'),'existing');
});
test('individual word and grammar errors earn partial section points',async()=>{
 const f=fixture();f.model.start();answerAll(f.model,(v,q,n)=>n===0&&['words','grammar'].includes(q.kind)?'wrong':v);await f.model.submit();
 const s=f.model.snapshot();assert.equal(s.attempt.score,9.3);assert.equal(s.attempt.results[s.questions[0].id].score,1.8);assert.equal(s.marker,'bad');
});
test('expression and reading requests overlap without mixing their item results',async()=>{
 const finish=[];
 const f=fixture({request:({task})=>new Promise(resolve=>{
  const {items}=JSON.parse(task.split('\n').at(-1));
  finish.push(()=>resolve({items:items.map(i=>({id:i.id,score:1,needsReview:false,feedback:'正确'}))}));
 })});
 f.model.start();answerAll(f.model,(v,q,n)=>q.items[n].kind==='text'?'Another wording':v);
 const job=f.model.submit();assert.equal(finish.length,2);
 finish[1]();finish[0]();await job;
 assert.equal(f.model.snapshot().attempt.score,10);
});
test('AI failure remains pending and retries only incomplete answers',async()=>{
 let calls=0,available=false;
 const f=fixture({request:async({task,format})=>{assert.equal(format,'json_object');calls++;if(!available)throw Error('offline');const input=JSON.parse(task.slice(task.indexOf('\n')+1));return JSON.stringify({items:input.items.map(i=>({id:i.id,score:.5,needsReview:false,feedback:'信息部分正确'}))});}});
 f.model.start();answerAll(f.model,(v,q,n)=>q.kind==='expression'&&n===0?'Another valid sentence.':v);await f.model.submit();
 let s=f.model.snapshot();assert.equal(s.attempt.status,'submitted');assert.equal(s.marker,null);assert.equal(s.canRegenerate,false);assert.equal(calls,1);
 available=true;await f.model.retry();s=f.model.snapshot();assert.equal(s.attempt.score,9.5);assert.equal(calls,2);
});
test('unexpected AI ids, missing items, review and illegal scores never become wrong answers',async()=>{
 const q=data.sets[0][2],signal=new AbortController().signal;
 for(const response of [{items:[]},{items:[{id:'foreign',score:1,needsReview:false,feedback:'ok'}]},{items:[{id:q.items[0].id,score:3,needsReview:false,feedback:'ok'}]},{items:[{id:q.items[0].id,score:1,needsReview:true,feedback:'不确定'}]}]){
  const grade=englishGrader(async()=>JSON.stringify(response));const r=englishResult(q,await grade(q,{value:JSON.stringify(['unknown',q.items[1].answer])},signal));assert.equal(r.pending,true);assert.equal(r.items[1].score,1);
 }
});
test('15 minute warning and 20 minute submission survive reload and tab absence',async()=>{
 const f=fixture();f.model.start();const q=f.model.snapshot().questions[0];f.model.answer(q.id,JSON.stringify(q.items.map(i=>i.answer)));f.advance(LIMIT);f.model.tick();assert.equal(f.model.snapshot().warning,true);
 const restored=createEnglishDailyPractice(f.context);assert.equal(restored.snapshot().elapsed,LIMIT);f.advance(GRACE);restored.tick();await restored.retry();assert.equal(restored.snapshot().attempt.status,'graded');assert.equal(restored.snapshot().attempt.score,2);assert.equal(restored.snapshot().attempt.automatic,true);
});
test('low-score regeneration keeps snapshots, starts paused, and reports exhaustion',async()=>{
 const f=fixture();f.model.start();await f.model.submit();const old=f.model.snapshot().attempt.id;assert.equal(f.model.snapshot().canRegenerate,true);
 assert.equal(await f.model.regenerate(),true);let s=f.model.snapshot();assert.equal(s.attempt.status,'ready');assert.equal(s.elapsed,0);assert.equal(s.history.length,1);assert.equal(s.attempt.parentAttemptId,old);
 const restored=createEnglishDailyPractice(f.context);assert.deepEqual(restored.snapshot().questions,s.questions);restored.history(old);assert.equal(restored.snapshot().canRegenerate,false);restored.today();restored.start();await restored.submit();assert.equal(await restored.regenerate(),false);assert.match(restored.snapshot().error,/用完/);assert.equal(restored.snapshot().attempt.status,'graded');
});
test('exactly six points cannot regenerate',async()=>{
 const f=fixture();f.model.start();answerAll(f.model,(v,q)=>['words','grammar'].includes(q.kind)?'':v);await f.model.submit();assert.equal(f.model.snapshot().attempt.score,6);assert.equal(f.model.snapshot().canRegenerate,false);
});
test('storage failure retains drafts; concurrent pages and account changes do not overwrite',()=>{
 const f=fixture();f.model.start();const q=f.model.snapshot().questions[0];f.fail(true);f.model.answer(q.id,JSON.stringify(q.items.map(()=> 'draft')));assert.equal(f.model.snapshot().dirty,true);assert.equal(sectionValues(q,f.model.snapshot().attempt.answers[q.id].value)[0],'draft');f.fail(false);assert.equal(f.model.save(),true);
 const other=createEnglishDailyPractice(f.context);f.model.answer(q.id,JSON.stringify(q.items.map(()=> 'new')));const latest=f.map.get(ENGLISH_DAILY_KEY);other.answer(q.id,JSON.stringify(q.items.map(()=> 'stale')));assert.equal(other.snapshot().blocked,true);assert.equal(f.map.get(ENGLISH_DAILY_KEY),latest);f.logout();assert.equal(f.model.answer(q.id,'[]'),false);
});
test('corrupt stored section cannot be silently replaced',()=>{
 const f=fixture();f.model.start();const saved=JSON.parse(f.map.get(ENGLISH_DAILY_KEY));saved.attempts[0].questions[0].items=[];const raw=JSON.stringify(saved);f.map.set(ENGLISH_DAILY_KEY,raw);const restored=createEnglishDailyPractice(f.context);assert.equal(restored.snapshot().blocked,true);assert.equal(restored.start(),false);assert.equal(f.map.get(ENGLISH_DAILY_KEY),raw);
});
