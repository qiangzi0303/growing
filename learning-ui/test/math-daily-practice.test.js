import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createDailyPractice,dailyQuestions,dailyStorageKey,browserGrade,scoreResult,DAILY_KEY,LIMIT,GRACE} from '../src/math-daily-practice.js';
import {selectDailyQuestions,sourceFingerprint} from '../src/math-daily-selection.js';
const require=createRequire(import.meta.url);
const bank=require('../../app/src/main/assets/web/app-design/trial-source-bank.js').bank('math-8a-04')||require('../../app/src/main/assets/web/app-design/math-source-bank.js').bank('math-8a-04');
const questions=dailyQuestions(bank);
const figures=require('../../app/src/main/assets/web/app-design/math-source-figures.js');
const nextCoordinateQuestions=(attempts,options)=>selectDailyQuestions(bank,attempts,{...options,figure:q=>figures.render(q)});
function fixture(options={}){
 let time=Date.parse('2026-12-08T08:00:00+08:00'),calls=0,live=true,fail=false;
 const map=new Map(),storage={getItem:k=>map.get(k)||null,setItem(k,v){if(fail)throw Error('disk full');map.set(k,v);}};
 const config={storage,questions,now:()=>time,active:()=>live,grade:async()=>{calls++;return {score:100,needsReview:false,feedback:'正确'};},...options};
 const model=createDailyPractice(config);
 return {model,config,map,setTime:v=>time=v,advance:v=>time+=v,calls:()=>calls,logout:()=>live=false,fail:v=>fail=v};
}
const doc={pages:[[{tool:'pen',width:3,points:[[10,10,.5],[20,20,.5]]}]],revision:1};
test('node and unit instances keep independent drafts, deadlines and tomatoes across reloads',async()=>{
 const a=fixture({unitId:'math-8a-01',nodeId:'tri-lines'});
 const bConfig={...a.config,unitId:'math-8a-01',nodeId:'tri-angle'},b=createDailyPractice(bConfig);
 const cConfig={...a.config,unitId:'math-8a-02',nodeId:'tri-lines'},c=createDailyPractice(cConfig);
 a.model.start();a.model.answer(questions[1].id,'node A');a.advance(60000);
 b.start();b.answer(questions[1].id,'node B');c.start();c.answer(questions[1].id,'unit C');
 assert.notEqual(a.model.snapshot().attempt.id,c.snapshot().attempt.id);assert.equal(a.map.size,3);
 a.advance(LIMIT+GRACE-60000);a.model.tick();b.tick();await a.model.retry();
 assert.equal(a.model.snapshot().attempt.status,'graded');assert.equal(a.model.snapshot().marker,'bad');
 assert.equal(b.snapshot().attempt.status,'running');assert.equal(b.snapshot().marker,null);
 assert.equal(b.snapshot().attempt.answers[questions[1].id].value,'node B');
 const deadline=c.snapshot().attempt.startedAt+LIMIT+GRACE;c.destroy();a.advance(30000);
 const restored=createDailyPractice(cConfig);assert.equal(restored.snapshot().attempt.startedAt+LIMIT+GRACE,deadline);assert.equal(restored.snapshot().elapsed,LIMIT+GRACE-30000);
 assert.equal(restored.snapshot().attempt.answers[questions[1].id].value,'unit C');
 a.advance(30000);restored.tick();await restored.retry();assert.equal(restored.snapshot().attempt.automatic,true);assert.equal(restored.snapshot().elapsed,LIMIT+GRACE);
 assert.equal(a.map.has(DAILY_KEY),false);assert.equal(dailyStorageKey(),DAILY_KEY);
});
test('empty or incomplete configurations cannot start; persisted running snapshots remain recoverable',()=>{
 for(const qs of [[],questions.slice(0,3),[questions[0],...questions.slice(0,3)]]){
  const f=fixture({questions:qs});assert.equal(f.model.snapshot().canStart,false);assert.match(f.model.snapshot().error,/配置完整/);assert.equal(f.model.start(),false);assert.equal(f.map.size,0);
 }
 const f=fixture();f.model.start();fill(f.model);f.advance(12000);
 const legacy=JSON.parse(f.map.get(DAILY_KEY));for(const a of legacy.attempts){delete a.subject;delete a.unitId;delete a.nodeId;}f.map.set(DAILY_KEY,JSON.stringify(legacy));
 const restored=createDailyPractice({...f.config,questions:[],configurationError:'当前题库暂缺基础填空题'});
 assert.equal(restored.snapshot().attempt.id,'2026-12-08:coordinates');assert.equal(restored.snapshot().elapsed,12000);assert.equal(restored.snapshot().questions.length,4);assert.equal(restored.snapshot().error,'');
 assert.deepEqual(restored.snapshot().attempt.answers,legacy.attempts[0].answers);
});
test('latest-round tomato is independent of selected history and clears while retry is ready',async()=>{
 const f=fixture({regenerateQuestions:nextCoordinateQuestions});f.model.start();await f.model.submit();const old=f.model.snapshot().attempt.id;
 assert.equal(f.model.snapshot().marker,'bad');await f.model.regenerate();assert.equal(f.model.snapshot().marker,null);
 f.model.history(old);assert.equal(f.model.snapshot().attempt.marker,'bad');assert.equal(f.model.snapshot().marker,null);
 f.model.today();f.model.start();const qs=f.model.snapshot().questions;
 f.model.answer(qs[0].id,qs[0].answer);f.model.answer(qs[1].id,qs[1].answer);for(const q of qs.slice(2))f.model.document(q.id,doc);
 await f.model.submit();assert.equal(f.model.snapshot().marker,'good');f.model.history(old);assert.equal(f.model.snapshot().marker,'good');
});
test('foreign node records and malformed envelopes are blocked without overwriting storage',()=>{
 const f=fixture({unitId:'math-8a-01',nodeId:'tri-lines'});f.model.start();
 const key=dailyStorageKey('math-8a-01','tri-lines'),before=f.map.get(key);
 const foreign=createDailyPractice({...f.config,nodeId:'tri-angle',key});assert.equal(foreign.snapshot().blocked,true);assert.equal(foreign.start(),false);assert.equal(f.map.get(key),before);
 for(const value of ['null','{"version":1,"attempts":{}}']){f.map.set(key,value);const m=createDailyPractice(f.config);assert.equal(m.snapshot().blocked,true);m.tick();assert.equal(f.map.get(key),value);}
});
test('choices and matching fills need no network or handwriting service',async()=>{
 const grade=browserGrade({}),signal=new AbortController().signal;
 const [choice,blank]=questions;
 assert.equal((await grade(choice,{value:choice.answer},signal)).score,100);
 assert.equal((await grade(choice,{value:(choice.answer+1)%choice.options.length},signal)).score,0);
 assert.equal((await grade(blank,{value:' 20 '},signal)).score,100);
 await assert.rejects(grade({...blank,answer:'3.00'},{value:'3'},signal),/服务尚未加载/);
 await assert.rejects(grade({...blank,answer:'1m'},{value:'1M'},signal),/服务尚未加载/);
});
test('math grading uses target node context and current revision; wrong originals never reach AI',async()=>{
 const C=require('../../app/src/main/assets/web/app-design/handwriting-core.js'),requests=[];
 const W={GrowingHandwriting:C,document:{createElement:()=>({getContext:()=>({clearRect(){},save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},getImageData:()=>({data:[0,0,0,255]})})})},GrowingHandwritingAI:{answerPages:async d=>['revision:'+d.revision],textPages:t=>[t],request:async p=>{requests.push(p);return {score:50};}}};
 const context={subject:'math',unitId:'math-8a-01',nodeId:'tri-lines'},grade=browserGrade(W,context),signal=new AbortController().signal;
 const q={...questions[2],prompt:'求三角形中线长。',answer:'3',rubric:'结果1分，步骤1分'};
 const original=C.create('math',context.unitId,q.prompt);original.pages[0].push(...doc.pages[0]);C.change(original);
 await grade(q,{doc:original},signal);assert.equal(requests[0].unitId,context.unitId);assert.deepEqual(requests[0].nodeIds,[context.nodeId]);assert.deepEqual(requests[0].pages,['revision:'+original.revision]);assert.match(requests[0].reference,/结果1分，步骤1分/);
 await assert.rejects(grade(q,{doc:{...original,prompt:'另一个节点的题目'}},signal),/当前题目不一致/);
 await assert.rejects(grade(q,{doc:{...original,unitId:'math-8a-02'}},signal),/所属学科或单元/);
 assert.equal(requests.length,1);
 const pilotGrade=browserGrade(W),pilot=C.create('math','math-8a-04',questions[2].prompt);pilot.pages[0].push(...doc.pages[0]);await pilotGrade(questions[2],{doc:pilot},signal);assert.deepEqual(requests[1].nodeIds,['coordinates']);
});
function fill(m){m.answer(questions[0].id,1);m.answer(questions[1].id,'20');m.document(questions[2].id,doc);m.document(questions[3].id,doc);}
test('pilot uses visible verified bank sources with three basics and one improvement',()=>{
 assert.equal(questions.length,4);assert.deepEqual(questions.map(q=>q.type),['choice','fill','solution','solution']);
 assert.deepEqual(questions.map(q=>q.points),[2,2,2,4]);assert.deepEqual(questions.map(q=>q.level),['basic','basic','basic','improved']);
 for(const q of questions){const source=bank.questions.find(x=>x.id===q.sourceQuestionId);assert.equal(source.application,false);assert.ok(source.source.title);}
 assert.match(questions[2].prompt,/\(1\)/);assert.doesNotMatch(questions[2].prompt,/\(2\)/);assert.equal(questions[2].answer,'3');
 assert.equal(questions[0].answer,1);assert.equal(questions[1].answer,'20');
 assert.equal(2*(-2),-4);assert.equal(2*3-1,5);assert.equal(2*( -2.5+3)-1,0);
});
test('start is explicit; same-day set and drafts survive reload',()=>{
 const f=fixture();assert.equal(f.model.snapshot().attempt,null);f.model.start();fill(f.model);f.advance(5000);
 const restored=createDailyPractice(f.config);assert.equal(restored.snapshot().elapsed,5000);assert.equal(restored.snapshot().attempt.answers[questions[1].id].value,'20');
 assert.equal(restored.start(),false);assert.equal(restored.snapshot().attempt.questions[0].id,questions[0].id);
});
test('15-minute warning persists after acknowledgment; 20-minute submission includes active stroke',async()=>{
 let m;const f=fixture({beforeSubmit:()=>m.document(questions[2].id,doc)});m=f.model;m.start();
 f.advance(LIMIT-1);m.tick();assert.equal(m.snapshot().warning,false);f.advance(1);m.tick();assert.equal(m.snapshot().warning,true);
 m.acknowledge();assert.equal(createDailyPractice(f.config).snapshot().warning,false);
 f.advance(GRACE);m.tick();await m.retry();assert.equal(m.snapshot().attempt.status,'graded');assert.ok(m.snapshot().attempt.answers[questions[2].id].doc);
 assert.equal(m.snapshot().elapsed,LIMIT+GRACE);assert.equal(m.snapshot().attempt.automatic,true);assert.equal(m.snapshot().attempt.score,2);
});
test('late refresh locks answers at deadline, without adding AI waiting time',async()=>{
 const f=fixture();f.model.start();fill(f.model);f.advance(LIMIT+GRACE+600000);
 const m=createDailyPractice(f.config);assert.equal(m.answer(questions[1].id,'99'),false);await m.retry();
 assert.equal(m.snapshot().attempt.answers[questions[1].id].value,'20');assert.equal(m.snapshot().elapsed,LIMIT+GRACE);
 assert.equal(m.snapshot().attempt.marker,'good');assert.equal(m.snapshot().attempt.overtime,true);
});
test('one submission, all-correct tomato and no edits after submission',async()=>{
 const f=fixture();f.model.start();fill(f.model);f.advance(12000);await Promise.all([f.model.submit(),f.model.submit()]);
 assert.equal(f.calls(),4);assert.equal(f.model.snapshot().attempt.score,10);assert.equal(f.model.snapshot().attempt.marker,'good');
 assert.equal(f.model.answer(questions[1].id,'0'),false);f.advance(900000);assert.equal(f.model.snapshot().elapsed,12000);
 await f.model.submit();assert.equal(f.calls(),4);
});
test('no answers are zero; no invented AI result',async()=>{
 const f=fixture();f.model.start();await f.model.submit();assert.equal(f.calls(),0);assert.equal(f.model.snapshot().attempt.marker,'bad');assert.equal(f.model.snapshot().attempt.score,0);
});
test('failed AI retries only pending items and preserves frozen original',async()=>{
 let fail=true,calls=[];
 const f=fixture({grade:async(q,a)=>{calls.push(q.id);if(q.id===questions[2].id&&fail)throw Error('offline');return {score:100,needsReview:false,feedback:'正确'};}});
 f.model.start();fill(f.model);await f.model.submit();const first=f.model.snapshot();
 assert.equal(first.attempt.status,'submitted');assert.equal(first.attempt.marker,null);assert.ok(first.attempt.results[questions[2].id].pending);
 fail=false;await f.model.retry();assert.equal(calls.length,5);assert.equal(f.model.snapshot().attempt.score,10);assert.deepEqual(f.model.snapshot().attempt.answers,first.attempt.answers);
});
test('needsReview is never marked bad or counted as full score',async()=>{
 const f=fixture({grade:async()=>({score:100,needsReview:true,feedback:'无法辨认'})});f.model.start();fill(f.model);await f.model.submit();assert.equal(f.model.snapshot().attempt.marker,null);assert.equal(f.model.snapshot().attempt.score,null);
});
test('partial written work cannot round up to full marks',()=>{
 assert.equal(scoreResult(questions[3],{score:99}).score,3.5);assert.equal(scoreResult(questions[2],{score:75}).score,1.5);assert.equal(scoreResult(questions[0],{score:99}).score,0);
 assert.equal(scoreResult(questions[3],{score:NaN}).pending,true);
});
test('save failure keeps draft and prevents grading until retry succeeds',async()=>{
 const f=fixture();f.model.start();fill(f.model);f.fail(true);await f.model.submit();assert.equal(f.calls(),0);assert.equal(f.model.snapshot().dirty,true);assert.equal(f.model.snapshot().attempt.status,'submitted');
 f.fail(false);await f.model.retry();assert.equal(f.model.snapshot().attempt.score,10);
});
test('parallel grades persist in arrival order and only settle after the last result',async()=>{
 const finish=new Map(),f=fixture({grade:q=>new Promise(resolve=>finish.set(q.id,resolve))});
 f.model.start();fill(f.model);const job=f.model.submit();
 assert.equal(finish.size,4);
 finish.get(questions[3].id)({score:50});await Promise.resolve();
 const saved=JSON.parse(f.map.get(DAILY_KEY)).attempts[0];
 assert.equal(saved.results[questions[3].id].score,2);
 assert.equal(saved.score,null);assert.equal(saved.marker,null);assert.equal(f.model.snapshot().busy,true);
 for(const q of questions.slice(0,3))finish.get(q.id)({score:100});
 await job;assert.equal(f.model.snapshot().attempt.score,8);assert.equal(f.model.snapshot().marker,'bad');
});
test('storage failure during grading stops outstanding work and keeps the received result for retry',async()=>{
 let calls=0;
 const f=fixture({grade:async()=>{calls++;return {score:100};}});
 f.model.start();fill(f.model);const job=f.model.submit();f.fail(true);await job;
 const s=f.model.snapshot();assert.equal(s.dirty,true);assert.equal(s.marker,null);assert.equal(s.attempt.score,null);
 assert.equal(Object.keys(s.attempt.results).length,1);
 f.fail(false);await f.model.retry();assert.equal(calls,7);assert.equal(f.model.snapshot().attempt.score,10);
});
test('account change does not write late AI results',async()=>{
 let resolve;const pending=new Promise(r=>resolve=r),f=fixture({grade:()=>pending});f.model.start();fill(f.model);const job=f.model.submit(),before=f.map.get(DAILY_KEY);f.logout();resolve({score:100});await job;assert.equal(f.map.get(DAILY_KEY),before);
});
test('concurrent page edits are blocked instead of silently overwriting',()=>{
 const f=fixture();f.model.start();const other=createDailyPractice(f.config);f.model.answer(questions[1].id,'20');other.answer(questions[1].id,'99');assert.equal(other.snapshot().blocked,true);assert.equal(JSON.parse(f.map.get(DAILY_KEY)).attempts[0].answers[questions[1].id].value,'20');
});
test('new date retains old results, while ongoing midnight attempt keeps its clock',async()=>{
 const f=fixture();f.model.start();await f.model.submit();f.advance(86400000);f.model.today();f.model.start();assert.equal(f.model.snapshot().history.length,1);assert.equal(f.model.snapshot().history[0].score,0);
 f.setTime(Date.parse('2026-12-10T00:01:00+08:00'));const restored=createDailyPractice(f.config);restored.tick();await restored.retry();assert.equal(restored.snapshot().attempt.day,'2026-12-09');assert.equal(restored.snapshot().elapsed,LIMIT+GRACE);
});

