import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {sprintPlan,focusRecord,localMark,firstDay,budgets,nextPractice} from '../src/sprint-plan.js';
import {tasks,dates,writeSprint,readSprint} from '../src/final-sprint.js';
const C=createRequire(import.meta.url)('../../app/src/main/assets/web/app-design/handwriting-core.js');
const initial=sprintPlan({},firstDay);
const dayRows=(day,s,rows=initial)=>rows.filter(t=>t.day===day&&t.subject===s);
const required=qs=>qs.filter(t=>!t.optional);
test('January has a unique daily assignment for each subject, with no drills on mock days',()=>{
 assert.equal(new Set(initial.map(t=>t.id)).size,initial.length);
 for(let day=firstDay;day<dates.length;day++){
  const weekend=[0,6].includes(new Date(dates[day]+'T00:00:00Z').getUTCDay());
  assert.deepEqual(budgets(day),weekend?[60,40,35]:[40,25,25]);
  for(let s=0;s<3;s++){
   const all=dayRows(day,s),qs=required(all);
   if(all.some(t=>t.exam)){assert.equal(all.length,1);continue;}
   assert.equal(qs.length,[8,7,14][s]);
   assert.ok(all.length>qs.length);
   assert.ok(qs.reduce((sum,t)=>sum+t.minutes,0)<=budgets(day)[s]);
   if(s===2){
    assert.equal(qs.filter(t=>t.word).length,5);
    assert.equal(qs.filter(t=>t.label==='语法与词汇').length,5);
    assert.equal(qs.filter(t=>t.passage).length,4);
   }else{
    assert.equal(qs.filter(t=>t.type==='choice').length,s?3:2);
    assert.equal(qs.filter(t=>t.type==='fill').length,2);
    assert.equal(qs.filter(t=>t.type==='solution').length,s?2:4);
   }
   for(const q of all){
    assert.ok(q.prompt&&q.answer!=null,q.id);
    if(q.type==='choice')assert.ok(q.options[q.answer],q.id);
    if(q.type==='solution')assert.ok(C.knowledgeUnits[q.unitId][q.topic],q.id);
    else assert.equal(localMark(q,q.type==='choice'?'ABCD'[q.answer]:q.answer),true,q.id);
   }
  }
 }
});
test('shortest routes and the original cup lesson stay together, optional work does not affect progress',()=>{
 const all=dayRows(10,0);
 assert.equal(all.filter(t=>t.id.includes('168584-')).length,29);
 const ant=all.find(t=>t.lesson);
 assert.equal(ant.optional,false);assert.equal(ant.type,'solution');
 const extra=all.at(-1),records={[extra.id]:focusRecord(extra,{},'A',{correct:false},10)};
 const plan=sprintPlan(records,10);
 assert.equal(required(dayRows(10,0,plan)).filter(t=>t.done).length,0);
 assert.deepEqual(plan.filter(t=>t.retry).map(t=>t.id),[extra.id]);
 assert.ok(!plan.find(t=>t.retry).optional);
});
test('English rotates sixteen passages and eighty distinct core words before personalization',()=>{
 const en=initial.filter(t=>t.focus&&!t.optional&&t.subject===2);
 assert.equal(new Set(en.filter(t=>t.word).map(t=>t.answer)).size,80);
 assert.equal(new Set(en.filter(t=>t.passage).map(t=>t.passage)).size,16);
 for(const q of initial.filter(t=>t.type==='solution')){
  assert.ok(C.validate(C.create(q.subject===0?'math':'physics',q.unitId,q.prompt)),q.id);
 }
});
test('overdue questions take priority without stacking a second full assignment on a school day',()=>{
 const r={};
 for(const q of dayRows(10,0))r[q.id]=focusRecord(q,{},'work',{correct:false},10);
 const plan=sprintPlan(r,11);
 assert.equal(plan.filter(q=>q.retry).length,Object.keys(r).length);
 for(let d=11;d<18;d++){
  const must=required(dayRows(d,0,plan));
  assert.ok(must.reduce((n,t)=>n+(t.minutes||0),0)<=budgets(d)[0]);
  if(d===14)assert.ok(must.every(t=>t.exam));
 }
});
test('one missed question repeats alone until passed; original and retry stay separately readable',()=>{
 const q=dayRows(10,0)[0],records={[q.id]:focusRecord(q,{},'A',{correct:false},10)};
 let plan=sprintPlan(records,11);
 const retry=plan.find(t=>t.retry);
 assert.equal(plan.filter(t=>t.retry).length,1);assert.equal(retry.day,11);assert.equal(retry.done,false);
 records[q.id]=focusRecord(retry,records[q.id],'B',{correct:false},11);
 plan=sprintPlan(records,12);
 const next=plan.find(t=>t.retry&&!t.done);
 assert.equal(next.day,12);
 records[q.id]=focusRecord(next,records[q.id],'D',{correct:true},12);
 assert.equal(sprintPlan(records,13).filter(t=>t.retry&&!t.done).length,0);
 assert.deepEqual(records[q.id].history.map(a=>a.rows[0].answer),['A','B','D']);
 assert.equal(records[q.id].errors,2);
 assert.equal(nextPractice(13,0),15);
 assert.equal(nextPractice(24,1),26);
 assert.equal(nextPractice(25,2),null);
});
test('three long reviews replace new questions; heavy review pauses the next topic',()=>{
 const qs=dayRows(10,0).slice(4,8),r={};
 for(const q of qs.slice(0,3))r[q.id]=focusRecord(q,{},'work',{correct:false},10);
 let next=required(dayRows(11,0,sprintPlan(r,11)));
 assert.equal(next.filter(t=>t.retry).length,3);
 assert.ok(next.reduce((n,q)=>n+q.minutes,0)<=40);
 assert.ok(next.filter(t=>!t.retry).length<8);
 r[qs[3].id]=focusRecord(qs[3],{},'work',{correct:false},10);
 next=required(dayRows(11,0,sprintPlan(r,11)));
 assert.ok(next.every(t=>t.retry));
});
test('old group history only repeats missed prompts; previous drafts and exam records survive',()=>{
 const group=tasks.find(t=>t.day===9&&t.subject===0&&t.practiceSet);
 const r={done:true,weak:true,due:10,history:[{rows:group.items.map(([prompt],i)=>({prompt,correct:i!==1}))}]};
 const storage=new Map(),adapter={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 writeSprint(adapter,group.id,r);
 writeSprint(adapter,'14-0-0',{draft:['三角形'],end:123});
 const result=sprintPlan(readSprint(adapter),10);
 assert.deepEqual(result.find(t=>t.retry).items,[group.items[1]]);
 assert.ok(result.find(t=>t.id===group.id&&!t.retry).archive);
 assert.deepEqual(readSprint(adapter)['14-0-0'].draft,['三角形']);
});
test('helped work is scheduled for independent review and word assignments stay fixed',()=>{
 const q=dayRows(10,0).find(t=>t.lesson),r=focusRecord(q,{helped:true},'',{correct:true},10);
 assert.ok(r.weak);assert.equal(r.errors,0);
 const word=dayRows(11,2)[0];
 const old=tasks.find(t=>t.subject===2&&/默写/.test(t.title));
 const records={[word.id]:{wordList:word.wordList,value:'draft'},[old.id]:{history:[{date:dates[9],rows:[{prompt:'错词',expected:'apple',correct:false}]}]}};
 assert.equal(dayRows(11,2,sprintPlan(records,11))[0].answer,word.answer);
 assert.equal(dayRows(12,2,sprintPlan(records,11))[0].answer,'apple');
});