test('low-score regeneration preserves frozen history and reloads an unstarted new round',async()=>{
 const f=fixture({regenerateQuestions:nextCoordinateQuestions,grade:async()=>({score:0})});
 assert.equal(await f.model.regenerate(),false);f.model.start();fill(f.model);
 assert.equal(await f.model.regenerate(),false);await f.model.submit();
 const original=f.model.snapshot().attempt;
 assert.equal(original.score,0);assert.equal(f.model.snapshot().canRegenerate,true);
 assert.equal(await f.model.regenerate(),true);
 const fresh=f.model.snapshot();
 assert.equal(fresh.attempt.status,'ready');assert.equal(fresh.attempt.startedAt,null);
 assert.equal(fresh.attempt.round,2);assert.equal(fresh.elapsed,0);assert.deepEqual(fresh.attempt.answers,{});
 assert.notEqual(fresh.attempt.id,original.id);
 assert.ok(fresh.questions.every(q=>!original.questions.some(old=>q.prompt===old.prompt)));
 assert.equal(await f.model.regenerate(),false);
 const restored=createDailyPractice(f.config);f.advance(120000);restored.tick();
 assert.deepEqual(restored.snapshot().questions,fresh.questions);assert.equal(restored.snapshot().elapsed,0);
 restored.history(original.id);assert.deepEqual(restored.snapshot().attempt,original);
 assert.equal(restored.snapshot().canRegenerate,false);assert.equal(await restored.regenerate(),false);assert.equal(restored.start(),false);
 restored.today();assert.equal(restored.start(),true);f.advance(2000);assert.equal(restored.snapshot().elapsed,2000);
 await restored.submit();assert.equal(restored.snapshot().attempt.score,0);
 assert.equal(await restored.regenerate(),true);assert.equal(restored.snapshot().attempt.round,3);
 assert.deepEqual(JSON.parse(f.map.get(DAILY_KEY)).attempts[0],original);
});

test('regeneration threshold is strictly below 6 and pending reviews do not qualify',async()=>{
 for(const score of [5.5,6,10]){
  const f=fixture({regenerateQuestions:nextCoordinateQuestions});f.model.start();
  f.model.answer(questions[0].id,1);f.model.document(questions[3].id,doc);
  // For 5.5: 2 + 3.5; for 6: 2 + 4; for 10: fill all questions.
  if(score===10)fill(f.model);
  const cfg={...f.config,grade:async(q)=>({score:score===5.5&&q.type==='solution'?87.5:100})};
  const m=createDailyPractice(cfg);await m.submit();assert.equal(m.snapshot().attempt.score,score);
  assert.equal(m.snapshot().canRegenerate,score<6);assert.equal(await m.regenerate(),score<6);
 }
 const f=fixture({regenerateQuestions:nextCoordinateQuestions,grade:async()=>({score:0,needsReview:true})});
 f.model.start();fill(f.model);await f.model.submit();assert.equal(f.model.snapshot().canRegenerate,false);assert.equal(await f.model.regenerate(),false);
});

test('regeneration save failure and another tab never erase the old round',async()=>{
 const f=fixture({regenerateQuestions:nextCoordinateQuestions});f.model.start();await f.model.submit();
 const original=f.map.get(DAILY_KEY);f.fail(true);assert.equal(await f.model.regenerate(),false);
 assert.equal(f.map.get(DAILY_KEY),original);assert.equal(f.model.snapshot().attempt.status,'graded');
 f.fail(false);f.model.save();const other=createDailyPractice(f.config);
 assert.equal(await f.model.regenerate(),true);assert.equal(await other.regenerate(),false);assert.equal(other.snapshot().blocked,true);
 assert.equal(JSON.parse(f.map.get(DAILY_KEY)).attempts.length,2);
});

test('generation errors preserve history and allow a later successful retry',async()=>{
 let fail=true;const f=fixture({regenerateQuestions:attempts=>{if(fail)throw Error('unavailable');return nextCoordinateQuestions(attempts);}});
 f.model.start();await f.model.submit();const before=f.map.get(DAILY_KEY);
 assert.equal(await f.model.regenerate(),false);assert.equal(f.map.get(DAILY_KEY),before);assert.match(f.model.snapshot().error,/unavailable/);
 fail=false;assert.equal(await f.model.regenerate(),true);
});

test('three replacement sets come from distinct actual sources and preserve original content',async()=>{
 const attempts=[{questions}],ids=new Set(questions.map(q=>q.id));
 const original=JSON.stringify(bank);
 for(let i=0;i<3;i++){
  const stages=[];const qs=await nextCoordinateQuestions(attempts,{onProgress:(p,m)=>stages.push([p,m])});
  assert.deepEqual(stages.map(s=>s[0]),[10,40,70,90]);
  assert.deepEqual(qs.map(q=>q.type),['choice','fill','solution','solution']);
  assert.deepEqual(qs.map(q=>q.points),[2,2,2,4]);
  assert.deepEqual(qs.map(q=>q.level),['basic','basic','basic','improved']);
  for(const q of qs){
   const source=bank.questions.find(s=>s.id===q.id);
   assert.ok(source);assert.ok(!ids.has(q.id));ids.add(q.id);
   assert.equal(source.topic,'coordinates');assert.equal(source.reviewStatus,'verified');
   assert.equal(source.application,false);
   assert.deepEqual(q.source,source.source);assert.equal(q.sourceQuestionId,source.id);
   assert.equal(q.sourceContentFingerprint,sourceFingerprint(source));
   assert.ok(source.prompt.startsWith(q.prompt));assert.equal(q.sourceLevel,source.level);
   assert.equal(q.diagram,figures.render(source)||source.diagram||'');
   if(q.sourcePart==='全题'){assert.equal(q.answer,source.answer);assert.equal(q.explanation,source.explanation);}
  }
  attempts.push({questions:qs});
 }
 assert.equal(JSON.stringify(bank),original);
 await assert.rejects(()=>nextCoordinateQuestions(attempts),/尚缺.*基础选择题/);
});

test('source review rejects changed content, unverified questions and wrong topic',async()=>{
 const changed=structuredClone(bank);
 for(const q of changed.questions.filter(q=>q.type==='choice'))q.prompt+=' changed';
 await assert.rejects(()=>selectDailyQuestions(changed,[{questions}]),/基础选择题/);
 const unreviewed=structuredClone(bank);for(const q of unreviewed.questions)q.reviewStatus='pending';
 await assert.rejects(()=>selectDailyQuestions(unreviewed,[]),/尚缺/);
 const wrong=structuredClone(bank);for(const q of wrong.questions)q.topic='translation';
 await assert.rejects(()=>selectDailyQuestions(wrong,[]),/尚缺/);
});

test('excerpt answers and rubrics cover only the selected source subquestions',async()=>{
 const attempts=[{questions}];const sets=[];
 for(let i=0;i<3;i++){const qs=await nextCoordinateQuestions(attempts);sets.push(qs);attempts.push({questions:qs});}
 assert.equal(sets[0][2].answer,String((2-(-3))*4/2));assert.doesNotMatch(sets[0][2].prompt,/\(2\)/);
 assert.equal(sets[1][2].answer,`N=(${5+3*(-3)},${3*5-3})`);assert.doesNotMatch(sets[1][2].prompt,/\(2\)/);
 assert.equal(sets[2][2].answer,String(2*3/2));assert.doesNotMatch(sets[2][2].prompt,/\(2\)/);
 assert.equal(sets[0][3].answer,'(1)B=(12,15)；(2)a+b=2。');assert.doesNotMatch(sets[0][3].prompt,/\(3\)/);
 assert.equal(sets[1][3].answer,"(1)P'=(0,0)；(2)k=-3，n=1。");assert.doesNotMatch(sets[1][3].prompt,/\(3\)/);
});

test('asynchronous selection reports stages, prevents double-clicks, and cancels late account writes',async()=>{
 let resume;const f=fixture({regenerateQuestions:nextCoordinateQuestions,yieldProgress:()=>new Promise(r=>resume=r)});
 f.model.start();await f.model.submit();const before=f.map.get(DAILY_KEY);
 const pending=f.model.regenerate();assert.equal(f.model.snapshot().generation.percent,10);
 assert.equal(f.model.snapshot().generating,true);assert.equal(await f.model.regenerate(),false);
 assert.equal(f.model.start(),false);f.logout();resume();assert.equal(await pending,false);
 assert.equal(f.map.get(DAILY_KEY),before);
});

test('selection rechecks concurrent storage after its final asynchronous stage',async()=>{
 let resume;const f=fixture({regenerateQuestions:nextCoordinateQuestions,yieldProgress:()=>new Promise(r=>resume=r)});
 f.model.start();await f.model.submit();const pending=f.model.regenerate();
 const replacement=f.map.get(DAILY_KEY)+' ';
 f.map.set(DAILY_KEY,replacement);
 for(let i=0;i<8;i++){resume?.();await new Promise(r=>setImmediate(r));}
 assert.equal(await pending,false);assert.equal(f.model.snapshot().generation.status,'error');
 assert.equal(f.model.snapshot().blocked,true);assert.equal(f.map.get(DAILY_KEY),replacement);
 assert.equal(f.model.snapshot().attempt.status,'graded');
});

